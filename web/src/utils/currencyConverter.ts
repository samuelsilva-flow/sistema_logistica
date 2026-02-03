/**
 * Tipos e constantes
 */
export type CurrencyCode = "USD" | "BRL" | "EUR";

const EXCHANGE_CONFIG = {
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutos
  FALLBACK_RATES: {
    USD_BRL: 5.5,
    EUR_BRL: 6.0,
    USD_EUR: 0.92,
  } as const,
  API_URL: "https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL,USD-EUR",
  TIMEOUT: 5000,
  RETRY_ATTEMPTS: 2,
  RETRY_DELAY: 1000,
} as const;

type ExchangeRates = {
  USD_BRL: number;
  EUR_BRL: number;
  USD_EUR: number;
  BRL_USD: number;
  BRL_EUR: number;
  EUR_USD: number;
  timestamp: number;
};

/**
 * Sistema de cache reutilizável
 */
const createCache = <T>(duration: number) => {
  let value: T | null = null;
  let timestamp: number | null = null;

  return {
    get: (): T | null => {
      if (!value || !timestamp) return null;
      if (Date.now() - timestamp > duration) return null;
      return value;
    },
    set: (newValue: T): void => {
      value = newValue;
      timestamp = Date.now();
    },
    clear: (): void => {
      value = null;
      timestamp = null;
    },
    getTimestamp: (): number | null => timestamp,
  };
};

const exchangeRatesCache = createCache<ExchangeRates>(
  EXCHANGE_CONFIG.CACHE_DURATION
);

/**
 * Classe para gerenciar taxas de câmbio automaticamente
 */
class ExchangeRateManager {
  private isFetching: boolean = false;
  private fetchPromise: Promise<ExchangeRates> | null = null;

  /**
   * Obtém a taxa de câmbio entre duas moedas
   * @param fromCurrency - Moeda de origem
   * @param toCurrency - Moeda de destino
   * @param forceRefresh - Força atualização do cache
   * @returns Taxa de câmbio
   */
  public async getExchangeRate(
    fromCurrency: CurrencyCode,
    toCurrency: CurrencyCode,
    forceRefresh: boolean = false
  ): Promise<number> {
    if (fromCurrency === toCurrency) return 1;

    // Verificar cache primeiro
    if (!forceRefresh) {
      const cachedRates = exchangeRatesCache.get();
      if (cachedRates) {
        const rateKey = `${fromCurrency}_${toCurrency}` as keyof ExchangeRates;
        if (rateKey in cachedRates) {
          const rate = cachedRates[rateKey];
          // VALIDAÇÃO: Garantir que a taxa em cache é válida
          if (this.isValidRate(rate)) {
            return rate;
          } else {
            console.warn(`[ExchangeRateManager] Cached rate invalid: ${rate}`);
            // Continuar para buscar nova taxa
          }
        }
      }
    }

    try {
      // Buscar novas taxas
      const rates = await this.fetchRatesWithRetry(forceRefresh);
      const rateKey = `${fromCurrency}_${toCurrency}` as keyof ExchangeRates;

      if (rateKey in rates) {
        const rate = rates[rateKey];
        if (this.isValidRate(rate)) {
          return rate;
        } else {
          console.warn(`[ExchangeRateManager] API rate invalid: ${rate}`);
        }
      }
    } catch (error) {
      console.error("[ExchangeRateManager] Failed to fetch rates:", error);
    }

    // Fallback para taxa padrão
    return this.getFallbackRate(fromCurrency, toCurrency);
  }

