"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";
import { convertCurrency, formatCurrency } from "@/utils/currencyConverter";

interface TrackingEvent {
  id: string;
  status: string;
  description: string;
  eventTime: string;
  location: string;
  formattedTime: string | null;
}

interface OrderItem {
  id: string;
  name: string;
  description?: string | null;
  quantity: number;
  price: number;
  subtotal?: number;
  image?: string;
  sku?: string | null;
  variant?: string | null;
}

interface PublicTrackingData {
  success: boolean;
  tracking: {
    code: string;
    carrier: string;
    status: string;
    statusMessage: string;
    estimatedDeliveryDate: string | null;
    formattedDeliveryDate: string | null;
    lastEventAt: string | null;
    formattedLastEvent: string | null;
    createdAt: string;
    formattedCreatedAt: string | null;
  };
  order: {
    id: string;
    externalId: string | null;
    status: string;
    shippedAt: string | null;
    formattedShippedAt: string | null;
    totalAmount: number;
    createdAt: string;
    items: OrderItem[];
    originalCurrency?: string;
  };
  customer: {
    name: string;
    email: string | null;
    shippingAddress: {
      country: string | null;
      state: string | null;
      zip: string | null;
      city: string | null;
      fullAddress: any | null;
    };
  };
  seller: {
    name: string;
    deliveryDays: number;
    currency?: string;
  };
  deliveryEstimate: {
    date: string | null;
    formatted: string | null;
    days: number;
    sellerName: string;
  } | null;
  timeline: TrackingEvent[];
  hasEvents: boolean;
  meta: {
    timestamp: string;
    formattedTimestamp: string | null;
  };
  error: string | null;
}

interface PublicTrackingClientProps {
  code: string;
}

type Currency = "BRL" | "USD";

