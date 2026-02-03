"use client";

import type { OrderData } from "@/types/tracking.types";
import type { ShopifyStore } from "@/types/shopify.types";
import { formatCurrency } from "@/utils/currencyConverter";
import { useState, useMemo } from "react";

interface TrackingOrderDetailsProps {
  orderData: OrderData & {
    formattedTotal?: string;
    originalCurrency?: string;
    storeId?: number;
  };
  userLanguage: "PORTUGUESE" | "ENGLISH";
  originalCurrency: string;
  targetCurrency: string;
  storesMap: Map<number, ShopifyStore>;
  formattedValues: Record<string, string>;
}

// Função auxiliar para formatar datas
const formatDate = (dateString: string | null, locale: string): string => {
  if (!dateString) return "-";

  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return dateString;
  }
};

// Função para traduzir status
const translateStatus = (
  status: string,
  userLanguage: "PORTUGUESE" | "ENGLISH"
): string => {
  const translations = {
    PENDING: {
      PORTUGUESE: "Pendente",
      ENGLISH: "Pending",
    },
    SHIPPED: {
      PORTUGUESE: "Enviado",
      ENGLISH: "Shipped",
    },
    DELIVERED: {
      PORTUGUESE: "Entregue",
      ENGLISH: "Delivered",
    },
    CREATED: {
      PORTUGUESE: "Criado",
      ENGLISH: "Created",
    },
    IN_TRANSIT: {
      PORTUGUESE: "Em Trânsito",
      ENGLISH: "In Transit",
    },
    OUT_FOR_DELIVERY: {
      PORTUGUESE: "Saiu para Entrega",
      ENGLISH: "Out for Delivery",
    },
    FAILED_ATTEMPT: {
      PORTUGUESE: "Tentativa de Entrega Falhou",
      ENGLISH: "Failed Delivery Attempt",
    },
    EXCEPTION: {
      PORTUGUESE: "Exceção",
      ENGLISH: "Exception",
    },
    RETURNED: {
      PORTUGUESE: "Devolvido",
      ENGLISH: "Returned",
    },
  };

  const statusKey = status.toUpperCase().replace(/ /g, "_");
  const langDict = translations[statusKey as keyof typeof translations];

  if (langDict) {
    return langDict[userLanguage];
  }

  // Fallback para status não traduzidos
  return status;
};

type Currency = "BRL" | "USD";