  /**
   * Obtém taxa fallback específica (MÉTODO PÚBLICO ADICIONADO)
   */
  public getFallbackRate(
    fromCurrency: CurrencyCode,
    toCurrency: CurrencyCode
  ): number {
    const key = `${fromCurrency}_${toCurrency}`;
    const fallbackRates = this.createFallbackRates();

    if (key in fallbackRates) {
      const rate = fallbackRates[key as keyof ExchangeRates];
      // VALIDAÇÃO: Garantir que a taxa fallback é válida
      return this.isValidRate(rate) ? rate : 1;
    }

    // Calcular taxa indiretamente se não existir diretamente
    if (fromCurrency === "USD" && toCurrency === "BRL")
      return EXCHANGE_CONFIG.FALLBACK_RATES.USD_BRL;
    if (fromCurrency === "BRL" && toCurrency === "USD")
      return 1 / EXCHANGE_CONFIG.FALLBACK_RATES.USD_BRL;
    if (fromCurrency === "EUR" && toCurrency === "BRL")
      return EXCHANGE_CONFIG.FALLBACK_RATES.EUR_BRL;
    if (fromCurrency === "BRL" && toCurrency === "EUR")
      return 1 / EXCHANGE_CONFIG.FALLBACK_RATES.EUR_BRL;

    return 1;
  }

  /**
   * Busca taxas de câmbio com retry
   */
  private async fetchRatesWithRetry(
    forceRefresh: boolean = false
  ): Promise<ExchangeRates> {
    // Evitar múltiplas requisições simultâneas
    if (this.fetchPromise && !forceRefresh) {
      return this.fetchPromise;
    }

    this.fetchPromise = this.performFetchWithRetry();
    const rates = await this.fetchPromise;
    this.fetchPromise = null;

    return rates;
  }

