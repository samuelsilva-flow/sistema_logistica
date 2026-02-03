export interface ReportFilters {
  startDate: string;
  endDate: string;
  sellerId?: string;
  status?: string;
  groupBy?: 'day' | 'week' | 'month' | 'year';
}

export interface SalesReport {
  period: string;
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  orderCountByStatus: {
    pending: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
}

export interface CustomerReport {
  customerId: string;
  name: string;
  email: string;
  totalOrders: number;
  totalSpent: number;
  firstOrderDate: string;
  lastOrderDate: string;
  averageOrderValue: number;
}

export interface ProductReport {
  productId: string;
  sku: string;
  name: string;
  category: string | null;
  totalSold: number;
  totalRevenue: number;
  averagePrice: number;
}

export interface SellerPerformanceReport {
  sellerId: string;
  sellerName: string;
  email: string;
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  deliveryRate: number;
  customerSatisfaction: number;
}

export interface TrackingReport {
  trackingId: string;
  code: string;
  carrier: string;
  status: string;
  orderId: string;
  customerName: string;
  shippedAt: string;
  estimatedDelivery: string | null;
  actualDelivery: string | null;
  deliveryTimeDays: number | null;
}

export interface RevenueTrend {
  date: string;
  revenue: number;
  orders: number;
  averageTicket: number;
}

export interface ReportsApiResponse {
  success: boolean;
  data: {
    salesReport?: SalesReport[];
    customerReport?: CustomerReport[];
    productReport?: ProductReport[];
    sellerPerformance?: SellerPerformanceReport[];
    trackingReport?: TrackingReport[];
    revenueTrend?: RevenueTrend[];
  };
  summary: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    averageOrderValue: number;
    deliveryRate: number;
  };
  filters: ReportFilters;
}
