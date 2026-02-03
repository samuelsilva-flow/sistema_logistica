"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Globe } from "lucide-react";

// TIPOS PARA O IDIOMA
export type Language = "PORTUGUESE" | "ENGLISH";

// Opções de idioma para a combobox
export const languageOptions = [
  { value: "PORTUGUESE", label: "Português (PT)", flag: "🇧🇷" },
  { value: "ENGLISH", label: "English (EN)", flag: "🇺🇸" },
] as const;

interface LanguageSelectorProps {
  /** Modo de funcionamento: 'server' (atualiza API) ou 'local' (apenas no cliente) */
  mode: "server" | "local";
  /** Idioma inicial para modo local */
  initialLanguage?: Language;
  /** Idioma inicial para modo server (opcional, será buscado da API se não fornecido) */
  serverLanguage?: Language;
  /** Callback quando o idioma é alterado (apenas no modo local) */
  onLanguageChange?: (language: Language) => void;
  /** Callback quando o idioma é alterado com sucesso no servidor (apenas modo server) */
  onLanguageUpdated?: (language: Language) => void;
  /** Callback quando há erro ao buscar idioma do servidor */
  onServerError?: (error: string) => void;
  /** Textos customizados */
  texts?: {
    updating?: string;
    loading?: string;
    portuguese?: string;
    english?: string;
    selectLanguage?: string;
  };
  /** Classe CSS adicional */
  className?: string;
  /** Mostrar indicador de loading */
  showLoading?: boolean;
  /** Executar onChange na inicialização se idioma for detectado automaticamente */
  triggerChangeOnInit?: boolean;
}

// Chave para armazenar o idioma no localStorage
const LOCAL_STORAGE_KEY = "user_language_preference";

// Função para detectar idioma baseado na origem do acesso
const detectBrowserLanguage = (): Language => {
  if (typeof window === "undefined") return "PORTUGUESE";

  // 1. Primeiro tenta detectar pelo navegador
  const browserLang = navigator.language || (navigator as any).userLanguage;

  // Verifica se é português (pt, pt-BR, pt-PT, etc)
  if (browserLang && browserLang.toLowerCase().startsWith("pt")) {
    return "PORTUGUESE";
  }

  // Verifica se é inglês (en, en-US, en-GB, etc)
  if (browserLang && browserLang.toLowerCase().startsWith("en")) {
    return "ENGLISH";
  }

  // 2. Tenta detectar pelo timezone (Brasil = PORTUGUESE)
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone.includes("Brazil") || timezone.includes("America/Sao_Paulo")) {
      return "PORTUGUESE";
    }

    // Timezones de países de língua inglesa
    const englishTimezones = [
      "America/New_York",
      "America/Los_Angeles",
      "America/Chicago",
      "Europe/London",
      "Europe/Dublin",
      "Australia/Sydney",
      "Canada/Eastern",
      "Canada/Pacific",
    ];

    if (englishTimezones.some((tz) => timezone.includes(tz))) {
      return "ENGLISH";
    }
  } catch (error) {
    console.log("Não foi possível detectar timezone:", error);
  }

  // 3. Fallback baseado no domínio ou país do IP (detecção simples)
  const hostname = window.location.hostname;

  // Se o domínio terminar com .br, assume português
  if (hostname.endsWith(".br")) {
    return "PORTUGUESE";
  }

  // Se o domínio terminar com .com, .org, .net sem indicação específica, assume inglês
  if (
    hostname.endsWith(".com") ||
    hostname.endsWith(".org") ||
    hostname.endsWith(".net")
  ) {
    return "ENGLISH";
  }

  // 4. Fallback padrão
  return "PORTUGUESE";
};

