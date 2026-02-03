export interface OrderData {
  orderId: string;
  shopifyId: string;
  status: string;
  date: string; // ISO string
  shippedAt: string | null;
  estimatedDelivery: string | null;
  customer: string;
  email: string;
  totalAmount: number;
  storeId: number;
  total: string;
  formattedTotal: string;
  subtotal: string;
  shippingPrice: string;
  totalTax: string;
  tracking: {
    code: string;
    carrier: string;
    status: string;
    estimatedDeliveryDate: string | null;
    lastEventAt: string | null;
    createdAt: string;
  } | null;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
}
