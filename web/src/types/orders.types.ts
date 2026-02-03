// Tipos para filtros da toolbar
export type OrderStatusFilter =
  | "all"
  | "pending" // Minúsculo para compatibilidade com API /api/orders
  | "shipped" // Minúsculo para compatibilidade com API /api/orders
  | "delivered" // Minúsculo para compatibilidade com API /api/orders
  | "with-tracking"
  | "without-tracking";

// Tipos de status do pedido (internos, maiúsculos)
export type OrderStatus = "PENDING" | "SHIPPED" | "DELIVERED";

// Tipos de status de rastreamento
export type TrackingStatus =
  | "CREATED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "EXCEPTION";

// Interfaces para produtos
export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string | null;
  price: number;
  created_at: string;
  updated_at: string;
}

// Interfaces para itens do pedido
export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  product: Product;
  created_at: string;
  updated_at: string;
}

// Interfaces para eventos de rastreamento
export interface TrackingEvent {
  id: string;
  status: TrackingStatus;
  description: string;
  location: string | null;
  event_time: string;
  created_at: string;
}

// Interfaces para informações de rastreamento
export interface TrackingInfo {
  id: string;
  code: string;
  carrier: string;
  status: TrackingStatus;
  estimatedDeliveryDate: string | null;
  lastEventAt: string | null;
  createdAt: string;
  updatedAt: string;
  events: TrackingEvent[];
}

// Interfaces para eventos do pedido
export interface OrderEvent {
  id: string;
  status: OrderStatus;
  note: string | null;
  event_time: string;
}

// Interfaces para cliente
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  document: string | null;
  created_at: string;
  updated_at: string;
}

// =====================================================================
// RESPOSTAS DAS APIs
// =====================================================================

/**
 * Resposta da API /api/orders
 * Formato transformado que a API retorna
 */
export interface ApiOrder {
  id: string; // ID interno completo
  shopifyStoreId: number;
  orderId: string; // ID formatado (primeiros 10 caracteres)
  shopifyId: string; // external_id do Shopify
  customer: string; // Nome do cliente
  total: number; // Valor total do pedido
  status: string; // Status formatado: "Pending", "Shipped", "Delivered"
  tracking: boolean; // Se tem rastreamento
  date: string; // Data formatada: "YYYY-MM-DD"
  formatted_total: string;
  original_currency: string;
  shopify_store_id?: number;
}

/**
 * Resposta completa da API /api/orders
 */
export interface OrdersApiResponse {
  success: boolean;
  orders: ApiOrder[];
  total: number;
  page: number;
  limit: number;
  tabCounts: {
    all: number;
    pending: number;
    shipped: number;
    delivered: number;
    withTracking: number;
    withoutTracking: number;
  };
}

/**
 * Resposta da API /api/order-details
 */
export interface TrackingSearchResponse {
  // Informações básicas
  orderId: string;
  shopifyId: string;
  status: OrderStatus;
  date: string;
  shippedAt: string | null;
  created_at: string;
  updated_at: string;

  // Informações do cliente
  customer: string;
  email: string;
  phone: string | null;
  document: string | null;
  customerDetails: Customer;

  // Informações financeiras
  totalAmount: number;
  itemsSubtotal: number;
  shipping: number;
  tax: number;

  // Itens do pedido
  items: OrderItem[];
  itemsCount: number;
  totalQuantity: number;

  // Informações de rastreamento
  tracking: TrackingInfo | null;

  // Histórico
  events: OrderEvent[];

  // Metadados
  metadata: {
    has_tracking: boolean;
    has_events: boolean;
    has_items: boolean;
    seller_id: string;
    customer_id: string;
    order_created: string;
    order_updated: string;
    tracking_created?: string;
    tracking_updated?: string;
  };
}

// =====================================================================
// INTERFACES PARA USO INTERNO NO FRONTEND
// =====================================================================

/**
 * Interface para uso interno no frontend (tabela de pedidos)
 */
export interface Order {
  id: string;
  external_id: string;
  total_amount: number;
  status: OrderStatus;
  shipped_at: string | null;
  created_at: string;
  updated_at: string;

  // Para exibição na tabela
  customer_name?: string;
  customer_email?: string;
  tracking_code?: string | null;
  tracking_status?: TrackingStatus | null;
  items_count?: number;

  formatted_total: string;
  original_currency: string;
  shopify_store_id?: number;
}

// =====================================================================
// PROPRIEDADES DOS COMPONENTES
// =====================================================================

