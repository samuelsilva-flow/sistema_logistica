"use client";

import { Fragment, useCallback, useState, useEffect, useRef } from "react";
import { Dialog, Transition } from "@headlessui/react";
import {
  getStatusColorClass,
  getTrackingStatusColorClass,
  normalizeStatusForDisplay,
  normalizeTrackingStatusForDisplay,
  type TrackingSearchResponse,
  type TrackingStatus,
  type OrderStatus,
} from "@/types/orders.types";
import {
  convertCurrency,
  CurrencyCode,
  formatCurrency,
} from "@/utils/currencyConverter";

interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string | null;
  orderDetails: TrackingSearchResponse | null;
  loading: boolean;
  error: string | null;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
  exchangeRate?: number;
  storesMap?: Map<number, any>;
  shopifyStoreId?: number;
}

// Tipo para valores convertidos
interface ConvertedValues {
  totalAmount?: string;
  itemsSubtotal?: string;
  shipping?: string;
  tax?: string;
  items?: {
    id: string;
    convertedUnitPrice?: string;
    convertedTotal?: string;
  }[];
}

export function OrderDetailsModal({
  isOpen,
  onClose,
  orderId,
  orderDetails,
  loading,
  error,
  userLanguage = "ENGLISH",
  exchangeRate = 5.5,
  storesMap = new Map(),
  shopifyStoreId,
}: OrderDetailsModalProps) {
  // Determinar qual moeda mostrar baseado no idioma do usuário
  const targetCurrency = userLanguage === "PORTUGUESE" ? "BRL" : "USD";
  const shouldConvertToBRL = userLanguage === "PORTUGUESE";

  // Estado para valores convertidos
  const [convertedValues, setConvertedValues] = useState<ConvertedValues>({});
  const prevOrderIdRef = useRef<string | null>(null);

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Detalhes do Pedido - ",
      loading: "Carregando detalhes do pedido...",
      close: "Fechar",
      trackingInformation: "Informações de Rastreamento",
      trackingCode: "Código de Rastreio",
      carrier: "Transportadora",
      status: "Status",
      estimatedDelivery: "Entrega Estimada",
      lastUpdate: "Última atualização:",
      createdAt: "Criado em:",
      shopifyId: "Shopify ID",
      orderId: "ID do Pedido",
      created: "Criado em",
      customer: "Cliente",
      email: "E-mail",
      phone: "Telefone",
      orderStatus: "Status do Pedido",
      shippedAt: "Enviado em",
      tracking: "Rastreamento",
      noTracking: "Sem Rastreamento",
      orderSummary: "Resumo do Pedido",
      itemsSubtotal: "Subtotal dos Itens",
      shipping: "Frete",
      taxes: "Impostos",
      total: "Total",
      orderItems: "Itens do Pedido",
      items: "itens",
      units: "unidades",
      product: "Produto",
      qty: "Qtd",
      unitPrice: "Preço Unitário",
      totalAmount: "Total",
      sku: "SKU:",
      totalItems: "Total de itens:",
      orderHistory: "Histórico do Pedido",
      trackingHistory: "Histórico de Rastreamento",
      location: "Localização:",
      viewTracking: "Ver Rastreamento",
      print: "Imprimir",
      errorTitle: "Erro ao carregar detalhes",
    },
    ENGLISH: {
      title: "Order Details - ",
      loading: "Loading order details...",
      close: "Close",
      trackingInformation: "Tracking Information",
      trackingCode: "Tracking Code",
      carrier: "Carrier",
      status: "Status",
      estimatedDelivery: "Estimated Delivery",
      lastUpdate: "Last update:",
      createdAt: "Created at:",
      shopifyId: "Shopify ID",
      orderId: "Order ID",
      created: "Created at",
      customer: "Customer",
      email: "Email",
      phone: "Phone",
      orderStatus: "Order Status",
      shippedAt: "Shipped at",
      tracking: "Tracking",
      noTracking: "No Tracking",
      orderSummary: "Order Summary",
      itemsSubtotal: "Items Subtotal",
      shipping: "Shipping",
      taxes: "Taxes",
      total: "Total",
      orderItems: "Order Items",
      items: "items",
      units: "units",
      product: "Product",
      qty: "Qty",
      unitPrice: "Unit Price",
      totalAmount: "Total",
      sku: "SKU:",
      totalItems: "Total items:",
      orderHistory: "Order History",
      trackingHistory: "Tracking History",
      location: "Location:",
      viewTracking: "View Tracking",
      print: "Print",
      errorTitle: "Error loading details",
    },
  };

  const t = translations[userLanguage];
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

  // Determinar a moeda original da order
  const getOriginalCurrency = useCallback((): CurrencyCode => {
    if (shopifyStoreId && storesMap.has(shopifyStoreId)) {
      const store = storesMap.get(shopifyStoreId);
      return store?.currencyCode || "USD";
    }
    return "USD"; // Default
  }, [shopifyStoreId, storesMap]);

  // Função para converter valores
  const convertAndFormatValue = useCallback(
    async (amount: number, originalCurrency?: string): Promise<string> => {
      const currOriginalCurrency = originalCurrency || getOriginalCurrency();

      // Se não precisa converter
      if (currOriginalCurrency === targetCurrency) {
        return formatCurrency(amount, currOriginalCurrency);
      }

      // Converter entre moedas
      let convertedAmount = amount;

      if (currOriginalCurrency === "BRL" && targetCurrency === "USD") {
        // BRL → USD
        convertedAmount = await convertCurrency(amount, "BRL", "USD");
      } else if (currOriginalCurrency === "USD" && targetCurrency === "BRL") {
        // USD → BRL
        convertedAmount = await convertCurrency(amount, "USD", "BRL");
      } else {
        // Para outras moedas, tratar como USD
        if (targetCurrency === "BRL") {
          // Outra moeda → BRL (via USD)
          convertedAmount = await convertCurrency(amount, "USD", "BRL");
        }
        // Para USD, manter como está
      }

      return formatCurrency(convertedAmount, targetCurrency);
    },
    [getOriginalCurrency, targetCurrency]
  );

  // Efeito para converter valores quando orderDetails mudar
  useEffect(() => {
    const convertAllValues = async () => {
      if (!orderDetails || !orderId) {
        setConvertedValues({});
        return;
      }

      // Evitar processamento duplicado para o mesmo pedido
      if (prevOrderIdRef.current === orderId) {
        return;
      }

      prevOrderIdRef.current = orderId;

      const originalCurrency: CurrencyCode = getOriginalCurrency();

      try {
        // Converter valores principais
        const [totalAmount, itemsSubtotal, shipping, tax] = await Promise.all([
          convertAndFormatValue(orderDetails.totalAmount, originalCurrency),
          convertAndFormatValue(orderDetails.itemsSubtotal, originalCurrency),
          convertAndFormatValue(orderDetails.shipping, originalCurrency),
          convertAndFormatValue(orderDetails.tax, originalCurrency),
        ]);

        // Converter itens
        const itemsPromises = orderDetails.items.map(async (item: any) => {
          const [convertedUnitPrice, convertedTotal] = await Promise.all([
            convertAndFormatValue(item.unitPrice, originalCurrency),
            convertAndFormatValue(item.total, originalCurrency),
          ]);

          return {
            id: item.id,
            convertedUnitPrice,
            convertedTotal,
          };
        });

        const itemsConverted = await Promise.all(itemsPromises);

        setConvertedValues({
          totalAmount,
          itemsSubtotal,
          shipping,
          tax,
          items: itemsConverted,
        });
      } catch (error) {
        console.error("Error converting values:", error);
        // Fallback para valores não convertidos
        setConvertedValues({
          totalAmount: formatCurrency(
            orderDetails.totalAmount,
            originalCurrency
          ),
          itemsSubtotal: formatCurrency(
            orderDetails.itemsSubtotal,
            originalCurrency
          ),
          shipping: formatCurrency(orderDetails.shipping, originalCurrency),
          tax: formatCurrency(orderDetails.tax, originalCurrency),
          items: orderDetails.items.map((item: any) => ({
            id: item.id,
            convertedUnitPrice: formatCurrency(
              item.unitPrice,
              originalCurrency
            ),
            convertedTotal: formatCurrency(item.total, originalCurrency),
          })),
        });
      }
    };

    convertAllValues();
  }, [orderDetails, orderId, getOriginalCurrency, convertAndFormatValue]);

  // Limpar o ref quando o modal fechar
  useEffect(() => {
    if (!isOpen) {
      prevOrderIdRef.current = null;
      setConvertedValues({});
    }
  }, [isOpen]);

  const formatDate = (value: string | null) => {
    if (!value) return "N/A";
    try {
      return new Date(value).toLocaleDateString(locale);
    } catch {
      return value;
    }
  };

  const formatDateTime = (value: string | null) => {
    if (!value) return "N/A";
    try {
      const options: Intl.DateTimeFormatOptions = {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      };

      if (userLanguage === "PORTUGUESE") {
        options.timeZone = "America/Sao_Paulo";
      }

      return new Date(value).toLocaleDateString(locale, options);
    } catch {
      return value;
    }
  };

  // Dados para exibição
  const displayData = orderDetails || {
    orderId: orderId || "",
    shopifyId: orderId?.substring(0, 10).toUpperCase() || t.loading,
    status: "PENDING" as OrderStatus,
    date: new Date().toISOString(),
    shippedAt: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    customer: t.loading,
    email: "N/A",
    phone: null,
    document: null,
    customerDetails: {
      id: "",
      name: t.loading,
      email: "N/A",
      phone: null,
      document: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    totalAmount: 0,
    itemsSubtotal: 0,
    shipping: 0,
    tax: 0,
    items: [],
    itemsCount: 0,
    totalQuantity: 0,
    tracking: null,
    events: [],
    metadata: {
      has_tracking: false,
      has_events: false,
      has_items: false,
      seller_id: "",
      customer_id: "",
      order_created: new Date().toISOString(),
      order_updated: new Date().toISOString(),
    },
  };

  // Função auxiliar para obter valor convertido de um item
  const getItemConvertedValue = (
    itemId: string,
    type: "unitPrice" | "total"
  ) => {
    const item = convertedValues.items?.find((i) => i.id === itemId);
    if (!item) {
      // Fallback: formatar valor original
      const originalItem = displayData.items.find((i) => i.id === itemId);
      if (!originalItem) return formatCurrency(0, targetCurrency);

      const originalCurrency = getOriginalCurrency();
      return formatCurrency(
        type === "unitPrice" ? originalItem.unitPrice : originalItem.total,
        originalCurrency === targetCurrency ? originalCurrency : targetCurrency
      );
    }
    return type === "unitPrice" ? item.convertedUnitPrice : item.convertedTotal;
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-6xl transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <Dialog.Title
                    as="h3"
                    className="text-lg font-semibold text-gray-900"
                  >
                    {t.title}
                    {displayData.shopifyId}
                    <span className="ml-2 text-sm text-gray-500">
                      ({shouldConvertToBRL ? "Valores em BRL" : "Values in USD"}
                      )
                    </span>
                  </Dialog.Title>
                  <button
                    type="button"
                    className="rounded-md text-gray-400 hover:text-gray-500 focus:outline-none"
                    onClick={onClose}
                  >
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                {loading ? (
                  <div className="py-12 text-center">
                    <div className="inline-block animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-3"></div>
                    <p className="text-sm text-gray-600">{t.loading}</p>
                  </div>
                ) : error ? (
                  <div className="py-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                      <svg
                        className="h-6 w-6 text-red-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.698-.833-2.464 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                        />
                      </svg>
                    </div>
                    <p className="mt-2 text-sm text-red-600">{error}</p>
                    <button
                      onClick={onClose}
                      className="mt-4 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      {t.close}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Tracking info */}
                    {displayData.tracking && (
                      <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <h4 className="text-sm font-semibold text-green-900 mb-2">
                          {t.trackingInformation}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-green-700">{t.trackingCode}</p>
                            <p className="font-medium text-green-900">
                              {displayData.tracking.code}
                            </p>
                          </div>
                          <div>
                            <p className="text-green-700">{t.carrier}</p>
                            <p className="font-medium text-green-900">
                              {displayData.tracking.carrier}
                            </p>
                          </div>
                          <div>
                            <p className="text-green-700">{t.status}</p>
                            <p className="font-medium text-green-900">
                              {normalizeTrackingStatusForDisplay(
                                displayData.tracking.status
                              )}
                            </p>
                          </div>
                          {displayData.tracking.estimatedDeliveryDate && (
                            <div>
                              <p className="text-green-700">
                                {t.estimatedDelivery}
                              </p>
                              <p className="font-medium text-green-900">
                                {formatDate(
                                  displayData.tracking.estimatedDeliveryDate
                                )}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-green-700">
                          {displayData.tracking.lastEventAt && (
                            <p>
                              {t.lastUpdate}{" "}
                              {formatDateTime(displayData.tracking.lastEventAt)}
                            </p>
                          )}
                          <p>
                            {t.createdAt}{" "}
                            {formatDateTime(displayData.tracking.createdAt)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Top info grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-700">
                      <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-gray-500">{t.shopifyId}</p>
                          <p className="font-semibold">
                            {displayData.shopifyId}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">{t.orderId}</p>
                          <p className="font-mono text-xs text-gray-600">
                            {displayData.orderId}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">{t.created}</p>
                          <p>{formatDateTime(displayData.date)}</p>
                        </div>
                      </div>

                      <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-gray-500">{t.customer}</p>
                          <p className="font-semibold">
                            {displayData.customer}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">{t.email}</p>
                          <p className="text-sm break-all">
                            {displayData.email}
                          </p>
                        </div>
                        {displayData.phone && (
                          <div>
                            <p className="text-gray-500">{t.phone}</p>
                            <p className="text-sm">{displayData.phone}</p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-gray-500">{t.orderStatus}</p>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColorClass(
                              displayData.status
                            )}`}
                          >
                            {normalizeStatusForDisplay(displayData.status)}
                          </span>
                        </div>
                        {displayData.shippedAt && (
                          <div>
                            <p className="text-gray-500">{t.shippedAt}</p>
                            <p>{formatDateTime(displayData.shippedAt)}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-gray-500">{t.tracking}</p>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              displayData.tracking
                                ? getTrackingStatusColorClass(
                                    displayData.tracking.status
                                  )
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {displayData.tracking
                              ? normalizeTrackingStatusForDisplay(
                                  displayData.tracking.status
                                )
                              : t.noTracking}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Order summary */}
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3">
                        <h4 className="text-sm font-medium text-gray-900">
                          {t.orderSummary}
                        </h4>
                      </div>
                      <div className="p-4">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">
                              {t.itemsSubtotal}
                            </span>
                            <span className="text-sm font-medium">
                              {convertedValues.itemsSubtotal ||
                                formatCurrency(
                                  displayData.itemsSubtotal,
                                  targetCurrency
                                )}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">
                              {t.shipping}
                            </span>
                            <span className="text-sm font-medium">
                              {convertedValues.shipping ||
                                formatCurrency(
                                  displayData.shipping,
                                  targetCurrency
                                )}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">
                              {t.taxes}
                            </span>
                            <span className="text-sm font-medium">
                              {convertedValues.tax ||
                                formatCurrency(displayData.tax, targetCurrency)}
                            </span>
                          </div>
                          <div className="border-t pt-3">
                            <div className="flex justify-between">
                              <span className="text-sm font-medium text-gray-900">
                                {t.total}
                              </span>
                              <span className="text-sm font-bold text-gray-900">
                                {convertedValues.totalAmount ||
                                  formatCurrency(
                                    displayData.totalAmount,
                                    targetCurrency
                                  )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Items table */}
                    {displayData.itemsCount > 0 && (
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <div className="bg-gray-50 px-4 py-3">
                          <div className="flex justify-between items-center">
                            <h4 className="text-sm font-medium text-gray-900">
                              {t.orderItems}
                            </h4>
                            <span className="text-xs text-gray-500">
                              {displayData.itemsCount} {t.items} •{" "}
                              {displayData.totalQuantity} {t.units}
                            </span>
                          </div>
                        </div>
                        <div className="p-4">
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-gray-500 border-b">
                                  <th className="pb-2 font-medium">
                                    {t.product}
                                  </th>
                                  <th className="pb-2 font-medium text-center">
                                    {t.qty}
                                  </th>
                                  <th className="pb-2 font-medium text-right">
                                    {t.unitPrice}
                                  </th>
                                  <th className="pb-2 font-medium text-right">
                                    {t.totalAmount}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {displayData.items.map((item: any) => (
                                  <tr
                                    key={item.id}
                                    className="border-b border-gray-100 hover:bg-gray-50"
                                  >
                                    <td className="py-3">
                                      <div>
                                        <p className="font-medium">
                                          {item.name}
                                        </p>
                                        {item.product.sku && (
                                          <p className="text-xs text-gray-500">
                                            {t.sku} {item.product.sku}
                                          </p>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-3 text-center">
                                      {item.quantity}
                                    </td>
                                    <td className="py-3 text-right">
                                      {getItemConvertedValue(
                                        item.id,
                                        "unitPrice"
                                      )}
                                    </td>
                                    <td className="py-3 text-right font-medium">
                                      {getItemConvertedValue(item.id, "total")}
                                    </td>
                                  </tr>
                                ))}
                                <tr>
                                  <td colSpan={4} className="pt-4">
                                    <div className="flex justify-between border-t pt-3">
                                      <div>
                                        <p className="text-sm text-gray-600">
                                          {t.totalItems}{" "}
                                          {displayData.totalQuantity}
                                        </p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-lg font-bold text-gray-900">
                                          {convertedValues.itemsSubtotal ||
                                            formatCurrency(
                                              displayData.itemsSubtotal,
                                              targetCurrency
                                            )}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Events/History */}
                    {displayData.events.length > 0 && (
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <div className="bg-gray-50 px-4 py-3">
                          <h4 className="text-sm font-medium text-gray-900">
                            {t.orderHistory}
                          </h4>
                        </div>
                        <div className="p-4">
                          <div className="space-y-3">
                            {displayData.events.map((event: any) => (
                              <div key={event.id} className="flex items-start">
                                <div className="flex-shrink-0 w-2 h-2 mt-2 rounded-full bg-blue-500"></div>
                                <div className="ml-3 flex-1">
                                  <div className="flex items-center justify-between">
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColorClass(
                                        event.status
                                      )}`}
                                    >
                                      {normalizeStatusForDisplay(event.status)}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                      {formatDateTime(event.event_time)}
                                    </span>
                                  </div>
                                  {event.note && (
                                    <p className="text-xs text-gray-600 mt-1">
                                      {event.note}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tracking Events */}
                    {displayData.tracking?.events &&
                      displayData.tracking.events.length > 0 && (
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                          <div className="bg-gray-50 px-4 py-3">
                            <h4 className="text-sm font-medium text-gray-900">
                              {t.trackingHistory}
                            </h4>
                          </div>
                          <div className="p-4">
                            <div className="space-y-3">
                              {displayData.tracking.events.map((event: any) => (
                                <div
                                  key={event.id}
                                  className="flex items-start"
                                >
                                  <div
                                    className={`flex-shrink-0 w-2 h-2 mt-2 rounded-full ${
                                      event.status === "DELIVERED"
                                        ? "bg-green-500"
                                        : event.status === "EXCEPTION"
                                        ? "bg-red-500"
                                        : "bg-blue-500"
                                    }`}
                                  ></div>
                                  <div className="ml-3 flex-1">
                                    <div className="flex items-center justify-between">
                                      <span
                                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getTrackingStatusColorClass(
                                          event.status
                                        )}`}
                                      >
                                        {normalizeTrackingStatusForDisplay(
                                          event.status
                                        )}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {formatDateTime(event.event_time)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-gray-600 mt-1">
                                      {event.description}
                                    </p>
                                    {event.location && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        {t.location} {event.location}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                    {/* Actions */}
                    <div className="flex justify-end space-x-3 pt-4 border-t">
                      <button
                        type="button"
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                        onClick={onClose}
                      >
                        {t.close}
                      </button>
                      {displayData.tracking && (
                        <button
                          type="button"
                          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                          onClick={() => {
                            if (displayData.tracking?.code) {
                              window.open(
                                `/tracking/${displayData.tracking.code}`,
                                "_blank"
                              );
                            }
                          }}
                        >
                          {t.viewTracking}
                        </button>
                      )}
                      <button
                        type="button"
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                        onClick={() => window.print()}
                      >
                        {t.print}
                      </button>
                    </div>
                  </div>
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