  private async performFetchWithRetry(
    attempt: number = 0
  ): Promise<ExchangeRates> {
    try {
      const rates = await this.fetchExchangeRates();
      exchangeRatesCache.set(rates);
      return rates;
    } catch (error) {
      if (attempt < EXCHANGE_CONFIG.RETRY_ATTEMPTS) {
        await this.delay(EXCHANGE_CONFIG.RETRY_DELAY);
        return this.performFetchWithRetry(attempt + 1);
      }

      // Usar cache expirado como fallback
      const cachedRates = exchangeRatesCache.get();
      if (cachedRates) {
        console.warn("[Currency] Using expired cache after failed attempts");
        return cachedRates;
      }

      // Último recurso: taxas fallback
      console.warn("[Currency] Using fallback rates");
      return this.createFallbackRates();
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Busca taxas de câmbio da API
   * CORRIGIDO: Removido header Cache-Control que causa erro CORS
   */
  private async fetchExchangeRates(): Promise<ExchangeRates> {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      EXCHANGE_CONFIG.TIMEOUT
    );

    try {
      // CORREÇÃO: API pública como a AwesomeAPI geralmente não aceita headers customizados
      // Remova todos os headers desnecessários
      const response = await fetch(EXCHANGE_CONFIG.API_URL, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      // Parse das taxas da API
      const usdBrl =
        parseFloat(data.USDBRL?.bid) || EXCHANGE_CONFIG.FALLBACK_RATES.USD_BRL;
      const eurBrl =
        parseFloat(data.EURBRL?.bid) || EXCHANGE_CONFIG.FALLBACK_RATES.EUR_BRL;
      const usdEur =
        parseFloat(data.USDEUR?.bid) || EXCHANGE_CONFIG.FALLBACK_RATES.USD_EUR;

      // Validar taxas
      if (
        !this.isValidRate(usdBrl) ||
        !this.isValidRate(eurBrl) ||
        !this.isValidRate(usdEur)
      ) {
        throw new Error("Invalid rates received from API");
      }

      // Calcular taxas inversas
      const brlUsd = 1 / usdBrl;
      const brlEur = 1 / eurBrl;
      const eurUsd = 1 / usdEur;

      return {
        USD_BRL: usdBrl,
        EUR_BRL: eurBrl,
        USD_EUR: usdEur,
        BRL_USD: brlUsd,
        BRL_EUR: brlEur,
        EUR_USD: eurUsd,
        timestamp: Date.now(),
      };
    } catch (error) {
      clearTimeout(timeoutId);

      // Log detalhado do erro para debugging
      if (error instanceof TypeError && error.message.includes("CORS")) {
        console.warn(
          "[Currency] CORS error. API might not allow certain headers."
        );
      }

      throw error;
    }
  }

  private isValidRate(rate: number): boolean {
    return Number.isFinite(rate) && rate > 0 && rate < 1000;
  }

  /**
   * Cria taxas fallback
   */
  public createFallbackRates(): ExchangeRates {
    const { USD_BRL, EUR_BRL, USD_EUR } = EXCHANGE_CONFIG.FALLBACK_RATES;

    return {
      USD_BRL,
      EUR_BRL,
      USD_EUR,
      BRL_USD: 1 / USD_BRL,
      BRL_EUR: 1 / EUR_BRL,
      EUR_USD: 1 / USD_EUR,
      timestamp: Date.now(),
    };
  }
}

// Instância global do gerenciador de taxas
const exchangeRateManager = new ExchangeRateManager();

/**
 * Converte valores entre moedas (versão simplificada)
 * @param value - Valor a ser convertido
 * @param fromCurrency - Moeda de origem
 * @param toCurrency - Moeda de destino
 * @param useLiveRate - Se deve buscar taxa atualizada
 * @returns Valor convertido
 */
export const convertCurrency = async (
  value: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  useLiveRate: boolean = false
): Promise<number> => {
  if (!Number.isFinite(value)) return 0;
  if (fromCurrency === toCurrency) return value;

  try {
    const exchangeRate = await exchangeRateManager.getExchangeRate(
      fromCurrency,
      toCurrency,
      useLiveRate
    );

    console.log(
      `fromCurrency: ${fromCurrency} | De: ${toCurrency} | Para: ${toCurrency} | exchangeRate: ${exchangeRate}`
    );

    // CORREÇÃO CRÍTICA: Validar a taxa de câmbio antes de usar
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      console.warn(
        `[Currency] Taxa de câmbio inválida: ${exchangeRate} para ${fromCurrency}→${toCurrency}`
      );

      // Obter taxa de fallback em vez de usar taxa inválida
      const fallbackRate = exchangeRateManager.getFallbackRate(
        fromCurrency,
        toCurrency
      );
      console.log(`[Currency] Usando taxa de fallback: ${fallbackRate}`);

      // Garantir que a taxa de fallback é válida
      const validRate =
        Number.isFinite(fallbackRate) && fallbackRate > 0 ? fallbackRate : 1;
      const result = value * validRate;
      console.log(
        `[Currency] Resultado com fallback: ${value} × ${validRate} = ${result}`
      );
      return result;
    }

    // Cálculo normal com taxa válida
    const result = value * exchangeRate;
    console.log(
      `[Currency] ${value} ${fromCurrency} → ${result} ${toCurrency} (taxa: ${exchangeRate})`
    );

    return result;
  } catch (error) {
    console.error("[Currency] Conversion error:", error);

    // CORREÇÃO: Em vez de retornar o valor original, usar fallback
    try {
      const fallbackRate = exchangeRateManager.getFallbackRate(
        fromCurrency,
        toCurrency
      );
      const validRate =
        Number.isFinite(fallbackRate) && fallbackRate > 0 ? fallbackRate : 1;
      return value * validRate;
    } catch (fallbackError) {
      console.error(
        "[Currency] Fallback also failed, returning original value:",
        fallbackError
      );
      return value; // Último recurso: valor original
    }
  }
};

/**
 * Converte valores de forma síncrona usando cache
 * @param value - Valor a ser convertido
 * @param fromCurrency - Moeda de origem
 * @param toCurrency - Moeda de destino
 * @returns Valor convertido ou null se cache inválido
 */
export const convertCurrencySync = (
  value: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode
): number | null => {
  if (!Number.isFinite(value)) return 0;
  if (fromCurrency === toCurrency) return value;

  const cachedRates = exchangeRatesCache.get();
  if (!cachedRates) return null;

  const rateKey = `${fromCurrency}_${toCurrency}` as keyof ExchangeRates;
  if (!(rateKey in cachedRates)) return null;

  const exchangeRate = cachedRates[rateKey];

  // VALIDAÇÃO: Garantir que a taxa em cache é válida
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
    console.warn(`[CurrencySync] Cached rate invalid: ${exchangeRate}`);
    return null;
  }

