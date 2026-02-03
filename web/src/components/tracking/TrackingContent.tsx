"use client";

import { useEffect, useState, useCallback } from "react";
import SearchIcon from "@mui/icons-material/Search";
import { MetricCard } from "@/components/layout/MetricCard";
import { TrackingOrderDetails } from "./TrackingOrderDetails";
import type { OrderData } from "@/types/tracking.types";
import type { ShopifyStore } from "@/types/shopify.types";
import {
  convertCurrency,
  formatCurrency,
  CurrencyCode,
} from "@/utils/currencyConverter";

interface ContentProps {
  hidden: boolean;
  userEmail: string;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

interface UserData {
  id: string;
  email: string;
  name?: string;
  role?: string;
  auto_tracking_enabled?: boolean;
}

interface Metric {
  label: string;
  value: string;
}

interface StoresResponse {
  success: boolean;
  stores: ShopifyStore[];
  error?: string;
}

export function TrackingContent({
  hidden,
  userEmail,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [search, setSearch] = useState("");
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados para moeda
  const [originalCurrency, setOriginalCurrency] = useState<string>("USD");
  const [storesMap, setStoresMap] = useState<Map<number, ShopifyStore>>(
    new Map()
  );
  const [loadingStores, setLoadingStores] = useState<boolean>(false);
  const [storesError, setStoresError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [metricsLoading, setMetricsLoading] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [autoTrackingEnabled, setAutoTrackingEnabled] =
    useState<boolean>(false);
  const [autoTrackingLoading, setAutoTrackingLoading] =
    useState<boolean>(false);

  // Estado para valores formatados
  const [formattedValues, setFormattedValues] = useState<
    Record<string, string>
  >({});

  // Traduções
  const translations = {
    PORTUGUESE: {
      checkingAuth: "Verificando autenticação...",
      authRequired: "Autenticação Necessária",
      authError: "Você precisa estar logado para acessar esta página.",
      goToLogin: "Ir para Login",
      autoTracking: "Rastreamento Automático",
      enableAutoTracking: "Ativar rastreamento automático para novos pedidos",
      saving: "Salvando...",
      trackingMetrics: "Métricas de Rastreamento",
      findGenerate: "Buscar e Gerar Rastreamento",
      searchPlaceholder: "Buscar por ID do Pedido ou Código de Rastreio",
      search: "Buscar",
      generating: "Gerando...",
      generate: "Gerar",
      sessionExpired: "Sessão expirada. Por favor, faça login novamente.",
      loginAgain: "Login novamente",
      searchError: "Por favor, insira um ID de Pedido ou Código de Rastreio",
      noEmailError: "Email do usuário não disponível",
      loginRequiredError: "Você precisa estar logado para buscar pedidos.",
      loginRequiredGenError:
        "Você precisa estar logado para gerar rastreamento.",
      pleaseSearchFirst: "Por favor, busque por um pedido primeiro",
      trackingAlreadyExists: "Rastreamento já existe:",
      trackingGenerated: "Rastreamento gerado com sucesso:",
      trackingsCreated: "Rastreamentos Criados",
      inTransit: "Em Trânsito",
      outForDelivery: "Saiu para Entrega",
      delivered: "Entregues",
      unknownError: "Um erro ocorreu",
      failedToLoadMetrics: "Falha ao carregar métricas",
      failedToUpdate: "Falha ao atualizar configuração",
      loadingStores: "Carregando informações das lojas...",
      storesError: "Erro ao carregar lojas",
      loadingExchangeRate: "Carregando taxa de câmbio...",
      exchangeRateError: "Erro ao carregar taxa de câmbio",
      currencyInfo: "💱 Mostrando valores em",
      currencyInfoBRL: "Reais (BRL)",
      currencyInfoUSD: "Dólares (USD)",
      exchangeRateInfo: "Taxa: 1 USD =",
    },
    ENGLISH: {
      checkingAuth: "Checking authentication...",
      authRequired: "Authentication Required",
      authError: "You need to be logged in to access this page.",
      goToLogin: "Go to Login",
      autoTracking: "Automatic Tracking",
      enableAutoTracking: "Enable automatic tracking for new orders",
      saving: "Saving...",
      trackingMetrics: "Tracking Metrics",
      findGenerate: "Find and Generate Tracking",
      searchPlaceholder: "Search by Order ID or Tracking Code",
      search: "Search",
      generating: "Generating...",
      generate: "Generate",
      sessionExpired: "Session expired. Please log in again.",
      loginAgain: "Login again",
      searchError: "Please enter an Order ID or Tracking Code",
      noEmailError: "User email not available",
      loginRequiredError: "You need to be logged in to search for orders.",
      loginRequiredGenError: "You need to be logged in to generate tracking.",
      pleaseSearchFirst: "Please search for an order first",
      trackingAlreadyExists: "Tracking already exists:",
      trackingGenerated: "Tracking generated successfully:",
      trackingsCreated: "Trackings Created",
      inTransit: "In Transit",
      outForDelivery: "Out for Delivery",
      delivered: "Delivered",
      unknownError: "An error occurred",
      failedToLoadMetrics: "Failed to load metrics",
      failedToUpdate: "Failed to update setting",
      loadingStores: "Loading stores information...",
      storesError: "Error loading stores",
      loadingExchangeRate: "Loading exchange rate...",
      exchangeRateError: "Error loading exchange rate",
      currencyInfo: "💱 Showing values in",
      currencyInfoBRL: "Reais (BRL)",
      currencyInfoUSD: "US Dollars (USD)",
      exchangeRateInfo: "Rate: 1 USD =",
    },
  };

  const t = translations[userLanguage];
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";
  const targetCurrency = userLanguage === "PORTUGUESE" ? "BRL" : "USD";

  // Funções utilitárias para moeda
  const fetchStoresMap = useCallback(async (): Promise<
    Map<number, ShopifyStore>
  > => {
    try {
      const response = await fetch("/api/shopify/store", {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        console.warn("Failed to fetch stores:", response.status);
        setStoresError(`${t.storesError}: ${response.status}`);
        return new Map();
      }

      const data: StoresResponse = await response.json();

      if (data.success) {
        const map = new Map<number, ShopifyStore>();
        data.stores.forEach((store) => {
          map.set(store.id, store);
        });
        console.log("Stores loaded:", {
          count: data.stores.length,
          stores: data.stores.map((s: any) => ({
            id: s.id,
            domain: s.shopDomain,
            currency: s.currencyCode,
          })),
        });
        return map;
      } else {
        console.error("Error in stores response:", data.error);
        setStoresError(data.error || t.storesError);
        return new Map();
      }
    } catch (error) {
      console.error("Error fetching stores:", error);
      setStoresError(error instanceof Error ? error.message : t.storesError);
      return new Map();
    }
  }, [t.storesError]);

  const determineOriginalCurrency = useCallback(
    (orderData: OrderData | null): string => {
      if (!orderData) return "USD";

      // Tentar obter do storeId no pedido
      if (orderData.storeId && storesMap.has(orderData.storeId)) {
        const store = storesMap.get(orderData.storeId);
        return store?.currencyCode || "USD";
      }

      // Fallback para moeda baseada no total
      if (orderData.total && orderData.total.includes("R$")) {
        return "BRL";
      } else if (orderData.total && orderData.total.includes("$")) {
        return "USD";
      }

      return "USD";
    },
    [storesMap]
  );

  // Função para formatar valores monetários com conversão
  const formatCurrencyValue = async (value: number, fromCurrency: string) => {
    // Se a moeda de destino for igual à original, não converter
    if (targetCurrency === fromCurrency) {
      return formatCurrency(value, targetCurrency);
    }

    try {
      // Converter entre moedas usando a função convertCurrency que agora é uma Promise
      const convertedAmount = await convertCurrency(
        value,
        fromCurrency as CurrencyCode,
        targetCurrency
      );

      return formatCurrency(convertedAmount, targetCurrency);
    } catch (error) {
      console.error("Error converting currency:", error);
      // Em caso de erro, retornar o valor original formatado
      return formatCurrency(value, targetCurrency);
    }
  };

  // Função para atualizar valores formatados quando a moeda muda
  const updateFormattedValues = useCallback(async () => {
    if (!orderData) return;

    const newFormattedValues: Record<string, string> = {};

    try {
      // Formatar total do pedido
      const numericValue = parseFloat(orderData.total.replace(/[^\d.-]/g, ""));
      if (!isNaN(numericValue)) {
        newFormattedValues.total = await formatCurrencyValue(
          numericValue,
          originalCurrency
        );
      }

      // Formatar subtotal se disponível
      if (orderData.subtotal) {
        const subtotalValue = parseFloat(
          orderData.subtotal.replace(/[^\d.-]/g, "")
        );
        if (!isNaN(subtotalValue)) {
          newFormattedValues.subtotal = await formatCurrencyValue(
            subtotalValue,
            originalCurrency
          );
        }
      }

      // Formatar valor de envio se disponível
      if (orderData.shippingPrice) {
        const shippingValue = parseFloat(
          orderData.shippingPrice.replace(/[^\d.-]/g, "")
        );
        if (!isNaN(shippingValue)) {
          newFormattedValues.shipping = await formatCurrencyValue(
            shippingValue,
            originalCurrency
          );
        }
      }

      // Formatar valor total de impostos se disponível
      if (orderData.totalTax) {
        const taxValue = parseFloat(orderData.totalTax.replace(/[^\d.-]/g, ""));
        if (!isNaN(taxValue)) {
          newFormattedValues.tax = await formatCurrencyValue(
            taxValue,
            originalCurrency
          );
        }
      }

      setFormattedValues(newFormattedValues);
    } catch (error) {
      console.error("Error updating formatted values:", error);
    }
  }, [orderData, originalCurrency, targetCurrency]);

  // Verificar autenticação e carregar recursos quando o componente montar
  useEffect(() => {
    if (!hidden) {
      checkAuth();
      loadStores();
    }
  }, [hidden]);

  const loadStores = async () => {
    setLoadingStores(true);
    setStoresError(null);
    try {
      const storesData = await fetchStoresMap();
      setStoresMap(storesData);
    } catch (error) {
      console.error("Error loading stores:", error);
    } finally {
      setLoadingStores(false);
    }
  };

  const checkAuth = async () => {
    try {
      setAuthLoading(true);
      setAuthError(null);

      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (data.success && data.user) {
        setIsAuthenticated(true);
        setAutoTrackingEnabled(data.user.auto_tracking_enabled || false);
      } else {
        setIsAuthenticated(false);
        if (data.message) {
          setAuthError(data.message);
        }
      }
    } catch (error) {
      console.error("Auth check error:", error);
      setIsAuthenticated(false);
      setAuthError("Authentication check failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAutoTrackingChange = async (checked: boolean) => {
    if (!isAuthenticated) {
      setError(t.loginRequiredError);
      return;
    }

    setAutoTrackingLoading(true);
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ auto_tracking_enabled: checked }),
      });

      if (!response.ok) {
        throw new Error(t.failedToUpdate);
      }

      setAutoTrackingEnabled(checked);
      setError(null);
    } catch (err) {
      console.error("Error updating auto tracking:", err);
      setError(t.failedToUpdate);
      setAutoTrackingEnabled(!checked);
    } finally {
      setAutoTrackingLoading(false);
    }
  };

  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    if (!isAuthenticated && !authLoading) {
      await checkAuth();
      if (!isAuthenticated) {
        throw new Error(t.sessionExpired);
      }
    }

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });

    if (!response.ok) {
      if (response.status === 401) {
        setIsAuthenticated(false);
        throw new Error(t.sessionExpired);
      }

      const errorData = await response
        .json()
        .catch(() => ({ error: t.unknownError }));
      throw new Error(
        errorData.error ||
          errorData.message ||
          `HTTP error! status: ${response.status}`
      );
    }

    return response;
  };

  // Atualizar valores formatados quando a moeda ou dados mudarem
  useEffect(() => {
    if (orderData && originalCurrency) {
      updateFormattedValues();
    }
  }, [orderData, originalCurrency, targetCurrency, updateFormattedValues]);

  useEffect(() => {
    if (!userEmail || hidden || !isAuthenticated || authLoading) return;

    const fetchMetrics = async () => {
      setMetricsLoading(true);
      try {
        const res = await fetchWithAuth(
          `/api/tracking/metrics?userEmail=${encodeURIComponent(userEmail)}`
        );

        const data = await res.json();

        setMetrics([
          {
            label: t.trackingsCreated,
            value: String(data.trackingsCreated || 0),
          },
          { label: t.inTransit, value: String(data.inTransit || 0) },
          { label: t.outForDelivery, value: String(data.outForDelivery || 0) },
          { label: t.delivered, value: String(data.delivered || 0) },
        ]);
      } catch (err: unknown) {
        console.error("Error fetching metrics:", err);
        let errorMessage = t.failedToLoadMetrics;
        if (err instanceof Error) errorMessage = err.message;
        setError(errorMessage);
        if (
          errorMessage.includes(t.sessionExpired) ||
          errorMessage.includes("Authentication required")
        ) {
          setMetrics([]);
        }
      } finally {
        setMetricsLoading(false);
      }
    };

    fetchMetrics();
  }, [userEmail, hidden, isAuthenticated, authLoading]);

  const handleSearch = async () => {
    if (!search.trim()) {
      setError(t.searchError);
      return;
    }
    if (!userEmail) {
      setError(t.noEmailError);
      return;
    }
    if (!isAuthenticated) {
      setError(t.loginRequiredError);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchWithAuth(
        `/api/tracking/search?q=${encodeURIComponent(
          search
        )}&userEmail=${encodeURIComponent(userEmail)}`
      );
      const data: OrderData = await response.json();

      // Determinar moeda original
      const currency = determineOriginalCurrency(data);
      setOriginalCurrency(currency);

      // Atualizar dados do pedido
      setOrderData(data);
    } catch (err: unknown) {
      let errorMessage = "Failed to search order";
      if (err instanceof Error) errorMessage = err.message;
      setError(errorMessage);
      setOrderData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!orderData) {
      setError(t.pleaseSearchFirst);
      return;
    }
    if (!isAuthenticated) {
      setError(t.loginRequiredGenError);
      return;
    }
    if (orderData.tracking) {
      alert(`${t.trackingAlreadyExists} ${orderData.tracking.code}`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchWithAuth("/api/tracking/generate", {
        method: "POST",
        body: JSON.stringify({
          orderId: orderData.orderId,
          userEmail,
        }),
      });

      const result = await response.json();
      await handleSearch();
      alert(`${t.trackingGenerated} ${result.tracking.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.unknownError);
    } finally {
      setLoading(false);
    }
  };

  const redirectToLogin = () => {
    const currentUrl = encodeURIComponent(window.location.pathname);
    window.location.href = `/login?redirect=${currentUrl}`;
  };

  if (authLoading) {
    return (
      <div
        hidden={hidden}
        className="px-10 py-8 bg-gray-50 min-h-screen flex items-center justify-center"
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t.checkingAuth}</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        hidden={hidden}
        className="px-10 py-8 bg-gray-50 min-h-screen flex items-center justify-center"
      >
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 max-w-md text-center mx-auto">
          <div className="text-yellow-500 text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {t.authRequired}
          </h2>
          <p className="text-gray-600 mb-6">{authError || t.authError}</p>
          <button
            onClick={redirectToLogin}
            className="w-full py-3 bg-primary-900 text-white rounded-lg font-medium text-sm hover:bg-primary-800 transition-colors"
          >
            {t.goToLogin}
          </button>
        </div>
      </div>
    );
  }

  const displayMetrics = metricsLoading
    ? [
        { label: t.trackingsCreated, value: "..." },
        { label: t.inTransit, value: "..." },
        { label: t.outForDelivery, value: "..." },
        { label: t.delivered, value: "..." },
      ]
    : metrics.length
    ? metrics
    : [
        { label: t.trackingsCreated, value: "0" },
        { label: t.inTransit, value: "0" },
        { label: t.outForDelivery, value: "0" },
        { label: t.delivered, value: "0" },
      ];

  return (
    <div
      hidden={hidden}
      className="mx-8 my-12 lg:mx-16 lg:my-16 bg-gray-50 min-h-screen space-y-16 pb-24"
    >
      {/* AUTO TRACKING */}
      <div className="bg-white rounded-3xl border-2 border-gray-200 shadow-2xl p-10 lg:p-12 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-lg font-semibold text-gray-900">
            {t.autoTracking}
          </h3>
        </div>
        <div className="flex items-center">
          <input
            id="autoTracking"
            name="autoTracking"
            type="checkbox"
            checked={autoTrackingEnabled}
            onChange={(e) => handleAutoTrackingChange(e.target.checked)}
            className="h-5 w-5 text-primary-900 focus:ring-primary-500 border-gray-300 rounded"
            disabled={autoTrackingLoading || !isAuthenticated}
          />
          <label
            htmlFor="autoTracking"
            className="ml-3 block text-sm font-medium text-gray-900 cursor-pointer select-none"
          >
            {t.enableAutoTracking}
          </label>
        </div>
        {autoTrackingLoading && (
          <p className="ml-8 mt-1 text-xs text-gray-500">{t.saving}</p>
        )}
      </div>

      {/* AUTH ERROR */}
      {authError && (
        <div className="p-8 lg:p-10 bg-yellow-50 border-2 border-yellow-200 rounded-3xl max-w-4xl mx-auto">
          <p className="text-sm text-yellow-800">⚠️ {authError}</p>
        </div>
      )}

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-12 lg:gap-16 xl:gap-20 max-w-7xl mx-auto">
        {displayMetrics.map((metric: any, index: any) => (
          <div key={`${metric.label}-${index}`} className="group">
            <MetricCard
              label={metric.label}
              value={metric.value}
              isBRL={false}
              // className="p-12 lg:p-16 xl:p-20 shadow-3xl hover:shadow-[0_35px_60px_rgba(0,0,0,0.15)] transition-all duration-500 hover:-translate-y-4 hover:scale-[1.05] border-2 border-gray-200 hover:border-gray-300 rounded-3xl bg-gradient-to-br from-white/95 to-white/80 backdrop-blur-xl h-full min-h-[280px]"
            />
          </div>
        ))}
      </div>

      {/* SEARCH SECTION */}
      <div className="bg-white rounded-3xl border-2 border-gray-200 shadow-3xl p-12 lg:p-16 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <h2 className="text-lg font-semibold text-gray-900">
            {t.findGenerate}
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 mb-12">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <SearchIcon sx={{ fontSize: 18 }} />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value.trim())}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder={t.searchPlaceholder}
              className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-2xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary-200 focus:border-primary-300 transition-all duration-300 shadow-lg"
              disabled={loading || !isAuthenticated}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading || !isAuthenticated}
              className="flex-1 px-6 py-4 rounded-2xl bg-gray-600 text-white text-sm font-medium shadow-3xl hover:shadow-[0_25px_50px_rgba(0,0,0,0.25)] hover:bg-gray-700 hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? `${t.search}...` : t.search}
            </button>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || !orderData || !isAuthenticated}
              className="flex-1 px-6 py-4 rounded-2xl bg-primary-900 text-white text-sm font-medium shadow-3xl hover:shadow-[0_25px_50px_rgba(0,0,0,0.25)] hover:bg-primary-800 hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? `${t.generating}...` : t.generate}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-12 p-6 bg-red-50 border-2 border-red-200 rounded-2xl text-sm text-red-600">
            {error}
            {error.includes(t.sessionExpired) && (
              <button
                onClick={redirectToLogin}
                className="ml-2 text-red-700 underline hover:text-red-800"
              >
                {t.loginAgain}
              </button>
            )}
          </div>
        )}

        {orderData && (
          <TrackingOrderDetails
            orderData={orderData}
            userLanguage={userLanguage}
            originalCurrency={originalCurrency}
            targetCurrency={targetCurrency}
            storesMap={storesMap}
            formattedValues={formattedValues}
          />
        )}
      </div>
    </div>
  );
}