// Props para OrdersToolbar
export interface OrdersToolbarProps {
  filter: OrderStatusFilter;
  setFilter: (f: OrderStatusFilter) => void;
  search: string;
  setSearch: (value: string) => void;
  onRefresh?: () => void;
  tabCounts?: {
    all: number;
    pending: number;
    shipped: number;
    delivered: number;
    withTracking: number;
    withoutTracking: number;
  };
  loading?: boolean;
}

// Props para OrdersTable
export interface OrdersTableProps {
  orders: Order[];
  onRowClick?: (order: Order) => void;
}

// Props para OrderDetailsModal
export interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string | null;
  orderDetails: TrackingSearchResponse | null;
  loading: boolean;
  error: string | null;
}

// Props para OrdersContent
export interface ContentProps {
  hidden: boolean;
}

// =====================================================================
// FUNÇÕES UTILITÁRIAS
// =====================================================================

/**
 * Normaliza status para exibição
 */
export const normalizeStatusForDisplay = (status: OrderStatus): string => {
  const statusMap: Record<OrderStatus, string> = {
    PENDING: "Pending",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
  };
  return statusMap[status];
};

/**
 * Retorna classes de cor para status
 */
export const getStatusColorClass = (status: OrderStatus): string => {
  switch (status) {
    case "DELIVERED":
      return "bg-green-100 text-green-800";
    case "SHIPPED":
      return "bg-blue-100 text-blue-800";
    case "PENDING":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

/**
 * Normaliza status de rastreamento para exibição
 */
export const normalizeTrackingStatusForDisplay = (
  status: TrackingStatus | null
): string => {
  if (!status) return "No Tracking";

  const statusMap: Record<TrackingStatus, string> = {
    CREATED: "Created",
    IN_TRANSIT: "In Transit",
    OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED: "Delivered",
    EXCEPTION: "Exception",
  };
  return statusMap[status];
};

/**
 * Retorna classes de cor para status de rastreamento
 */
export const getTrackingStatusColorClass = (
  status: TrackingStatus | null
): string => {
  if (!status) return "bg-gray-100 text-gray-800";

  switch (status) {
    case "DELIVERED":
      return "bg-green-100 text-green-800";
    case "IN_TRANSIT":
      return "bg-blue-100 text-blue-800";
    case "OUT_FOR_DELIVERY":
      return "bg-purple-100 text-purple-800";
    case "CREATED":
      return "bg-yellow-100 text-yellow-800";
    case "EXCEPTION":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

/**
 * Converte status da API para OrderStatus interno
 */
export const apiStatusToOrderStatus = (apiStatus: string): OrderStatus => {
  const normalized = apiStatus.toLowerCase();
  if (normalized.includes("pending")) return "PENDING";
  if (normalized.includes("shipped")) return "SHIPPED";
  if (normalized.includes("delivered")) return "DELIVERED";
  return "PENDING";
};

/**
 * Converte OrderStatusFilter para valor da API
 */
export const filterToApiStatus = (filter: OrderStatusFilter): string => {
  switch (filter) {
    case "pending":
    case "shipped":
    case "delivered":
    case "with-tracking":
    case "without-tracking":
      return filter;
    default:
      return "all";
  }
};

/**
 * Converte ApiOrder (da API) para Order (interno)
 */
export const apiOrderToOrder = (apiOrder: ApiOrder): Order => ({
  id: apiOrder.id,
  external_id: apiOrder.shopifyId,
  total_amount: apiOrder.total,
  status: apiOrder.status.toUpperCase() as OrderStatus,
  shipped_at: null,
  created_at: apiOrder.date,
  updated_at: apiOrder.date,
  customer_name: apiOrder.customer,
  tracking_status: apiOrder.tracking ? ("CREATED" as TrackingStatus) : null,
  formatted_total: apiOrder.formatted_total,
  original_currency: apiOrder.original_currency,
  shopify_store_id: apiOrder.shopify_store_id,
});

/**
 * Formata data para exibição
 */
export const formatTableDate = (dateString: string): string => {
  try {
    return new Date(dateString).toLocaleDateString("en-US");
  } catch {
    return dateString;
  }
};

/**
 * Formata moeda para exibição
 */
export const formatCurrency = (
  value: number,
  locale: "en-US" | "pt-BR" = "en-US"
): string => {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: locale === "en-US" ? "USD" : "BRL",
    minimumFractionDigits: 2,
  }).format(value);
};
