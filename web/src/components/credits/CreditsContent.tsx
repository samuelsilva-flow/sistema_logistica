"use client";

import { useEffect, useState } from "react";
import { MetricCard } from "../layout/MetricCard";
import { CreditsForm } from "@/components/credits/CreditsForm";
import { MetricData, MetricColor } from "@/types/metrics.types";
import { convertCurrency, formatCurrency } from "@/utils/currencyConverter";

interface ContentProps {
  hidden: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

interface UserData {
  email: string;
  id: string;
  name?: string;
}

interface CreditsMetrics {
  ordersInPeriod: number;
  creditsTotal: number;
  creditsUsed: number;
  creditsAvailable: number;
  salesInPeriod: number;
  creditsDepletionDays?: number;
}

interface CreditsSettings {
  unitPrice: number;
  minCredits: number;
  maxCreditPurchaseLimit: number;
}

/**
 * CreditsContent Component
 */
export function CreditsContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [creditsSettings, setCreditsSettings] =
    useState<CreditsSettings | null>(null);

  // Estado para conversão de moeda
  const [isConvertedToBRL, setIsConvertedToBRL] = useState<boolean>(
    userLanguage === "PORTUGUESE"
  );
  const [metricsData, setMetricsData] = useState<CreditsMetrics | null>(null);

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Comprar Créditos (PIX)",
      creditMetrics: "Métricas de Créditos",
      loadingMetrics: "Carregando métricas de créditos…",
      authenticationError:
        "Autenticação necessária. Por favor, faça login novamente.",
      fetchError: "Falha ao buscar métricas:",
      noUserError:
        "Nenhum email de usuário encontrado. Por favor, faça login novamente.",
      fallbackMessage:
        "Nenhum email de usuário encontrado na sessão, usando métricas de fallback",
      tryAgain: "Tentar novamente",
      ordersInPeriod: "Pedidos no Período",
      creditsTotal: "Créditos Totais",
      creditsUsed: "Créditos Usados",
      creditsAvailable: "Créditos Disponíveis",
      creditsDepletion: "Esgotamento de Créditos",
      depletionSublabel: "(dias restantes)",
      salesInPeriod: "Vendas no Período",
      salesInPeriodUSD: "Vendas no Período ($)",
      salesInPeriodBRL: "Vendas no Período (R$)",
      loadingText: "Carregando métricas de créditos…",
      errorTitle: "Erro ao carregar métricas de créditos",
      settingsWarning:
        "Configurações de créditos não encontradas, usando valores padrão",
      buyCredits: "Comprar Créditos",
      loadingSettings: "Carregando configurações de créditos…",
      errorSettings: "Erro ao carregar configurações",
    },
    ENGLISH: {
      title: "Buy Credits (PIX)",
      creditMetrics: "Credit Metrics",
      loadingMetrics: "Loading credit metrics…",
      authenticationError: "Authentication required. Please log in again.",
      fetchError: "Failed to fetch metrics:",
      noUserError: "No user email found. Please log in again.",
      fallbackMessage: "No user email found in session, using fallback metrics",
      tryAgain: "Try again",
      ordersInPeriod: "Orders in Period",
      creditsTotal: "Credits Total",
      creditsUsed: "Credits Used",
      creditsAvailable: "Credits Available",
      creditsDepletion: "Credits Depletion",
      depletionSublabel: "(days remaining)",
      salesInPeriod: "Sales in Period",
      salesInPeriodUSD: "Sales in Period ($)",
      salesInPeriodBRL: "Sales in Period (R$)",
      loadingText: "Loading credit metrics…",
      errorTitle: "Error loading credit metrics",
      settingsWarning: "Credits settings not found, using default values",
      buyCredits: "Buy Credits",
      loadingSettings: "Loading credit settings…",
      errorSettings: "Error loading settings",
    },
  };

  const t = translations[userLanguage];

  // Função para buscar dados do usuário autenticado
  const fetchUserData = async (): Promise<UserData | null> => {
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        console.warn("[Credits] Failed to fetch user data:", response.status);
        return null;
      }

      const tempUser = await response.json();
      const userData = tempUser.user;
      return userData;
    } catch (error) {
      console.error("[Credits] Error fetching user data:", error);
      return null;
    }
  };

  // Buscar configurações de créditos
  const fetchCreditsSettings = async (): Promise<CreditsSettings | null> => {
    try {
      const [unitPriceRes, minCreditsRes, maxLimitRes] = await Promise.all([
        fetch("/api/configuration?key=tracking_credit_unit_price", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }),
        fetch("/api/configuration?key=min_credits_purchase", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }),
        fetch("/api/configuration?key=max_credit_purchase_limit", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }),
      ]);

      if (!unitPriceRes.ok || !minCreditsRes.ok || !maxLimitRes.ok) {
        console.error("[Credits] Error fetching credits settings:", {
          unitPriceStatus: unitPriceRes.status,
          minCreditsStatus: minCreditsRes.status,
          maxLimitStatus: maxLimitRes.status,
        });
        return null;
      }

      const unitPriceData = await unitPriceRes.json();
      const minCreditsData = await minCreditsRes.json();
      const maxLimitData = await maxLimitRes.json();

      const unitPrice = unitPriceData?.value
        ? parseFloat(unitPriceData.value)
        : 0;
      const minCredits = minCreditsData?.value
        ? parseInt(minCreditsData.value)
        : 100;
      const maxCreditPurchaseLimit = maxLimitData?.value
        ? parseFloat(maxLimitData.value)
        : 5000.0;

      return {
        unitPrice: unitPrice,
        minCredits: minCredits,
        maxCreditPurchaseLimit: maxCreditPurchaseLimit,
      };
    } catch (error) {
      console.error("[Credits] Error fetching credits settings:", error);
      return null;
    }
  };

  // Buscar métricas de créditos
  const fetchCreditsMetrics = async (
    email: string
  ): Promise<CreditsMetrics> => {
    try {
      const response = await fetch(
        `/api/credits/metrics?email=${encodeURIComponent(email)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        console.error(
          "[Credits] Credits metrics error - Status:",
          response.status
        );

        if (response.status === 401) {
          throw new Error(t.authenticationError);
        }
        throw new Error(`${t.fetchError} ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error("[Credits] Error fetching credits metrics:", error);
      throw error;
    }
  };

  // Função para criar métricas - CORRIGIDA
  const createMetrics = async (
    metricsData: CreditsMetrics,
    convertToBRL: boolean
  ): Promise<MetricData[]> => {
    const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

    // Definir cores para as métricas
    const metricColors: Record<string, MetricColor> = {
      ordersInPeriod: "blue",
      creditsTotal: "blue",
      creditsUsed: "blue",
      creditsAvailable: "blue",
      creditsDepletion: "blue",
      salesInPeriod: "green",
    };

    // Formatar valores com base na moeda selecionada - CORRIGIDA
    const formatSalesValue = async (
      value: number,
      isBRL: boolean
    ): Promise<string> => {
      if (value === undefined || value === null) {
        console.log("⚠️ Sales value is undefined/null, defaulting to 0");
        value = 0;
      }

      console.log(`💰 Formatando sales value: ${value}, isBRL: ${isBRL}`);

      try {
        // Se não for BRL, retornar em USD
        if (!isBRL) {
          return formatCurrency(value, "USD");
        }

        // Se for BRL, tentar converter
        const convertedValue = await convertCurrency(value, "USD", "BRL");

        console.log(
          `💰 Valor convertido de USD ${value} para BRL: ${convertedValue}`
        );

        // Se a conversão falhar (retornar 0 ou undefined), usar fallback
        if (!convertedValue || convertedValue === 0) {
          console.log("⚠️ Conversão falhou, usando taxa de fallback 5.0");
          // Taxa de fallback aproximada
          const fallbackValue = value * 5.0;
          return formatCurrency(fallbackValue, "BRL");
        }

        return formatCurrency(convertedValue, "BRL");
      } catch (error) {
        console.error("❌ Erro ao formatar valor de vendas:", error);
        // Fallback: mostrar em USD se a conversão falhar
        return formatCurrency(value, "USD");
      }
    };

    // Formatar valor oposto para vendas
    const formatOppositeSalesValue = async (
      value: number,
      isBRL: boolean
    ): Promise<string> => {
      try {
        if (isBRL) {
          // Se está em BRL, o oposto é USD
          return formatCurrency(value, "USD");
        } else {
          // Se está em USD, o oposto é BRL
          const convertedValue = await convertCurrency(value, "USD", "BRL");
          if (!convertedValue || convertedValue === 0) {
            const fallbackValue = value * 5.0;
            return formatCurrency(fallbackValue, "BRL");
          }
          return formatCurrency(convertedValue, "BRL");
        }
      } catch (error) {
        console.error("❌ Erro ao formatar valor oposto:", error);
        return isBRL
          ? formatCurrency(value, "USD")
          : formatCurrency(value * 5.0, "BRL");
      }
    };

    // Usar Promise.all para garantir que todas as promises sejam resolvidas
    const salesValue = await formatSalesValue(
      metricsData.salesInPeriod ?? 0,
      convertToBRL
    );

    const oppositeSalesValue = await formatOppositeSalesValue(
      metricsData.salesInPeriod ?? 0,
      convertToBRL
    );

    console.log(`📊 Sales value formatado: ${salesValue}`);
    console.log(`📊 Opposite sales value: ${oppositeSalesValue}`);

    const metricsArray: MetricData[] = [
      {
        label: t.ordersInPeriod,
        value: String(metricsData.ordersInPeriod ?? 0),
        color: metricColors.ordersInPeriod,
      },
      {
        label: t.creditsTotal,
        value: (metricsData.creditsTotal ?? 0).toLocaleString(locale),
        color: metricColors.creditsTotal,
      },
      {
        label: t.creditsUsed,
        value: (metricsData.creditsUsed ?? 0).toLocaleString(locale),
        color: metricColors.creditsUsed,
      },
      {
        label: t.creditsAvailable,
        value: (metricsData.creditsAvailable ?? 0).toLocaleString(locale),
        color: metricColors.creditsAvailable,
      },
    ];

    // Adicionar métrica de vendas (com toggle de moeda)
    metricsArray.push({
      label: convertToBRL ? t.salesInPeriodBRL : t.salesInPeriodUSD,
      value: salesValue,
      color: metricColors.salesInPeriod,
      oppositeValue: oppositeSalesValue,
    });

    return metricsArray;
  };

  // Função auxiliar para criar e definir métricas
  const createAndSetMetrics = async (
    data: CreditsMetrics,
    convertToBRL: boolean
  ) => {
    const newMetrics = await createMetrics(data, convertToBRL);
    setMetrics(newMetrics);
  };

  // Função para obter métricas de fallback
  const getFallbackMetrics = async (
    convertToBRL: boolean
  ): Promise<MetricData[]> => {
    const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

    const formatSalesValue = async (
      value: number,
      isBRL: boolean
    ): Promise<string> => {
      try {
        if (!isBRL) {
          return formatCurrency(value, "USD");
        }

        const convertedValue = await convertCurrency(value, "USD", "BRL");

        if (!convertedValue || convertedValue === 0) {
          const fallbackValue = value * 5.0;
          return formatCurrency(fallbackValue, "BRL");
        }

        return formatCurrency(convertedValue, "BRL");
      } catch (error) {
        console.error("Erro no fallback:", error);
        return formatCurrency(value, "USD");
      }
    };

    const formatOppositeSalesValue = async (
      value: number,
      isBRL: boolean
    ): Promise<string> => {
      try {
        if (isBRL) {
          return formatCurrency(value, "USD");
        } else {
          const convertedValue = await convertCurrency(value, "USD", "BRL");
          if (!convertedValue || convertedValue === 0) {
            const fallbackValue = value * 5.0;
            return formatCurrency(fallbackValue, "BRL");
          }
          return formatCurrency(convertedValue, "BRL");
        }
      } catch (error) {
        return isBRL
          ? formatCurrency(value, "USD")
          : formatCurrency(value * 5.0, "BRL");
      }
    };

    const fallbackSalesValue = await formatSalesValue(0, convertToBRL);
    const oppositeSalesValue = await formatOppositeSalesValue(0, convertToBRL);

    const fallbackMetrics: MetricData[] = [
      {
        label: t.ordersInPeriod,
        value: "0",
        color: "gray",
      },
      {
        label: t.creditsTotal,
        value: "0",
        color: "gray",
      },
      {
        label: t.creditsUsed,
        value: "0",
        color: "gray",
      },
      {
        label: t.creditsAvailable,
        value: "0",
        color: "gray",
      },
      {
        label: convertToBRL ? t.salesInPeriodBRL : t.salesInPeriodUSD,
        value: fallbackSalesValue,
        color: "gray",
        oppositeValue: oppositeSalesValue,
      },
    ];

    return fallbackMetrics;
  };

  // Função para lidar com toggle de moeda
  const handleCardCurrencyToggle = async (
    cardIndex: number,
    newIsBRL: boolean
  ) => {
    // Verificar se é o card de vendas (último card)
    if (cardIndex === metrics.length - 1) {
      setIsConvertedToBRL(newIsBRL);

      // Se temos dados das métricas, recriá-las com a nova configuração
      if (metricsData) {
        await createAndSetMetrics(metricsData, newIsBRL);
      }
    }
  };

  // Efeito principal para carregar dados
  useEffect(() => {
    if (hidden) {
      setLoading(false);
      return;
    }

    const fetchUserAndMetrics = async () => {
      try {
        setLoading(true);
        setError(null);

        const userData = await fetchUserData();
        const currentUserEmail = userData?.email;

        if (!currentUserEmail) {
          console.warn("[Credits]", t.fallbackMessage);
          const fallbackMetrics = await getFallbackMetrics(isConvertedToBRL);
          setMetrics(fallbackMetrics);
          setLoading(false);
          return;
        }

        setUserEmail(currentUserEmail);

        // Buscar configurações e métricas em paralelo
        const [creditsSettingsResult, metricsResult] = await Promise.allSettled(
          [fetchCreditsSettings(), fetchCreditsMetrics(currentUserEmail)]
        );

        // Processar configurações
        if (creditsSettingsResult.status === "fulfilled") {
          setCreditsSettings(creditsSettingsResult.value);
        } else {
          console.warn(
            "[Credits]",
            t.settingsWarning,
            creditsSettingsResult.reason
          );
          setCreditsSettings({
            unitPrice: 0,
            minCredits: 100,
            maxCreditPurchaseLimit: 5000.0,
          });
        }

        // Processar métricas
        if (metricsResult.status === "fulfilled") {
          const metricsData = metricsResult.value;
          setMetricsData(metricsData);

          // Determinar se precisa converter para BRL
          const shouldConvertToBRL = userLanguage === "PORTUGUESE";
          setIsConvertedToBRL(shouldConvertToBRL);

          // Criar métricas
          await createAndSetMetrics(metricsData, shouldConvertToBRL);
        } else {
          throw metricsResult.reason;
        }
      } catch (err: any) {
        console.error("❌ [Credits] Error loading credit metrics:", err);
        setError(err.message || t.errorTitle);
        const fallbackMetrics = await getFallbackMetrics(isConvertedToBRL);
        setMetrics(fallbackMetrics);
        setCreditsSettings({
          unitPrice: 0,
          minCredits: 100,
          maxCreditPurchaseLimit: 5000.0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndMetrics();
  }, [hidden, userLanguage]);

  // Efeito para atualizar métricas quando a configuração de moeda mudar
  useEffect(() => {
    const updateMetrics = async () => {
      if (metricsData) {
        console.log(
          `🔄 Atualizando métricas, isConvertedToBRL: ${isConvertedToBRL}`
        );
        await createAndSetMetrics(metricsData, isConvertedToBRL);
      }
    };

    updateMetrics();
  }, [isConvertedToBRL, userLanguage]);

  const refetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);

      const userData = await fetchUserData();
      const currentUserEmail = userData?.email;

      if (!currentUserEmail) {
        setError(t.noUserError);
        const fallbackMetrics = await getFallbackMetrics(isConvertedToBRL);
        setMetrics(fallbackMetrics);
        setLoading(false);
        return;
      }

      setUserEmail(currentUserEmail);

      // Buscar configurações e métricas
      const [creditsSettingsResult, metricsResult] = await Promise.allSettled([
        fetchCreditsSettings(),
        fetchCreditsMetrics(currentUserEmail),
      ]);

      if (creditsSettingsResult.status === "fulfilled") {
        setCreditsSettings(creditsSettingsResult.value);
      } else {
        console.warn("[Credits]", t.settingsWarning);
        setCreditsSettings({
          unitPrice: 0,
          minCredits: 100,
          maxCreditPurchaseLimit: 5000.0,
        });
      }

      if (metricsResult.status === "fulfilled") {
        const metricsData = metricsResult.value;
        setMetricsData(metricsData);
        await createAndSetMetrics(metricsData, isConvertedToBRL);
      } else {
        throw metricsResult.reason;
      }
    } catch (err: any) {
      console.error("[Credits] Error refetching metrics:", err);
      setError(err.message || t.errorTitle);
    } finally {
      setLoading(false);
    }
  };

  console.log("📈 metrics atual:", metrics);

  return (
    <div
      hidden={hidden}
      className="mx-8 my-12 lg:mx-16 lg:my-16 bg-gray-50 min-h-screen pb-24"
    >
      {/* Formulário de compra de créditos */}
      <div className="mb-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">{t.title}</h2>
        <CreditsForm
          unitPrice={creditsSettings?.unitPrice || null}
          minCredits={creditsSettings?.minCredits || null}
          maxCreditPurchaseLimit={
            creditsSettings?.maxCreditPurchaseLimit || null
          }
          userLanguage={userLanguage}
        />
      </div>

      {/* Métricas de créditos */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">
          {t.creditMetrics}
        </h2>
      </div>

      {/* Loading/Error com mais espaçamento */}
      {loading && (
        <div className="flex items-center justify-center py-16 px-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <span className="ml-6 text-lg text-gray-500 font-medium">
            {t.loadingText}
          </span>
        </div>
      )}

      {error && (
        <div className="mb-8 p-8 bg-red-50 border-2 border-red-200 rounded-2xl max-w-2xl mx-auto">
          <p className="text-lg text-red-600 mb-4 font-medium">{error}</p>
          <button
            onClick={refetchMetrics}
            className="px-6 py-3 bg-red-100 text-red-700 font-medium rounded-xl hover:bg-red-200 transition-all duration-200"
          >
            {t.tryAgain}
          </button>
        </div>
      )}

      {/* Grid com espaçamento expandido */}
      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12 max-w-7xl mx-auto">
          {metrics.map((metric: any, index: any) => (
            <div key={`metric-${index}`} className="group">
              <MetricCard
                label={metric.label}
                value={metric.value}
                color={metric.color}
                sublabel={metric.sublabel}
                showCurrencyToggle={index === metrics.length - 1} // Último card (vendas)
                oppositeValue={metric.oppositeValue}
                isBRL={isConvertedToBRL && index === metrics.length - 1}
                onCurrencyToggle={(newIsBRL) =>
                  handleCardCurrencyToggle(index, newIsBRL)
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
