"use client";

import type { Order } from "@/types/orders.types";
import {
  getStatusColorClass,
  normalizeStatusForDisplay,
  getTrackingStatusColorClass,
  normalizeTrackingStatusForDisplay,
  formatTableDate,
} from "@/types/orders.types";

interface OrdersTableProps {
  orders: Order[];
  onRowClick?: (order: Order) => void;
  loading?: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

export function OrdersTable({
  orders,
  onRowClick,
  loading = false,
  userLanguage = "ENGLISH",
}: OrdersTableProps) {
  // Traduções
  const translations = {
    PORTUGUESE: {
      shopifyId: "SHOPIFY ID",
      customer: "CLIENTE",
      total: "TOTAL",
      status: "STATUS",
      tracking: "RASTREAMENTO",
      created: "CRIADO EM",
      noTracking: "Sem Rastreamento",
      noOrders: "Nenhum pedido encontrado",
      unknown: "Desconhecido",
      na: "N/A",
    },
    ENGLISH: {
      shopifyId: "SHOPIFY ID",
      customer: "CUSTOMER",
      total: "TOTAL",
      status: "STATUS",
      tracking: "TRACKING",
      created: "CREATED",
      noTracking: "No Tracking",
      noOrders: "No orders found",
      unknown: "Unknown",
      na: "N/A",
    },
  };

  const t = translations[userLanguage];
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

  // Formatador de moeda
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="mt-3 border-t border-gray-100">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 border-t border-gray-100">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="h-9 text-[11px] text-gray-500">
            <th className="pl-4 pr-2 align-middle">
              <input
                type="checkbox"
                className="h-3 w-3 rounded border-gray-300"
              />
            </th>
            <th className="pr-2 align-middle">#</th>
            <th className="px-2 align-middle">{t.shopifyId}</th>
            <th className="px-2 align-middle">{t.customer}</th>
            <th className="px-2 align-middle">{t.total}</th>
            <th className="px-2 align-middle">{t.status}</th>
            <th className="px-2 align-middle">{t.tracking}</th>
            <th className="px-4 align-middle">{t.created}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order: any) => (
            <tr
              key={order.id}
              className={`border-t border-gray-100 text-[11px] text-gray-700 h-9 ${
                onRowClick
                  ? "hover:bg-gray-50 cursor-pointer transition-colors"
                  : ""
              }`}
              onClick={() => onRowClick && onRowClick(order)}
            >
              <td
                className="pl-4 pr-2 align-middle"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  className="h-3 w-3 rounded border-gray-300"
                />
              </td>
              <td className="pr-2 align-middle text-gray-500">
                {order.id.substring(0, 8)}...
              </td>
              <td className="px-2 align-middle text-gray-600 font-medium">
                {order.external_id || t.na}
              </td>
              <td className="px-2 align-middle text-gray-700">
                <div>
                  <p className="font-medium">
                    {order.customer_name || t.unknown}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {order.customer_email || ""}
                  </p>
                </div>
              </td>
              <td className="px-2 align-middle text-gray-700 font-medium">
                {/* {formatCurrency(order.total_amount || 0)} */}
                {order.formatted_total}
              </td>
              <td className="px-2 align-middle">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${getStatusColorClass(
                    order.status
                  )}`}
                >
                  {normalizeStatusForDisplay(order.status)}
                </span>
              </td>
              <td className="px-2 align-middle">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    order.tracking_status
                      ? getTrackingStatusColorClass(order.tracking_status)
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {order.tracking_status
                    ? normalizeTrackingStatusForDisplay(order.tracking_status)
                    : t.noTracking}
                </span>
              </td>
              <td className="px-4 align-middle text-gray-700">
                {formatTableDate(order.created_at)}
              </td>
            </tr>
          ))}

          {orders.length === 0 && (
            <tr>
              <td
                colSpan={8}
                className="text-center text-gray-400 text-xs py-8"
              >
                <div className="flex flex-col items-center justify-center">
                  <svg
                    className="w-12 h-12 text-gray-300 mb-3"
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
                  <p className="text-gray-500">{t.noOrders}</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
