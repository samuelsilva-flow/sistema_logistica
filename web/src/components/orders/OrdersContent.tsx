"use client";

import { useEffect, useState, useCallback } from "react";
import { OrdersToolbar } from "./OrdersToolbar";
import { OrdersTable } from "./OrdersTable";
import { OrderDetailsModal } from "./OrderDetailsModal";
import type {
  Order,
  OrderStatusFilter,
  TrackingSearchResponse,
  OrdersApiResponse,
  ApiOrder,
} from "@/types/orders.types";
import type { ShopifyStore, StoresResponse } from "@/types/shopify.types";
import { convertCurrency, formatCurrency } from "@/utils/currencyConverter";

// Funções utilitárias
const filterToApiStatus = (filter: OrderStatusFilter): string => {
  switch (filter) {
    case "pending":
    case "shipped":
    case "delivered":
    case "with-tracking":
    case "without-tracking":
      return filter;
    case "all":
    default:
      return "all";
  }
};

const apiStatusToOrderStatus = (apiStatus: string) => {
  const normalized = apiStatus.toLowerCase().trim();
  if (normalized === "pending" || normalized.includes("pending"))
    return "PENDING";
  if (normalized === "shipped" || normalized.includes("shipped"))
    return "SHIPPED";
  if (normalized === "delivered" || normalized.includes("delivered"))
    return "DELIVERED";
  return "PENDING";
};

interface OrderWithCurrency extends Order {
  formatted_total: string;
  original_currency: string;
  shopify_store_id?: number;
}

// Função para criar um pedido com informações de moeda
const apiOrderToOrder = (
  apiOrder: ApiOrder,
  storesMap: Map<number, ShopifyStore>
): OrderWithCurrency => {
  try {
    const status = apiStatusToOrderStatus(apiOrder.status);

    // Obter shopify_store_id da order da API
    const shopifyStoreId = apiOrder.shopifyStoreId;
    let originalCurrency = "USD"; // Default

    // Buscar currencyCode usando o shopify_store_id
    if (shopifyStoreId && storesMap.has(shopifyStoreId)) {
      const store = storesMap.get(shopifyStoreId);
      originalCurrency = store?.currencyCode || "USD";
    }

    return {
      id: apiOrder.id,
      external_id: apiOrder.shopifyId || apiOrder.id,
      total_amount: typeof apiOrder.total === "number" ? apiOrder.total : 0,
      status: status,
      shipped_at: null,
      created_at: apiOrder.date || new Date().toISOString(),
      updated_at: apiOrder.date || new Date().toISOString(),
      customer_name:
        typeof apiOrder.customer === "string" ? apiOrder.customer : "Unknown",
      customer_email: undefined,
      tracking_status: apiOrder.tracking ? "CREATED" : null,
      items_count: 0,
      formatted_total: "", // Será preenchido depois
      original_currency: originalCurrency,
      shopify_store_id: shopifyStoreId,
    };
  } catch (error) {
    console.error("Error converting ApiOrder to Order:", error);
    return {
      id: apiOrder.id || "unknown",
      external_id: apiOrder.shopifyId || "unknown",
      total_amount: 0,
      status: "PENDING",
      shipped_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      customer_name: "Unknown",
      tracking_status: null,
      items_count: 0,
      formatted_total: "",
      original_currency: "USD",
      shopify_store_id: undefined,
    };
  }
};