export function TrackingOrderDetails({
  orderData,
  userLanguage,
  originalCurrency,
  targetCurrency,
  storesMap,
  formattedValues,
}: TrackingOrderDetailsProps) {
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

  // Estado para controlar a exibição de todos os itens
  const [showAllItems, setShowAllItems] = useState(false);

  // Determinar moeda baseada na store
  const storeCurrency = useMemo(() => {
    if (orderData.storeId && storesMap.has(orderData.storeId)) {
      const store = storesMap.get(orderData.storeId);
      return store?.currencyCode || "USD";
    }
    return originalCurrency;
  }, [orderData.storeId, storesMap, originalCurrency]);

  // Formatar o total do pedido usando valores formatados
  const formattedOrderTotal = useMemo(() => {
    // Usar formattedTotal se já existir
    if (orderData.formattedTotal) {
      return orderData.formattedTotal;
    }

    // Usar valor formatado do estado
    if (formattedValues.total) {
      return formattedValues.total;
    }

    // Fallback: formatar sem conversão
    return formatCurrency(orderData.totalAmount, storeCurrency as Currency);
  }, [
    orderData.formattedTotal,
    orderData.totalAmount,
    storeCurrency,
    formattedValues.total,
  ]);

  // Formatar subtotal usando valores formatados
  const formattedSubtotal = useMemo(() => {
    if (formattedValues.subtotal) {
      return formattedValues.subtotal;
    }

    // Calcular subtotal dos itens
    const itemsTotal = orderData.items.reduce(
      (sum, item) => sum + item.total,
      0
    );
    return formatCurrency(itemsTotal, storeCurrency as Currency);
  }, [orderData.items, storeCurrency, formattedValues.subtotal]);

  // Formatar valor de envio usando valores formatados
  const formattedShipping = useMemo(() => {
    if (formattedValues.shipping) {
      return formattedValues.shipping;
    }

    if (orderData.shippingPrice) {
      const shippingValue = parseFloat(
        orderData.shippingPrice.replace(/[^\d.-]/g, "")
      );
      if (!isNaN(shippingValue)) {
        return formatCurrency(shippingValue, storeCurrency as Currency);
      }
    }
    return "-";
  }, [orderData.shippingPrice, storeCurrency, formattedValues.shipping]);

  // Formatar valor de impostos usando valores formatados
  const formattedTax = useMemo(() => {
    if (formattedValues.tax) {
      return formattedValues.tax;
    }

    if (orderData.totalTax) {
      const taxValue = parseFloat(orderData.totalTax.replace(/[^\d.-]/g, ""));
      if (!isNaN(taxValue)) {
        return formatCurrency(taxValue, storeCurrency as Currency);
      }
    }
    return "-";
  }, [orderData.totalTax, storeCurrency, formattedValues.tax]);

  // Calcular totais dos itens
  const itemsTotal = useMemo(() => {
    return orderData.items.reduce((sum, item) => sum + item.total, 0);
  }, [orderData.items]);

  // Verificar se há tracking
  const hasTracking = !!orderData.tracking;

  // Traduções
  const translations = {
    PORTUGUESE: {
      orderDetails: "Detalhes do Pedido",
      orderId: "ID do Pedido",
      shopifyId: "ID Shopify",
      status: "Status",
      date: "Data",
      shippedAt: "Enviado em",
      estimatedDelivery: "Entrega Estimada",
      customer: "Cliente",
      email: "E-mail",
      total: "Total",
      items: "Itens",
      quantity: "Qtd",
      unitPrice: "Preço Unitário",
      subtotal: "Subtotal",
      showAll: "Mostrar todos",
      showLess: "Mostrar menos",
      tracking: "Rastreamento",
      trackingCode: "Código de Rastreio",
      carrier: "Transportadora",
      trackingStatus: "Status do Rastreio",
      estimatedDeliveryDate: "Data Estimada de Entrega",
      lastUpdate: "Última Atualização",
      trackingCreated: "Rastreamento Criado",
      noTracking: "Este pedido ainda não possui rastreamento",
      generateTracking: "Gerar Rastreamento",
      shippingInfo: "Informações de Envio",
      orderInfo: "Informações do Pedido",
      currencyInfo: "Moeda Original",
      originalValue: "Valor Original",
      convertedValue: "Valor Convertido",
      shippingCost: "Custo de Envio",
      taxes: "Impostos",
    },
    ENGLISH: {
      orderDetails: "Order Details",
      orderId: "Order ID",
      shopifyId: "Shopify ID",
      status: "Status",
      date: "Date",
      shippedAt: "Shipped At",
      estimatedDelivery: "Estimated Delivery",
      customer: "Customer",
      email: "Email",
      total: "Total",
      items: "Items",
      quantity: "Qty",
      unitPrice: "Unit Price",
      subtotal: "Subtotal",
      showAll: "Show all",
      showLess: "Show less",
      tracking: "Tracking",
      trackingCode: "Tracking Code",
      carrier: "Carrier",
      trackingStatus: "Tracking Status",
      estimatedDeliveryDate: "Estimated Delivery Date",
      lastUpdate: "Last Update",
      trackingCreated: "Tracking Created",
      noTracking: "This order does not have tracking yet",
      generateTracking: "Generate Tracking",
      shippingInfo: "Shipping Information",
      orderInfo: "Order Information",
      currencyInfo: "Original Currency",
      originalValue: "Original Value",
      convertedValue: "Converted Value",
      shippingCost: "Shipping Cost",
      taxes: "Taxes",
    },
  };

  const t = translations[userLanguage];

  // Itens a serem exibidos (limitar a 3 se não estiver mostrando todos)
  const displayedItems = showAllItems
    ? orderData.items
    : orderData.items.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Informações do Pedido */}
      <div className="bg-gray-50 rounded-2xl p-8 border-2 border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">
          {t.orderDetails}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Coluna 1: Informações básicas */}
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.orderInfo}
              </p>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500">{t.orderId}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {orderData.orderId}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">{t.shopifyId}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {orderData.shopifyId}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">{t.status}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {translateStatus(orderData.status, userLanguage)}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.customer}
              </p>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500">{t.customer}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {orderData.customer}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">{t.email}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {orderData.email}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Coluna 2: Datas */}
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.date}
              </p>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500">{t.date}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(orderData.date, locale)}
                  </p>
                </div>

                {orderData.shippedAt && (
                  <div>
                    <p className="text-xs text-gray-500">{t.shippedAt}</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(orderData.shippedAt, locale)}
                    </p>
                  </div>
                )}

                {orderData.estimatedDelivery && (
                  <div>
                    <p className="text-xs text-gray-500">
                      {t.estimatedDelivery}
                    </p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(orderData.estimatedDelivery, locale)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Informações de moeda */}
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.currencyInfo}
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-600">
                    {t.originalValue}:
                  </span>
                  <span className="text-sm font-medium">
                    {formatCurrency(
                      orderData.totalAmount,
                      storeCurrency as Currency
                    )}
                  </span>
                </div>

                {storeCurrency !== targetCurrency && (
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <span className="text-xs text-gray-600">
                      {t.convertedValue}:
                    </span>
                    <span className="text-sm font-semibold text-primary-900">
                      {formattedOrderTotal}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Coluna 3: Total */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-medium text-gray-900">{t.total}</p>
                <div className="text-right">
                  <p className="text-2xl font-bold text-gray-900">
                    {formattedOrderTotal}
                  </p>
                  {storeCurrency !== targetCurrency && (
                    <p className="text-xs text-gray-500 mt-1">
                      {storeCurrency} → {targetCurrency}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{t.items}:</span>
                  <span className="font-medium">{orderData.items.length}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{t.subtotal}:</span>
                  <span className="font-medium">{formattedSubtotal}</span>
                </div>

                {orderData.shippingPrice && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{t.shippingCost}:</span>
                    <span className="font-medium">{formattedShipping}</span>
                  </div>
                )}

                {orderData.totalTax && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{t.taxes}:</span>
                    <span className="font-medium">{formattedTax}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Itens do Pedido */}
      <div className="bg-gray-50 rounded-2xl p-8 border-2 border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">{t.items}</h3>
          {orderData.items.length > 3 && (
            <button
              onClick={() => setShowAllItems(!showAllItems)}
              className="text-sm font-medium text-primary-900 hover:text-primary-800"
            >
              {showAllItems ? t.showLess : t.showAll} ({orderData.items.length})
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t.items}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t.quantity}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t.unitPrice}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t.subtotal}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {displayedItems.map((item: any, index: any) => (
                <tr key={index}>
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    {item.name}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {formatCurrency(item.unitPrice, storeCurrency as Currency)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    {formatCurrency(item.total, storeCurrency as Currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {orderData.items.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">Nenhum item encontrado</p>
          </div>
        )}
      </div>

      {/* Informações de Rastreamento */}
      {hasTracking && orderData.tracking && (
        <div className="bg-gray-50 rounded-2xl p-8 border-2 border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">
            {t.tracking}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.trackingCode}
              </p>
              <p className="text-sm font-medium text-gray-900">
                {orderData.tracking.code}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.carrier}
              </p>
              <p className="text-sm font-medium text-gray-900">
                {orderData.tracking.carrier}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.trackingStatus}
              </p>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                {translateStatus(orderData.tracking.status, userLanguage)}
              </span>
            </div>

            {orderData.tracking.estimatedDeliveryDate && (
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                  {t.estimatedDeliveryDate}
                </p>
                <p className="text-sm font-medium text-gray-900">
                  {formatDate(orderData.tracking.estimatedDeliveryDate, locale)}
                </p>
              </div>
            )}

            {orderData.tracking.lastEventAt && (
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                  {t.lastUpdate}
                </p>
                <p className="text-sm font-medium text-gray-900">
                  {formatDate(orderData.tracking.lastEventAt, locale)}
                </p>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {t.trackingCreated}
              </p>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(orderData.tracking.createdAt, locale)}
              </p>
            </div>
          </div>
        </div>
      )}

      {!hasTracking && (
        <div className="bg-yellow-50 rounded-2xl p-8 border-2 border-yellow-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-yellow-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                {t.noTracking}
              </h3>
              <p className="mt-2 text-sm text-yellow-700">
                Este pedido ainda não possui código de rastreamento associado.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
