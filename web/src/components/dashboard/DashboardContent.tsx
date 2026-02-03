"use client";

import { useEffect, useState } from "react";
import { MetricCard } from "../layout/MetricCard";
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

interface DashboardMetrics {
  ordersInPeriod: number;
  creditsTotal: number;
  creditsUsed: number;
  creditsAvailable: number;
  salesInPeriod: number;
}

/**
 * DashboardContent Component
 */
export function DashboardContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Estado para conversão de moeda
  const [isConvertedToBRL, setIsConvertedToBRL] = useState<boolean>(
    userLanguage === "PORTUGUESE"
  );
  const [metricsData, setMetricsData] = useState<DashboardMetrics | null>(null);

  // Traduções
  const translations = {
    PORTUGUESE: {
      loading: "Carregando métricas do painel…",
      errorTryAgain: "Tentar novamente",
      authenticationError:
        "Autenticação necessária. Por favor, faça login novamente.",
      fetchError: "Falha ao buscar métricas do painel:",
      noUserError:
        "Nenhum email de usuário encontrado. Por favor, faça login novamente.",
      fallbackMessage:
        "Nenhum email de usuário encontrado na sessão, usando métricas de fallback",
      ordersInPeriod: "Pedidos no Período",
      creditsTotal: "Créditos Totais",
      creditsUsed: "Créditos Usados",
      creditsAvailable: "Créditos Disponíveis",
      salesInPeriod: "Vendas no Período",
      salesInPeriodUSD: "Vendas no Período ($)",
      salesInPeriodBRL: "Vendas no Período (R$)",
      loadingText: "Carregando métricas do painel…",
      errorTitle: "Erro ao carregar métricas",
    },
    ENGLISH: {
      loading: "Loading dashboard metrics…",
      errorTryAgain: "Try again",
      authenticationError: "Authentication required. Please log in again.",
      fetchError: "Failed to fetch dashboard metrics:",
      noUserError: "No user email found. Please log in again.",
      fallbackMessage: "No user email found in session, using fallback metrics",
      ordersInPeriod: "Orders in Period",
      creditsTotal: "Credits Total",
      creditsUsed: "Credits Used",
      creditsAvailable: "Credits Available",
      salesInPeriod: "Sales in Period",
      salesInPeriodUSD: "Sales in Period ($)",
      salesInPeriodBRL: "Sales in Period (R$)",
      loadingText: "Loading dashboard metrics…",
      errorTitle: "Error loading dashboard metrics",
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
        console.warn("[Dashboard] Failed to fetch user data:", response.status);
        return null;
      }

      const tempUser = await response.json();
      const userData = tempUser.user;
      return userData;
    } catch (error) {
      console.error("[Dashboard] Error fetching user data:", error);
      return null;
    }
  };

  // Buscar métricas do dashboard
  const fetchDashboardMetrics = async (
    email: string
  ): Promise<DashboardMetrics> => {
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
          "[Dashboard] Dashboard metrics error - Status:",
          response.status
        );

        if (response.status === 401) {
          throw new Error(t.authenticationError);
        }
        throw new Error(`${t.fetchError} ${response.status}`);
      }

      const data = await response.json();
      console.log("Dashboard metrics data:", data);
      return data;
    } catch (error) {
      console.error("[Dashboard] Error fetching dashboard metrics:", error);
      throw error;
    }
  };

  // Função para criar métricas - CORRIGIDA
  const createMetrics = async (
    metricsData: DashboardMetrics,
    convertToBRL: boolean
  ): Promise<MetricData[]> => {
    const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

    // Definir cores para as métricas
    const metricColors: Record<string, MetricColor> = {
      ordersInPeriod: "blue",
      creditsTotal: "blue",
      creditsUsed: "blue",
      creditsAvailable: "blue",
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

    // Usar Promise.all para garantir que todas as promises sejam resolvidas
    const salesValue = await formatSalesValue(
      metricsData.salesInPeriod ?? 0,
      convertToBRL
    );

    console.log(`📊 Sales value formatado: ${salesValue}`);

    return [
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
      {
        label: convertToBRL ? t.salesInPeriodBRL : t.salesInPeriodUSD,
        value: salesValue,
        color: metricColors.salesInPeriod,
        // IMPORTANTE: Passar o valor original em USD para conversão precisa
        valueInUSD: metricsData.salesInPeriod ?? 0,
      },
    ];
  };

  // Função auxiliar para criar e definir métricas
  const createAndSetMetrics = async (
    data: DashboardMetrics,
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

    const fallbackSalesValue = await formatSalesValue(0, convertToBRL);

    return [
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
        valueInUSD: 0,
      },
    ];
  };

  // Função para lidar com toggle de moeda
  const handleCardCurrencyToggle = async (
    cardIndex: number,
    newIsBRL: boolean
  ) => {
    // Se for o card de vendas (índice 4), atualizar o estado global
    if (cardIndex === 4) {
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
          console.warn("[Dashboard]", t.fallbackMessage);
          const fallbackMetrics = await getFallbackMetrics(isConvertedToBRL);
          setMetrics(fallbackMetrics);
          setLoading(false);
          return;
        }

        setUserEmail(currentUserEmail);

        // Buscar métricas
        const metricsData = await fetchDashboardMetrics(currentUserEmail);
        console.log("📊 Dados das métricas recebidos:", metricsData);
        setMetricsData(metricsData);

        // Determinar se precisa converter para BRL
        const shouldConvertToBRL = userLanguage === "PORTUGUESE";
        setIsConvertedToBRL(shouldConvertToBRL);

        // Criar métricas (o conversor já cuida da taxa internamente)
        await createAndSetMetrics(metricsData, shouldConvertToBRL);
      } catch (err: any) {
        console.error("❌ [Dashboard] Error loading dashboard metrics:", err);
        setError(err.message || t.errorTitle);
        const fallbackMetrics = await getFallbackMetrics(isConvertedToBRL);
        setMetrics(fallbackMetrics);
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

      const metricsData = await fetchDashboardMetrics(currentUserEmail);
      console.log("🔄 Dados refetched:", metricsData);
      setMetricsData(metricsData);
      await createAndSetMetrics(metricsData, isConvertedToBRL);
    } catch (err: any) {
      console.error("[Dashboard] Error refetching metrics:", err);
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
            {t.errorTryAgain}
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
                showCurrencyToggle={index === 4}
                oppositeValue={
                  index === 4
                    ? formatCurrency(metric.valueInUSD!, "USD")
                    : undefined
                }
                isBRL={isConvertedToBRL && index === 4}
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