interface ContentProps {
  hidden: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

type Currency = "BRL" | "USD";

export function OrdersContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [filter, setFilter] = useState<OrderStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<OrderWithCurrency[]>([]);
  const [tabCounts, setTabCounts] = useState({
    all: 0,
    pending: 0,
    shipped: 0,
    delivered: 0,
    withTracking: 0,
    withoutTracking: 0,
  });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados para o modal de detalhes
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderDetails, setOrderDetails] =
    useState<TrackingSearchResponse | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Estados para conversão de moeda
  const [storesMap, setStoresMap] = useState<Map<number, ShopifyStore>>(
    new Map()
  );
  const [loadingStores, setLoadingStores] = useState<boolean>(false);
  const [storesError, setStoresError] = useState<string | null>(null);

  const rowsPerPage = 10;

  // Determinar qual moeda mostrar baseado no idioma do usuário
  const targetCurrency = userLanguage === "PORTUGUESE" ? "BRL" : "USD";
  const shouldConvertToBRL = userLanguage === "PORTUGUESE";

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Pedidos",
      totalOrders: "pedidos totais",
      tryAgain: "Tentar novamente",
      noResults: "Nenhum resultado encontrado",
      showingOrders: "Mostrando",
      of: "de",
      rowsPerPage: "Linhas por página:",
      page: "Página",
      ofPages: "de",
      refresh: "Atualizar",
      noOrders: "Nenhum pedido encontrado",
      searchSuggestions: "Tente usar termos de busca diferentes ou filtros",
      all: "Todos",
      pending: "Pendentes",
      shipped: "Enviados",
      delivered: "Entregues",
      withTracking: "Com Rastreamento",
      withoutTracking: "Sem Rastreamento",
      errorMessage: "Falha ao carregar pedidos",
      loading: "Carregando pedidos...",
      loadingExchangeRate: "Carregando taxa de câmbio...",
      exchangeRateError: "Erro ao carregar taxa de câmbio",
      loadingStores: "Carregando informações das lojas...",
      storesError: "Erro ao carregar lojas",
    },
    ENGLISH: {
      title: "Orders",
      totalOrders: "total orders",
      tryAgain: "Try again",
      noResults: "No results found",
      showingOrders: "Showing",
      of: "of",
      rowsPerPage: "Rows per page:",
      page: "Page",
      ofPages: "of",
      refresh: "Refresh",
      noOrders: "No orders found",
      searchSuggestions: "Try using different search terms or filters",
      all: "All",
      pending: "Pending",
      shipped: "Shipped",
      delivered: "Delivered",
      withTracking: "With Tracking",
      withoutTracking: "Without Tracking",
      errorMessage: "Failed to load orders",
      loading: "Loading orders...",
      loadingExchangeRate: "Loading exchange rate...",
      exchangeRateError: "Error loading exchange rate",
      loadingStores: "Loading stores information...",
      storesError: "Error loading stores",
    },
  };

  const t = translations[userLanguage];

  // 1. Função para buscar stores do Shopify e criar um Map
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
        // Criar um Map com id da store como chave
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

  // 2. Função para converter e formatar o total de UMA order
  const convertAndFormatOrderTotal = useCallback(
    async (
      amount: number,
      originalCurrency: string,
      targetCurrency: string
    ): Promise<string> => {
      console.log("Converting order total:", {
        amount,
        originalCurrency,
        targetCurrency,
        shouldConvert: originalCurrency !== targetCurrency,
      });

      // Se não precisa converter, retorna formatado na moeda original
      if (originalCurrency === targetCurrency) {
        return formatCurrency(amount, originalCurrency as Currency);
      }

      // Converter entre moedas usando as funções que já têm rate interno
      let convertedAmount = amount;
      let shouldFormatAsBRL = targetCurrency === "BRL";

      if (originalCurrency === "BRL" && targetCurrency === "USD") {
        // BRL → USD
        convertedAmount = await convertCurrency(amount, "BRL", "USD");
        shouldFormatAsBRL = false;
        console.log(
          `Converted BRL → USD: ${amount} BRL = ${convertedAmount} USD`
        );
      } else if (originalCurrency === "USD" && targetCurrency === "BRL") {
        // USD → BRL
        convertedAmount = await convertCurrency(amount, "USD", "BRL");
        shouldFormatAsBRL = true;
        console.log(
          `Converted USD → BRL: ${amount} USD = ${convertedAmount} BRL`
        );
      } else {
        // Para outras moedas, tratar como USD ou manter original
        if (targetCurrency === "BRL") {
          // Outra moeda → BRL (via USD)
          convertedAmount = await convertCurrency(amount, "USD", "BRL");
          shouldFormatAsBRL = true;
        } else {
          // Outra moeda → USD (mostrar como está)
          shouldFormatAsBRL = false;
        }
      }

      const formatted = formatCurrency(
        convertedAmount,
        targetCurrency as Currency
      );
      console.log("Formatted result:", {
        convertedAmount,
        shouldFormatAsBRL,
        formatted,
      });

      return formatted;
    },
    []
  );

  // 3. Função para mapear ApiOrder para Order com formatação de moeda
  const mapApiOrdersToOrders = useCallback(
    async (
      apiOrders: ApiOrder[],
      stores: Map<number, ShopifyStore>
    ): Promise<OrderWithCurrency[]> => {
      if (!Array.isArray(apiOrders)) {
        console.warn("apiOrders is not an array");
        return [];
      }

      console.log("Mapping orders:", apiOrders.length, "orders found");

      const validApiOrders = apiOrders.filter(
        (apiOrder) => apiOrder && apiOrder.id
      );

      // Map to array of promises
      const orderPromises = validApiOrders.map(async (apiOrder) => {
        const order = apiOrderToOrder(apiOrder, stores);

        // Obter currencyCode da store
        let originalCurrency = "USD";
        if (order.shopify_store_id && stores.has(order.shopify_store_id)) {
          const store = stores.get(order.shopify_store_id);
          originalCurrency = store?.currencyCode || "USD";
        }

        // Aplicar formatação de moeda individualmente
        // SÓ converter se for necessário
        if (originalCurrency !== targetCurrency) {
          order.formatted_total = await convertAndFormatOrderTotal(
            order.total_amount,
            originalCurrency,
            targetCurrency
          );
        } else {
          // Se já está na moeda correta, apenas formatar
          order.formatted_total = formatCurrency(
            order.total_amount,
            targetCurrency as Currency
          );
        }

        // Atualizar original_currency no caso de fallback
        order.original_currency = originalCurrency;

        console.log("Mapped order:", {
          id: order.id,
          amount: order.total_amount,
          formatted: order.formatted_total,
          originalCurrency: order.original_currency,
          storeId: order.shopify_store_id,
          conversionNeeded: originalCurrency !== targetCurrency,
        });

        return order;
      });

      // Wait for all promises to resolve
      const mappedOrders = await Promise.all(orderPromises);

      console.log("Total mapped orders:", mappedOrders.length);
      return mappedOrders;
    },
    [targetCurrency, convertAndFormatOrderTotal]
  );

  // 4. Função principal para buscar lista de pedidos
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log("Starting to fetch orders...");

      // Carregar stores primeiro para ter o Map
      setLoadingStores(true);
      setStoresError(null);

      console.log("Fetching stores...");
      const storesData = await fetchStoresMap();
      setStoresMap(storesData);

      setLoadingStores(false);

      // Converter filtro para formato da API
      const apiStatus = filterToApiStatus(filter);

      // Construir parâmetros da API /api/orders
      const params = new URLSearchParams({
        status: apiStatus,
        page: page.toString(),
        limit: rowsPerPage.toString(),
        ...(search && { search: search.trim() }),
      });

      console.log("Fetching orders from API with params:", params.toString());
      const response = await fetch(`/api/orders?${params.toString()}`, {
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }

      const data: OrdersApiResponse = await response.json();
      console.log("Orders API response received:", {
        success: data.success,
        totalOrders: data.orders?.length || 0,
        totalCount: data.total,
      });

      if (data.success && data.orders) {
        // Verificar estrutura dos orders
        console.log(
          "Sample API order structure:",
          data.orders[0]
            ? {
                id: data.orders[0].id,
                total: data.orders[0].total,
                shopifyStoreId: data.orders[0].shopifyStoreId,
              }
            : "No orders"
        );

        // Converter dados da API para formato interno com formatação de moeda
        console.log("Mapping orders with stores data...");
        const convertedOrders = await mapApiOrdersToOrders(
          data.orders,
          storesData
        );

        console.log(
          "First 3 converted orders:",
          convertedOrders.slice(0, 3).map((o: any) => ({
            id: o.id,
            total_amount: o.total_amount,
            formatted_total: o.formatted_total,
            original_currency: o.original_currency,
            store_id: o.shopify_store_id,
          }))
        );

        setOrders(convertedOrders);
        setTotal(data.total);
        setTabCounts(
          data.tabCounts || {
            all: 0,
            pending: 0,
            shipped: 0,
            delivered: 0,
            withTracking: 0,
            withoutTracking: 0,
          }
        );
        console.log(
          "Orders set successfully:",
          convertedOrders.length,
          "orders"
        );
      } else {
        throw new Error(t.errorMessage);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError(error instanceof Error ? error.message : t.errorMessage);
      setOrders([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setLoadingStores(false);
    }
  }, [
    filter,
    search,
    page,
    rowsPerPage,
    t.errorMessage,
    fetchStoresMap,
    mapApiOrdersToOrders,
  ]);

  // 5. Função para buscar detalhes de um pedido específico
  const fetchOrderDetails = useCallback(
    async (orderId: string) => {
      if (!orderId) return;

      setDetailsLoading(true);
      setDetailsError(null);
      setOrderDetails(null);

      try {
        const response = await fetch(
          `/api/order-details?q=${encodeURIComponent(orderId)}`,
          {
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || `HTTP error! status: ${response.status}`
          );
        }

        const data: TrackingSearchResponse = await response.json();
        setOrderDetails(data);
      } catch (error) {
        console.error("Error fetching order details:", error);
        setDetailsError(
          error instanceof Error ? error.message : t.errorMessage
        );
      } finally {
        setDetailsLoading(false);
      }
    },
    [t.errorMessage]
  );

  // Efeitos
  useEffect(() => {
    console.log(
      "Component mounted or dependencies changed, fetching orders..."
    );
    fetchOrders();
  }, [fetchOrders]);

  // Efeito para recarregar pedidos quando o idioma mudar
  useEffect(() => {
    if (storesMap.size > 0) {
      // Recarregar pedidos quando o idioma mudar
      console.log("Language changed, refetching orders...");
      fetchOrders();
    }
  }, [targetCurrency]); // Apenas targetCurrency

  // Efeito para buscar detalhes quando um pedido é selecionado
  useEffect(() => {
    if (selectedOrderId) {
      fetchOrderDetails(selectedOrderId);
    }
  }, [selectedOrderId, fetchOrderDetails]);

  // Handlers
  const handleRowClick = useCallback((order: Order) => {
    setSelectedOrderId(order.id);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedOrderId(null);
    setOrderDetails(null);
    setDetailsError(null);
  }, []);

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleFilterChange = useCallback((value: OrderStatusFilter) => {
    setFilter(value);
    setPage(1);
  }, []);

  const handleRefresh = useCallback(() => {
    console.log("Refreshing orders...");
    fetchOrders();
  }, [fetchOrders]);

  // Cálculos de paginação
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));
  const startIndex = (page - 1) * rowsPerPage + 1;
  const endIndex = Math.min(startIndex + rowsPerPage - 1, total);

  const translatedTabCounts = {
    all: tabCounts.all,
    pending: tabCounts.pending,
    shipped: tabCounts.shipped,
    delivered: tabCounts.delivered,
    withTracking: tabCounts.withTracking,
    withoutTracking: tabCounts.withoutTracking,
  };

  return (
    <div hidden={hidden} className="mx-6 my-8 bg-gray-50 min-h-screen">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
        <OrdersToolbar
          tabCounts={translatedTabCounts}
          filter={filter}
          setFilter={handleFilterChange}
          search={search}
          setSearch={handleSearch}
          onRefresh={handleRefresh}
          loading={loading}
          userLanguage={userLanguage}
        />

        <div className="mb-4 p-2 bg-gray-100 rounded-md text-sm text-gray-600">
          {shouldConvertToBRL
            ? `💱 Mostrando valores em Reais (BRL) | Valores em USD convertidos automaticamente`
            : `💱 Showing values in US Dollars (USD) | BRL values converted automatically`}
        </div>

        {loadingStores && !loading && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-md mb-4">
            <div className="flex items-center">
              <svg
                className="animate-spin h-5 w-5 text-blue-500 mr-2"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <p className="text-blue-700">{t.loadingStores}</p>
            </div>
          </div>
        )}

        {storesError && !loading && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md mb-4">
            <div className="flex items-center">
              <svg
                className="h-5 w-5 text-yellow-500 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-yellow-700">{storesError}</p>
            </div>
          </div>
        )}

        {error && !loading && !storesError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md mb-4">
            <div className="flex items-center">
              <svg
                className="h-5 w-5 text-red-400 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-red-700">{error}</p>
            </div>
            <button
              onClick={fetchOrders}
              className="mt-2 text-sm text-red-600 hover:text-red-800 font-medium"
            >
              {t.tryAgain}
            </button>
          </div>
        )}

        {/* IMPORTANTE: OrdersTable deve usar order.formatted_total */}
        <OrdersTable
          orders={orders}
          onRowClick={handleRowClick}
          loading={loading}
          userLanguage={userLanguage}
        />

        {!loading && orders.length > 0 && (
          <div className="flex items-center justify-between text-xs text-gray-500 mt-4 px-2">
            <span>
              {total === 0
                ? t.noResults
                : `${t.showingOrders} ${startIndex}-${endIndex} ${t.of} ${total} ${t.totalOrders}`}
            </span>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <span>{t.rowsPerPage}</span>
                <button className="inline-flex items-center gap-1 px-2 py-1 border border-gray-200 rounded-full text-gray-700 bg-white">
                  <span>{rowsPerPage}</span>
                  <span className="text-[10px]">▼</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 disabled:opacity-40 hover:bg-gray-50 transition-colors"
                >
                  ‹
                </button>
                <span className="text-gray-700 text-xs">
                  {t.page} {page} {t.ofPages} {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 disabled:opacity-40 hover:bg-gray-50 transition-colors"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && orders.length === 0 && !error && !storesError && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="text-gray-400 mb-2">
              <svg
                className="w-12 h-12"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <p className="text-gray-500 mb-1">{t.noOrders}</p>
            {search && (
              <p className="text-sm text-gray-400">{t.searchSuggestions}</p>
            )}
            <button
              onClick={handleRefresh}
              className="mt-4 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {t.refresh}
            </button>
          </div>
        )}
      </div>

      {selectedOrderId && (
        <OrderDetailsModal
          isOpen={!!selectedOrderId}
          onClose={handleCloseModal}
          orderId={selectedOrderId}
          orderDetails={orderDetails}
          loading={detailsLoading}
          error={detailsError}
          userLanguage={userLanguage}
          storesMap={storesMap}
          shopifyStoreId={
            orders.find((order) => order.id === selectedOrderId)
              ?.shopify_store_id
          }
        />
      )}
    </div>
  );
}