export const LanguageSelector = ({
  mode,
  initialLanguage = "PORTUGUESE",
  serverLanguage: initialServerLanguage,
  onLanguageChange,
  onLanguageUpdated,
  onServerError,
  texts = {},
  className = "",
  showLoading = true,
  triggerChangeOnInit = true, // Nova prop para controlar este comportamento
}: LanguageSelectorProps) => {
  // Estado interno para o idioma
  const [userLanguage, setUserLanguage] = useState<Language>(initialLanguage);
  const [isUpdatingLanguage, setIsUpdatingLanguage] = useState(false);
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(mode === "server");
  const [serverError, setServerError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Refs para controlar callbacks
  const onLanguageChangeRef = useRef(onLanguageChange);
  const onLanguageUpdatedRef = useRef(onLanguageUpdated);
  const triggerChangeOnInitRef = useRef(triggerChangeOnInit);

  // Atualiza refs quando props mudam
  useEffect(() => {
    onLanguageChangeRef.current = onLanguageChange;
    onLanguageUpdatedRef.current = onLanguageUpdated;
    triggerChangeOnInitRef.current = triggerChangeOnInit;
  }, [onLanguageChange, onLanguageUpdated, triggerChangeOnInit]);

  // Textos com fallback
  const {
    updating = "Atualizando...",
    loading = "Carregando...",
    portuguese = "Português (PT)",
    english = "English (EN)",
    selectLanguage = "Selecionar idioma",
  } = texts;

  // Função para buscar idioma do servidor
  const fetchServerLanguage = useCallback(async () => {
    if (mode !== "server") return;

    try {
      setIsLoading(true);
      setServerError(null);

      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setServerError("Não autenticado");
          onServerError?.("Não autenticado");
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.user && data.user.language) {
        const serverLang = data.user.language;
        if (serverLang === "PORTUGUESE" || serverLang === "ENGLISH") {
          setUserLanguage(serverLang);
        }
      } else {
        throw new Error(data.message || "Failed to fetch user language");
      }
    } catch (error) {
      console.error("Error fetching server language:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to load language from server";

      setServerError(errorMessage);
      onServerError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [mode, onServerError]);

  // Função para atualizar idioma e chamar callback se necessário
  const updateLanguageAndNotify = useCallback(
    (newLanguage: Language, isInitialDetection = false) => {
      setUserLanguage(newLanguage);

      // Se for detecção inicial e triggerChangeOnInit for true, chama o callback
      if (
        isInitialDetection &&
        triggerChangeOnInitRef.current &&
        onLanguageChangeRef.current
      ) {
        onLanguageChangeRef.current(newLanguage);
      }
    },
    []
  );

  // Inicialização baseada no modo
  useEffect(() => {
    if (mode === "server") {
      if (initialServerLanguage) {
        setUserLanguage(initialServerLanguage);
        setIsLoading(false);
      } else {
        fetchServerLanguage();
      }
    } else {
      // Modo local: carrega do localStorage
      if (typeof window !== "undefined") {
        const savedLanguage = localStorage.getItem(
          LOCAL_STORAGE_KEY
        ) as Language;

        if (
          savedLanguage &&
          (savedLanguage === "PORTUGUESE" || savedLanguage === "ENGLISH")
        ) {
          // Tem idioma salvo localmente
          updateLanguageAndNotify(savedLanguage, false);
        } else {
          // Não tem idioma salvo: detecta automaticamente
          const detectedLanguage = detectBrowserLanguage();
          updateLanguageAndNotify(detectedLanguage, true);

          // Salva a detecção para uso futuro
          localStorage.setItem(LOCAL_STORAGE_KEY, detectedLanguage);
        }
      }
      setIsLoading(false);
    }

    // Marca como inicializado após a primeira renderização
    if (!isInitialized) {
      setIsInitialized(true);
    }
  }, [
    mode,
    initialServerLanguage,
    fetchServerLanguage,
    updateLanguageAndNotify,
    isInitialized,
  ]);

  // Fecha o dropdown quando clica fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".language-selector")) {
        setIsLanguageDropdownOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  // Função para alterar o idioma - Modo SERVER
  const handleLanguageChangeServer = async (newLanguage: Language) => {
    if (newLanguage === userLanguage || isLoading) {
      setIsLanguageDropdownOpen(false);
      return;
    }

    try {
      setIsUpdatingLanguage(true);
      setIsLanguageDropdownOpen(false);

      const response = await fetch("/api/user/language", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ language: newLanguage }),
      });

      // Verifica se a resposta é JSON válido
      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error("Erro ao parsear JSON:", e);
        throw new Error("Resposta inválida da API");
      }

      if (!response.ok) {
        throw new Error(
          data.message || `HTTP error! status: ${response.status}`
        );
      }

      if (data.success) {
        setUserLanguage(newLanguage);
        onLanguageUpdatedRef.current?.(newLanguage);

        // Recarrega a página após atualização bem-sucedida
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        throw new Error(data.message || "Failed to update language");
      }
    } catch (error) {
      console.error("Error updating language:", error);

      // Mostra mensagem de erro
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao atualizar idioma";

      alert(
        userLanguage === "PORTUGUESE"
          ? `Erro ao atualizar idioma: ${errorMessage}`
          : `Error updating language: ${errorMessage}`
      );

      setIsUpdatingLanguage(false);
    }
  };

  // Função para alterar o idioma - Modo LOCAL
  const handleLanguageChangeLocal = (newLanguage: Language) => {
    if (newLanguage === userLanguage || isLoading) {
      setIsLanguageDropdownOpen(false);
      return;
    }

    setIsLanguageDropdownOpen(false);
    setUserLanguage(newLanguage);

    // Salva no localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, newLanguage);
    }

    onLanguageChangeRef.current?.(newLanguage);
  };

  // Escolhe a função baseada no modo
  const handleLanguageChange =
    mode === "server" ? handleLanguageChangeServer : handleLanguageChangeLocal;

  // Obter a opção de idioma atual
  const currentLanguageOption = languageOptions.find(
    (option) => option.value === userLanguage
  );

  // Texto baseado no idioma atual
  const getLocalizedText = (portugueseText: string, englishText: string) => {
    return userLanguage === "PORTUGUESE" ? portugueseText : englishText;
  };

  // Labels dinâmicas
  const updatingText = getLocalizedText(
    texts.updating || "Atualizando...",
    texts.updating || "Updating..."
  );
  const loadingText = getLocalizedText(
    texts.loading || "Carregando...",
    texts.loading || "Loading..."
  );
  const selectLanguageText = getLocalizedText(
    texts.selectLanguage || "Selecionar idioma",
    texts.selectLanguage || "Select language"
  );

  // Se estiver carregando no modo server e showLoading for true
  if (isLoading && showLoading && mode === "server") {
    return (
      <div className={`inline-flex items-center px-3 py-2 ${className}`}>
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
        <span className="text-sm text-gray-500">{loadingText}</span>
      </div>
    );
  }

  return (
    <div className={`relative language-selector ${className}`}>
      <button
        onClick={() =>
          !isLoading && setIsLanguageDropdownOpen(!isLanguageDropdownOpen)
        }
        disabled={isLoading || isUpdatingLanguage}
        className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label={selectLanguageText}
      >
        {isUpdatingLanguage ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm text-gray-500">{updatingText}</span>
          </>
        ) : (
          <>
            <Globe className="w-5 h-5 text-gray-600" />

            <span className="text-sm font-medium text-gray-700">
              {currentLanguageOption?.flag} {currentLanguageOption?.label}
            </span>
            {!isLoading && (
              <svg
                className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                  isLanguageDropdownOpen ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            )}
          </>
        )}
      </button>

      {/* Dropdown de idiomas */}
      {isLanguageDropdownOpen && !isUpdatingLanguage && !isLoading && (
        <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50">
          {languageOptions.map((option: any) => (
            <button
              key={option.value}
              onClick={() => handleLanguageChange(option.value as Language)}
              className={`flex items-center w-full px-4 py-2 text-sm text-left hover:bg-gray-100 transition-colors ${
                userLanguage === option.value
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-gray-700"
              }`}
            >
              <span className="mr-2 text-lg">{option.flag}</span>
              <span>
                {option.value === "PORTUGUESE" ? portuguese : english}
              </span>
              {userLanguage === option.value && (
                <svg
                  className="w-4 h-4 ml-auto text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Indicador de erro */}
      {serverError && (
        <div className="absolute top-full mt-1 text-xs text-red-500">
          {serverError}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