// Componente interno que usa useSearchParams
function PublicTrackingContent({ code }: PublicTrackingClientProps) {
  const [data, setData] = useState<PublicTrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  const [exchangeRate, setExchangeRate] = useState<number>(5.5);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>("BRL");
  const [originalCurrency, setOriginalCurrency] = useState<Currency>("USD");
  const [currencyLoading, setCurrencyLoading] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentLanguage, setCurrentLanguage, isInitialized } =
    useLanguageDetection({
      searchParams,
    });

  // Textos baseados no idioma atual
  const getText = () => {
    if (currentLanguage === "PORTUGUESE") {
      return {
        pageTitle: "Rastreie Sua Encomenda",
        trackingCodeLabel: "Código de rastreamento inserido:",
        loadingMessage: "Carregando informações de rastreamento...",
        errorTitle: "Não foi possível encontrar sua encomenda.",
        currentStatus: "Status Atual de Entrega",
        trackingCode: "Código de rastreamento",
        carrier: "Transportadora",
        estimatedDelivery: "Data estimada de entrega:",
        sellerEstimate: "Estimativa do Vendedor",
        fromSeller: "De",
        businessDays: "dias úteis",
        shipmentTimeline: "Linha do Tempo da Encomenda",
        cancelOrder: "Cancelar Sua Encomenda",
        cancelDescription:
          "Você pode cancelar esta encomenda antes que ela seja enviada. Esta ação não pode ser desfeita.",
        cancelButton: "Cancelar Encomenda",
        orderCancelled: "Encomenda Cancelada!",
        cancelledMessage: "Encomenda #{id} foi cancelada com sucesso.",
        refundMessage:
          "Você receberá uma confirmação de reembolso por e-mail em breve.",
        orderItems: "Itens da Encomenda ({count})",
        noItems: "Nenhuma informação de itens disponível",
        orderInfo: "Informações da Encomenda",
        orderId: "ID da Encomenda:",
        orderStatus: "Status da Encomenda:",
        totalAmount: "Valor Total:",
        orderCreated: "Encomenda Criada:",
        shippingDetails: "Detalhes de Envio",
        shippedAt: "Enviado Em:",
        trackingCreated: "Rastreamento Criado:",
        lastUpdate: "Última Atualização:",
        customerInfo: "Informações do Cliente",
        name: "Nome:",
        email: "Email:",
        shippingAddress: "Endereço de Entrega",
        needHelp: "Precisa de Ajuda?",
        helpMessage:
          "Se alguma informação acima não parecer correta, entre em contato com nossa equipe de suporte com seu código de rastreamento e detalhes da encomenda.",
        keepOrder: "Manter Encomenda",
        cancelOrderConfirm: "Cancelar Encomenda",
        cancelModalTitle: "Cancelar Encomenda?",
        cancelModalMessage:
          "Esta ação não pode ser desfeita. Sua encomenda #{id} será cancelada e você terá direito a um reembolso.",
        cannotCancelTitle: "Não é Possível Cancelar a Encomenda",
        cannotCancelPaid:
          "Esta encomenda já foi PAGA e não pode ser cancelada através do portal de rastreamento.",
        cannotCancelStatus: "Encomenda não pode ser cancelada. Status atual:",
        gotIt: "Entendi",
        currencyInfo: "Mostrando valores em {currency}",
        originalCurrency: "Moeda Original: {currency}",
        exchangeRateInfo: "Taxa: 1 USD = {rate} BRL",
        currencyLoading: "Atualizando moeda...",
      };
    } else {
      return {
        pageTitle: "Track Your Shipment",
        trackingCodeLabel: "Entered tracking code:",
        loadingMessage: "Loading tracking information...",
        errorTitle: "We could not find your shipment.",
        currentStatus: "Current Delivery Status",
        trackingCode: "Tracking code",
        carrier: "Carrier",
        estimatedDelivery: "Estimated delivery date:",
        sellerEstimate: "Seller Delivery Estimate",
        fromSeller: "From",
        businessDays: "business days",
        shipmentTimeline: "Shipment Timeline",
        cancelOrder: "Cancel Your Order",
        cancelDescription:
          "You can cancel this order before it ships. This action cannot be undone.",
        cancelButton: "Cancel Order",
        orderCancelled: "Order Cancelled!",
        cancelledMessage: "Order #{id} has been successfully cancelled.",
        refundMessage: "You will receive a refund confirmation via email soon.",
        orderItems: "Order Items ({count})",
        noItems: "No items information available",
        orderInfo: "Order Information",
        orderId: "Order ID:",
        orderStatus: "Order Status:",
        totalAmount: "Total Amount:",
        orderCreated: "Order Created:",
        shippingDetails: "Shipping Details",
        shippedAt: "Shipped At:",
        trackingCreated: "Tracking Created:",
        lastUpdate: "Last Update:",
        customerInfo: "Customer Information",
        name: "Name:",
        email: "Email:",
        shippingAddress: "Shipping Address",
        needHelp: "Need Help?",
        helpMessage:
          "If any of the information above does not look correct, please reach out to our support team with your tracking code and order details.",
        keepOrder: "Keep Order",
        cancelOrderConfirm: "Cancel Order",
        cancelModalTitle: "Cancel Order?",
        cancelModalMessage:
          "This action cannot be undone. Your order #{id} will be cancelled and you will be eligible for a refund.",
        cannotCancelTitle: "Cannot Cancel Order",
        cannotCancelPaid:
          "This order has already been PAID and cannot be cancelled through the tracking portal.",
        cannotCancelStatus: "Order cannot be cancelled. Current status:",
        gotIt: "Got it",
        currencyInfo: "Showing values in {currency}",
        originalCurrency: "Original Currency: {currency}",
        exchangeRateInfo: "Rate: 1 USD = {rate} BRL",
        currencyLoading: "Updating currency...",
      };
    }
  };

  const texts = getText();

  useEffect(() => {
    const newCurrency = currentLanguage === "PORTUGUESE" ? "BRL" : "USD";
    setSelectedCurrency(newCurrency);
  }, [currentLanguage]);

  const formatCurrencyValue = async (value: number) => {
    if (selectedCurrency === originalCurrency) {
      return formatCurrency(value, selectedCurrency);
    }

    try {
      const convertedAmount = await convertCurrency(
        value,
        originalCurrency,
        selectedCurrency,
      );

      return formatCurrency(convertedAmount, selectedCurrency);
    } catch (error) {
      console.error("Error converting currency:", error);
      return formatCurrency(value, originalCurrency);
    }
  };

  const [formattedValues, setFormattedValues] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    const updateFormattedValues = async () => {
      if (!data) return;

      setCurrencyLoading(true);
      const newFormattedValues: Record<string, string> = {};

      try {
        newFormattedValues.totalAmount = await formatCurrencyValue(
          data.order.totalAmount,
        );
      } catch (error) {
        newFormattedValues.totalAmount = formatCurrency(
          data.order.totalAmount,
          originalCurrency,
        );
      }

      if (data.order.items) {
        for (const item of data.order.items) {
          const key = `item-${item.id}-price`;
          try {
            newFormattedValues[key] = await formatCurrencyValue(item.price);
          } catch (error) {
            newFormattedValues[key] = formatCurrency(
              item.price,
              originalCurrency,
            );
          }

          const subtotalKey = `item-${item.id}-subtotal`;
          if (item.subtotal !== undefined) {
            try {
              newFormattedValues[subtotalKey] = await formatCurrencyValue(
                item.subtotal,
              );
            } catch (error) {
              newFormattedValues[subtotalKey] = formatCurrency(
                item.subtotal,
                originalCurrency,
              );
            }
          }
        }
      }

      setFormattedValues(newFormattedValues);
      setCurrencyLoading(false);
    };

    updateFormattedValues();
  }, [selectedCurrency, originalCurrency, data]);

  const formatLocalDateTime = (value: string | null) => {
    if (!value) return "-";
    const d = new Date(value);

    if (currentLanguage === "PORTUGUESE") {
      const day = d.getDate().toString().padStart(2, "0");
      const month = d.toLocaleString("pt-BR", { month: "short" });
      const year = d.getFullYear();
      const hours = d.getHours().toString().padStart(2, "0");
      const minutes = d.getMinutes().toString().padStart(2, "0");

      const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

      return `${day} ${capitalizedMonth} ${year}, ${hours}:${minutes}`;
    } else {
      return d.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  };

  const formatLocalDateOnly = (value: string | null) => {
    if (!value) return "-";
    const d = new Date(value);

    if (currentLanguage === "PORTUGUESE") {
      const day = d.getDate().toString().padStart(2, "0");
      const month = d.toLocaleString("pt-BR", { month: "long" });
      const year = d.getFullYear();

      const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

      return `${day} de ${capitalizedMonth}, ${year}`;
    } else {
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "2-digit",
      });
    }
  };

  const handleLanguageChange = (newLanguage: Language) => {
    console.log("PublicTrackingClient: Idioma alterado para:", newLanguage);
    setCurrentLanguage(newLanguage);
  };

  const handleCurrencyChange = (newCurrency: Currency) => {
    setCurrencyLoading(true);
    setSelectedCurrency(newCurrency);

    setTimeout(() => {
      setCurrencyLoading(false);
    }, 300);
  };

  useEffect(() => {
    const fetchTracking = async () => {
      try {
        const res = await fetch(
          `/api/public/tracking?code=${encodeURIComponent(code)}`,
        );
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(
            errData.error || currentLanguage === "PORTUGUESE"
              ? "Falha ao carregar informações de rastreamento"
              : "Failed to load tracking information",
          );
        }
        const json = await res.json();

        let detectedCurrency: Currency = "USD";
        if (json.seller?.currency) {
          detectedCurrency = json.seller.currency as Currency;
        } else if (json.order?.originalCurrency) {
          detectedCurrency = json.order.originalCurrency as Currency;
        }

        setOriginalCurrency(detectedCurrency);

        if (typeof json.order?.totalAmount === "string") {
          json.order.totalAmount = parseFloat(json.order.totalAmount);
        }

        if (json.order?.items) {
          json.order.items = json.order.items.map((item: any) => ({
            ...item,
            price:
              typeof item.price === "string"
                ? parseFloat(item.price)
                : item.price,
            subtotal:
              typeof item.subtotal === "string"
                ? parseFloat(item.subtotal)
                : item.subtotal,
          }));
        }

        setData(json);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : currentLanguage === "PORTUGUESE"
              ? "Ocorreu um erro"
              : "An error occurred",
        );
      } finally {
        setLoading(false);
      }
    };

    if (isInitialized) {
      fetchTracking();
    }
  }, [code, isInitialized, currentLanguage]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "delivered":
        return "bg-green-100 text-green-800";
      case "out_for_delivery":
        return "bg-yellow-100 text-yellow-800";
      case "in_transit":
        return "bg-blue-100 text-blue-800";
      case "exception":
        return "bg-red-100 text-red-800";
      case "created":
      case "cancelled":
        return "bg-gray-100 text-gray-800";
      case "processing":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatStatus = (status: string) => {
    const statusMap: Record<string, Record<Language, string>> = {
      delivered: {
        PORTUGUESE: "Entregue",
        ENGLISH: "Delivered",
      },
      out_for_delivery: {
        PORTUGUESE: "Saiu para Entrega",
        ENGLISH: "Out for Delivery",
      },
      in_transit: {
        PORTUGUESE: "Em Trânsito",
        ENGLISH: "In Transit",
      },
      exception: {
        PORTUGUESE: "Exceção",
        ENGLISH: "Exception",
      },
      created: {
        PORTUGUESE: "Criado",
        ENGLISH: "Created",
      },
      cancelled: {
        PORTUGUESE: "Cancelado",
        ENGLISH: "Cancelled",
      },
      processing: {
        PORTUGUESE: "Processando",
        ENGLISH: "Processing",
      },
      pending: {
        PORTUGUESE: "Pendente",
        ENGLISH: "Pending",
      },
      paid: {
        PORTUGUESE: "Pago",
        ENGLISH: "Paid",
      },
    };

    const lowerStatus = status.toLowerCase();
    if (statusMap[lowerStatus]) {
      return statusMap[lowerStatus][currentLanguage];
    }

    return status
      .toLowerCase()
      .split("_")
      .map((word: any) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const canCancelOrder = (orderStatus: string, trackingStatus: string) => {
    const cancellableStatuses = ["PENDING", "PAID"];
    const nonCancellableTracking = [
      "DELIVERED",
      "OUT_FOR_DELIVERY",
      "CANCELLED",
    ];

    return (
      cancellableStatuses.includes(orderStatus) &&
      !nonCancellableTracking.includes(trackingStatus)
    );
  };

  const handleApiError = (errorMsg: string) => {
    setErrorModal(errorMsg);
  };

  const handleCancelOrder = async () => {
    if (!data?.order.id || !data.tracking.code) return;

    setCancelLoading(true);
    setErrorModal(null);
    try {
      const response = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId: data.order.id,
          trackingCode: data.tracking.code,
          externalId: data.order.externalId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || currentLanguage === "PORTUGUESE"
            ? "Falha ao cancelar encomenda"
            : "Failed to cancel order",
        );
      }

      const result = await response.json();

      const trackingRes = await fetch(
        `/api/public/tracking?code=${encodeURIComponent(code)}`,
      );
      const trackingData = await trackingRes.json();
      setData(trackingData);

      setCancelSuccess(true);
      setShowCancelModal(false);
    } catch (err: any) {
      handleApiError(err.message);
      setShowCancelModal(false);
    } finally {
      setCancelLoading(false);
    }
  };

  const CancelModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-yellow-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-yellow-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {texts.cancelModalTitle}
          </h3>
          <p className="text-gray-600">
            {texts.cancelModalMessage.replace("{id}", data?.order.id || "")}
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            onClick={() => setShowCancelModal(false)}
            disabled={cancelLoading}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-xl px-4 py-3 font-medium transition-colors disabled:opacity-50"
          >
            {texts.keepOrder}
          </button>
          <button
            onClick={handleCancelOrder}
            disabled={cancelLoading}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-3 font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {cancelLoading ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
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
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {currentLanguage === "PORTUGUESE"
                  ? "Cancelando..."
                  : "Canceling..."}
              </>
            ) : (
              texts.cancelOrderConfirm
            )}
          </button>
        </div>
      </div>
    </div>
  );

  const ErrorModal = () =>
    errorModal ? (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {texts.cannotCancelTitle}
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              {errorModal.includes("Current status: PAID") ? (
                <>{texts.cannotCancelPaid}</>
              ) : errorModal.includes("Current status") ? (
                <>
                  {texts.cannotCancelStatus}{" "}
                  <span className="font-semibold text-red-600">
                    {errorModal.split("Current status: ")[1]}
                  </span>
                </>
              ) : (
                errorModal
              )}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={() => setErrorModal(null)}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-xl px-6 py-3 font-medium transition-all duration-200 flex items-center justify-center"
            >
              {texts.gotIt}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-start justify-center px-4 py-10">
        <div className="w-full max-w-4xl space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48"></div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-start justify-center px-4 py-10">
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 items-end">
        <LanguageSelector
          mode="local"
          initialLanguage={currentLanguage}
          onLanguageChange={handleLanguageChange}
          texts={{
            updating:
              currentLanguage === "PORTUGUESE"
                ? "Atualizando..."
                : "Updating...",
            loading:
              currentLanguage === "PORTUGUESE" ? "Carregando..." : "Loading...",
            portuguese: "Português (PT)",
            english: "English (EN)",
            selectLanguage:
              currentLanguage === "PORTUGUESE"
                ? "Selecionar idioma"
                : "Select language",
          }}
          showLoading={false}
          triggerChangeOnInit={false}
        />
      </div>

      {showCancelModal && <CancelModal />}
      <ErrorModal />

      <div className="w-full max-w-4xl space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-gray-900">
            {texts.pageTitle}
          </h1>
          <p className="text-sm text-gray-600">
            {texts.trackingCodeLabel}{" "}
            <span className="font-mono text-gray-900">{code}</span>
          </p>

          <div className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-blue-800">
                  {texts.currencyInfo.replace("{currency}", selectedCurrency)}
                </span>
                {selectedCurrency !== originalCurrency && (
                  <span className="text-xs text-blue-600">
                    (
                    {texts.originalCurrency.replace(
                      "{currency}",
                      originalCurrency,
                    )}
                    )
                  </span>
                )}
              </div>
            </div>
            {currencyLoading && (
              <div className="mt-2 flex items-center gap-2 text-xs text-blue-600">
                <svg
                  className="w-3 h-3 animate-spin"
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
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {texts.currencyLoading}
              </div>
            )}
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 text-sm text-gray-700">
            {texts.loadingMessage}
          </div>
        )}

        {error && !loading && (
          <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6">
            <p className="text-sm text-red-600 font-medium mb-1">
              {texts.errorTitle}
            </p>
            <p className="text-sm text-gray-600">{error}</p>
          </div>
        )}

        {data && !loading && !error && data.success && (
          <>
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    {texts.currentStatus}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`px-4 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        data.tracking.status,
                      )}`}
                    >
                      {formatStatus(data.tracking.status)}
                    </span>
                    <p className="text-lg font-semibold text-gray-900">
                      {data.tracking.statusMessage}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">{texts.trackingCode}</p>
                  <p className="text-sm font-mono text-gray-900">
                    {data.tracking.code}
                  </p>
                  {data.tracking.carrier && (
                    <p className="text-xs text-gray-500 mt-1">
                      {texts.carrier}:{" "}
                      <span className="text-gray-800">
                        {data.tracking.carrier}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {data.tracking.estimatedDeliveryDate && (
                <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-md text-xs text-blue-900">
                  <span className="font-medium">
                    {texts.estimatedDelivery}{" "}
                    {formatLocalDateOnly(data.tracking.estimatedDeliveryDate)}
                  </span>
                </div>
              )}
            </div>

            {data.deliveryEstimate && (
              <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg
                      className="w-5 h-5 text-indigo-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                      {texts.sellerEstimate}
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-indigo-900">
                        {data.deliveryEstimate.date
                          ? formatLocalDateOnly(data.deliveryEstimate.date)
                          : "-"}
                      </span>
                      <span className="text-sm text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                        {data.deliveryEstimate.days} {texts.businessDays}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {texts.fromSeller} {data.seller.name}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {data.hasEvents && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h2 className="text-sm font-semibold text-gray-900 mb-4">
                  {texts.shipmentTimeline}
                </h2>
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                  <div className="space-y-4">
                    {data.timeline.map((event: any, index: number) => (
                      <div
                        key={event.id}
                        className="relative flex items-start gap-3"
                      >
                        <div className="relative z-10 flex-shrink-0">
                          <div
                            className={`w-3 h-3 rounded-full ${
                              index === 0 ? "bg-blue-500" : "bg-gray-400"
                            }`}
                          ></div>
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                                    event.status,
                                  )}`}
                                >
                                  {formatStatus(event.status)}
                                </span>
                                <span className="text-xs font-medium text-gray-700">
                                  {event.location}
                                </span>
                              </div>
                              <p className="text-sm text-gray-800">
                                {event.description}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-gray-500">
                                {event.formattedTime
                                  ? formatLocalDateTime(event.eventTime)
                                  : formatLocalDateTime(event.eventTime)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {canCancelOrder(data.order.status, data.tracking.status) &&
              !cancelSuccess && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
                  <div className="max-w-md mx-auto">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      {texts.cancelOrder}
                    </h3>
                    <p className="text-sm text-gray-600 mb-6">
                      {texts.cancelDescription}
                    </p>
                    <button
                      onClick={() => setShowCancelModal(true)}
                      className="w-full bg-red-600 hover:bg-red-700 text-white rounded-xl px-8 py-4 font-semibold text-sm uppercase tracking-wide transition-all duration-200 flex items-center justify-center gap-3 mx-auto group"
                    >
                      <svg
                        className="w-5 h-5 group-hover:scale-110 transition-transform"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      {texts.cancelButton}
                    </button>
                  </div>
                </div>
              )}

            {cancelSuccess && (
              <div className="bg-white rounded-2xl border border-green-200 shadow-sm p-8 text-center">
                <div className="max-w-md mx-auto">
                  <div className="w-20 h-20 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <svg
                      className="w-10 h-10 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-green-900 mb-3">
                    {texts.orderCancelled}
                  </h3>
                  <p className="text-lg text-gray-700 mb-6">
                    {texts.cancelledMessage.replace("{id}", data.order.id)}
                  </p>
                  <p className="text-sm text-green-700 bg-green-50 p-3 rounded-xl">
                    {texts.refundMessage}
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-6 uppercase tracking-wide">
                {texts.orderItems.replace(
                  "{count}",
                  data.order.items.length.toString(),
                )}
              </h2>
              <div className="space-y-4">
                {data.order.items && data.order.items.length > 0 ? (
                  data.order.items.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 p-4 hover:bg-gray-50 rounded-xl transition-colors border border-gray-100"
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-900 text-sm leading-tight">
                          {item.name}
                        </h4>
                        {item.sku && (
                          <p className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded mt-1 inline-block">
                            SKU: {item.sku}
                          </p>
                        )}
                        {item.description && (
                          <p className="text-xs text-gray-600 mt-1">
                            {item.description}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          {currentLanguage === "PORTUGUESE" ? "Qtd:" : "Qty:"}{" "}
                          {item.quantity} ×{" "}
                          {formattedValues[`item-${item.id}-price`] ||
                            formatCurrency(item.price, originalCurrency)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-lg text-gray-900">
                          {formattedValues.totalAmount ||
                            formatCurrency(
                              data.order.totalAmount,
                              originalCurrency,
                            )}
                        </p>
                        {item.subtotal !== undefined && (
                          <p className="text-xs text-gray-500">
                            {currentLanguage === "PORTUGUESE"
                              ? "Subtotal"
                              : "Subtotal"}
                            :{" "}
                            {formattedValues[`item-${item.id}-subtotal`] ||
                              formatCurrency(item.subtotal, originalCurrency)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <svg
                      className="w-16 h-16 mx-auto mb-4 text-gray-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-4L4 7m8 4v10M4 7v10l8 4"
                      />
                    </svg>
                    <p className="text-sm">{texts.noItems}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 mb-2">
                    {texts.orderInfo}
                  </h2>
                  <div className="space-y-2 text-xs text-gray-600">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.orderId}
                      </span>
                      <span className="font-mono">{data.order.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.orderStatus}
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${getStatusColor(
                          data.order.status,
                        )}`}
                      >
                        {formatStatus(data.order.status)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.totalAmount}
                      </span>
                      <span className="text-lg font-bold text-gray-900">
                        {formattedValues.totalAmount ||
                          formatCurrency(
                            data.order.totalAmount,
                            originalCurrency,
                          )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.orderCreated}
                      </span>
                      <span>{formatLocalDateTime(data.order.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-gray-900 mb-2">
                    {texts.shippingDetails}
                  </h2>
                  <div className="space-y-2 text-xs text-gray-600">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.shippedAt}
                      </span>
                      <span>{formatLocalDateTime(data.order.shippedAt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.trackingCreated}
                      </span>
                      <span>
                        {formatLocalDateTime(data.tracking.createdAt)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">
                        {texts.lastUpdate}
                      </span>
                      <span>
                        {formatLocalDateTime(data.tracking.lastEventAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 mb-2">
                    {texts.customerInfo}
                  </h2>
                  <div className="space-y-3">
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-800">
                          {texts.name}
                        </span>
                        <span className="font-medium text-gray-900">
                          {data.customer.name}
                        </span>
                      </div>
                      {data.customer.email && (
                        <div className="flex justify-between">
                          <span className="font-medium text-gray-800">
                            {texts.email}
                          </span>
                          <span className="text-blue-600 underline truncate">
                            {data.customer.email}
                          </span>
                        </div>
                      )}
                    </div>

                    {(data.customer.shippingAddress.city ||
                      data.customer.shippingAddress.fullAddress) && (
                      <div>
                        <h3 className="text-xs font-semibold text-gray-800 mb-2 mt-4 pt-4 border-t border-gray-100">
                          {texts.shippingAddress}
                        </h3>
                        <div className="space-y-1 text-xs text-gray-600 bg-gray-50 p-3 rounded-lg">
                          {data.customer.shippingAddress.fullAddress && (
                            <>
                              <div className="font-medium text-gray-900">
                                {data.customer.shippingAddress.fullAddress
                                  .address1 || "Address"}
                              </div>
                              {data.customer.shippingAddress.fullAddress
                                .address2 && (
                                <div>
                                  {
                                    data.customer.shippingAddress.fullAddress
                                      .address2
                                  }
                                </div>
                              )}
                              <div>
                                {data.customer.shippingAddress.fullAddress.city}
                                ,{" "}
                                {
                                  data.customer.shippingAddress.fullAddress
                                    .province
                                }
                              </div>
                              <div>{data.customer.shippingAddress.zip}</div>
                              <div className="font-medium">
                                {
                                  data.customer.shippingAddress.fullAddress
                                    .country_code
                                }
                              </div>
                            </>
                          )}
                          {!data.customer.shippingAddress.fullAddress && (
                            <div className="space-y-1">
                              <div>
                                {data.customer.shippingAddress.city},{" "}
                                {data.customer.shippingAddress.state}
                              </div>
                              <div>{data.customer.shippingAddress.zip}</div>
                              <div>{data.customer.shippingAddress.country}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-gray-50 rounded-md">
                  <h3 className="text-xs font-semibold text-gray-700 mb-1">
                    {texts.needHelp}
                  </h3>
                  <p className="text-xs text-gray-600">{texts.helpMessage}</p>
                </div>
              </div>
            </div>
          </>
        )}

        {data && !loading && !error && !data.success && (
          <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6">
            <p className="text-sm text-red-600 font-medium mb-1">
              {currentLanguage === "PORTUGUESE"
                ? "Erro ao Carregar Rastreamento"
                : "Error Loading Tracking"}
            </p>
            <p className="text-sm text-gray-600">
              {data.error || currentLanguage === "PORTUGUESE"
                ? "Não foi possível recuperar informações de rastreamento"
                : "Unable to retrieve tracking information"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Componente principal que envolve tudo em Suspense
export function PublicTrackingClient({ code }: PublicTrackingClientProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-start justify-center px-4 py-10">
          <div className="w-full max-w-4xl space-y-6">
            <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
            <div className="h-64 bg-gray-200 rounded-2xl animate-pulse"></div>
            <div className="h-32 bg-gray-200 rounded-2xl animate-pulse"></div>
            <div className="h-48 bg-gray-200 rounded-2xl animate-pulse"></div>
          </div>
        </div>
      }
    >
      <PublicTrackingContent code={code} />
    </Suspense>
  );
}