  return value * exchangeRate;
};

/**
 * Formata valores monetários
 */
export const formatCurrency = (
  value: number,
  currencyCode: CurrencyCode = "USD"
): string => {
  // Converte para número
  const numericValue =
    typeof value === "string"
      ? parseFloat((value as string).replace(",", ".")) || 0
      : Number(value) || 0;

  // Verifica se o valor é numérico finito
  if (!Number.isFinite(numericValue)) {
    value = 0;
  }
  // Arredonda para 2 casas decimais de forma mais segura
  const roundedValue = Math.round((numericValue + Number.EPSILON) * 100) / 100;

  const locales: Record<CurrencyCode, string> = {
    USD: "en-US",
    BRL: "pt-BR",
    EUR: "de-DE",
  };

  return roundedValue.toLocaleString(locales[currencyCode], {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * Converte e formata em uma única operação
 */
export const convertAndFormat = async (
  value: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  useLiveRate: boolean = false
): Promise<string> => {
  try {
    const converted = await convertCurrency(
      value,
      fromCurrency,
      toCurrency,
      useLiveRate
    );
    return formatCurrency(converted, toCurrency);
  } catch (error) {
    console.error("[Currency] Convert and format error:", error);
    return formatCurrency(value, fromCurrency); // Fallback para moeda original
  }
};

/**
 * Utilitários de cache
 */
export const clearExchangeRateCache = (): void => {
  exchangeRatesCache.clear();
};

export const hasValidCache = (): boolean => {
  const cachedRates = exchangeRatesCache.get();
  return cachedRates !== null;
};

export const getCacheAge = (): number | null => {
  const timestamp = exchangeRatesCache.getTimestamp();
  return timestamp ? Date.now() - timestamp : null;
};

/**
 * Inicializa o sistema de câmbio (pré-carrega taxas)
 */
export const initializeCurrencySystem = async (): Promise<void> => {
  try {
    await exchangeRateManager.getExchangeRate("USD", "BRL", false);
    console.log("[Currency] System initialized with exchange rates");
  } catch (error) {
    console.warn("[Currency] Initialization failed, using fallback rates");
  }
};

/**
 * Função de conveniência para conversão rápida USD-BRL
 */
export const usdToBrl = async (
  value: number,
  useLiveRate: boolean = false
): Promise<number> => {
  return convertCurrency(value, "USD", "BRL", useLiveRate);
};

export const brlToUsd = async (
  value: number,
  useLiveRate: boolean = false
): Promise<number> => {
  return convertCurrency(value, "BRL", "USD", useLiveRate);
};

// Versão alternativa se ainda tiver problemas com CORS
export const fetchRatesViaProxy = async (): Promise<ExchangeRates> => {
  // Alternativa: usar uma API route do Next.js como proxy
  // app/api/currency/route.js
  try {
    const response = await fetch("/api/currency");
    if (!response.ok) throw new Error("Proxy failed");
    return response.json();
  } catch (error) {
    console.warn("[Currency] Proxy failed, using fallback");
    const manager = new ExchangeRateManager();
    return manager.createFallbackRates();
  }
};

// Inicialização automática (opcional)
if (typeof window !== "undefined") {
  // Inicializa em segundo plano
  setTimeout(() => {
    initializeCurrencySystem().catch(() => {
      // Silenciosamente falha - o sistema usará fallback quando necessário
    });
  }, 1000);
}
