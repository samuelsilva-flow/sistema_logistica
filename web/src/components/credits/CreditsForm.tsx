// CreditsForm.tsx - Versão corrigida para cookies HTTP-only com tradução
"use client";

import { useState, useEffect } from "react";

interface CreditsFormProps {
  unitPrice: number | null;
  minCredits: number | null;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
  maxCreditPurchaseLimit: number | null;
}

export function CreditsForm({
  unitPrice,
  minCredits,
  userLanguage = "ENGLISH",
  maxCreditPurchaseLimit,
}: CreditsFormProps) {
  const [quantity, setQuantity] = useState<number>(0);
  const [tempQuantity, setTempQuantity] = useState<string>("0");
  const [loadingPrice, setLoadingPrice] = useState(true);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Comprar Créditos (PIX)",
      loginWarning: "⚠️ Você precisa estar logado para comprar créditos.",
      pricingError: "Informações de preço não disponíveis ainda.",
      quantityError: "Quantidade deve ser igual ou maior que",
      maxLimitError: "Limite máximo de pagamento excedido",
      maxLimitWarning: "Quantidade ajustada para o limite máximo de",
      authError: "Você deve estar logado para comprar créditos.",
      sessionError: "Sua sessão expirou. Por favor, faça login novamente.",
      checkoutError: "Falha ao criar checkout.",
      qrError: "Nenhum URL de checkout ou QR code retornado.",
      quantityLabel: "Quantidade",
      unitPriceLabel: "Preço Unitário",
      totalLabel: "Total",
      min: "Mínimo:",
      maxLimit: "Limite máximo:",
      loadingPrices: "Carregando preços...",
      loadingCheckout: "Redirecionando...",
      loginRequired: "Login Necessário",
      goToCheckout: "Ir para Checkout",
      loginToPurchase: "Login para Comprar",
      na: "N/A",
      loginRedirect: "Login para Comprar",
      loading: "Carregando...",
      credits: "créditos",
    },
    ENGLISH: {
      title: "Buy Credits (PIX)",
      loginWarning: "⚠️ You need to be logged in to purchase credits.",
      pricingError: "Pricing information not available yet.",
      quantityError: "Quantity must be equal or greater than",
      maxLimitError: "Maximum payment limit exceeded",
      maxLimitWarning: "Quantity adjusted to maximum limit of",
      authError: "You must be logged in to purchase credits.",
      sessionError: "Your session has expired. Please log in again.",
      checkoutError: "Failed to create checkout.",
      qrError: "No checkout URL or QR code returned.",
      quantityLabel: "Quantity",
      unitPriceLabel: "Unit Price",
      totalLabel: "Total",
      min: "Minimum:",
      maxLimit: "Max limit:",
      loadingPrices: "Loading prices...",
      loadingCheckout: "Redirecting...",
      loginRequired: "Login Required",
      goToCheckout: "Go to Checkout",
      loginToPurchase: "Login to Purchase",
      na: "N/A",
      loginRedirect: "Login to Purchase",
      loading: "Loading...",
      credits: "credits",
    },
  };

  const t = translations[userLanguage];
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";
  const currencySymbol = userLanguage === "PORTUGUESE" ? "R$" : "$";

  // Verificar autenticação quando o componente carrega
  useEffect(() => {
    checkAuthentication();
  }, []);

  // Use useEffect para atualizar a quantidade quando minCredits for carregado
  useEffect(() => {
    if (minCredits !== null) {
      setQuantity(minCredits);
      setTempQuantity(minCredits.toString());
    }

    if (unitPrice !== null && minCredits !== null) {
      setLoadingPrice(false);
    }
  }, [unitPrice, minCredits]);

  // Função para verificar se o usuário está autenticado
  const checkAuthentication = async () => {
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
      });

      if (response.ok) {
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error("Error checking authentication:", error);
      setIsAuthenticated(false);
    }
  };

  // Calcular total apenas quando os valores estiverem disponíveis
  const total = unitPrice && minCredits ? quantity * unitPrice : 0;

  // Função para calcular a quantidade máxima baseada no limite de pagamento
  const calculateMaxQuantityByLimit = (): number => {
    if (!unitPrice || !maxCreditPurchaseLimit || unitPrice <= 0) {
      return quantity;
    }

    const maxQuantity = Math.floor(maxCreditPurchaseLimit / unitPrice);

    // Garantir que a quantidade máxima não seja menor que a mínima
    if (minCredits && maxQuantity < minCredits) {
      return minCredits;
    }

    return maxQuantity;
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTempQuantity(value);
  };

  const handleQuantityBlur = () => {
    if (minCredits === null) return;

    let value = Number(tempQuantity);

    // Se o valor não for um número válido, define como mínimo
    if (isNaN(value) || value === null) {
      value = minCredits;
    }

    // Aplica a validação do mínimo apenas quando o campo perde o foco
    let validatedValue = Math.max(minCredits, value);

    // Verificar limite máximo de pagamento se todos os dados estiverem disponíveis
    if (unitPrice && maxCreditPurchaseLimit) {
      const calculatedTotal = validatedValue * unitPrice;
      const maxQuantity = calculateMaxQuantityByLimit();

      if (calculatedTotal > maxCreditPurchaseLimit) {
        // Ajustar para a quantidade máxima permitida pelo limite
        validatedValue = maxQuantity;

        // Mostrar mensagem informativa
        setError(
          `${t.maxLimitWarning} ${validatedValue} ${
            t.credits
          } (${currencySymbol} ${maxCreditPurchaseLimit.toFixed(2)})`
        );

        // Limpar mensagem após 10 segundos
        setTimeout(() => {
          setError(null);
        }, 10000);
      }
    }

    setQuantity(validatedValue);
    setTempQuantity(validatedValue.toString());
  };

  const handleCheckout = async () => {
    if (!unitPrice || !minCredits) {
      setError(t.pricingError);
      return;
    }

    if (quantity < minCredits) {
      setError(`${t.quantityError} ${minCredits}.`);
      return;
    }

    // Verificar limite máximo de pagamento no momento do checkout
    if (unitPrice && maxCreditPurchaseLimit) {
      const calculatedTotal = quantity * unitPrice;
      if (calculatedTotal > maxCreditPurchaseLimit) {
        const maxQuantity = calculateMaxQuantityByLimit();
        setError(
          `${t.maxLimitError}. ${t.maxLimitWarning} ${maxQuantity} ${
            t.credits
          } (${currencySymbol} ${maxCreditPurchaseLimit.toFixed(2)})`
        );
        return;
      }
    }

    if (!isAuthenticated) {
      setError(t.authError);

      const currentUrl = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?redirect=${currentUrl}`;
      return;
    }

    setLoadingCheckout(true);
    setError(null);

    try {
      const res = await fetch("/api/payments/asaas/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ quantity }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          setIsAuthenticated(false);
          throw new Error(t.sessionError);
        }

        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.message || t.checkoutError);
      }

      const data = await res.json();

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else if (data.pixQrCodeImage) {
        window.open(data.pixQrCodeImage, "_blank");
      } else if (data.qrCode) {
        window.open(data.qrCode, "_blank");
      } else {
        setError(t.qrError);
      }
    } catch (err: any) {
      setError(err.message || t.checkoutError);

      if (err.message.includes("session") || err.message.includes("log in")) {
        setTimeout(() => {
          const currentUrl = encodeURIComponent(window.location.pathname);
          window.location.href = `/login?redirect=${currentUrl}`;
        }, 2000);
      }
    } finally {
      setLoadingCheckout(false);
    }
  };

  // Verifica se o botão deve estar desabilitado
  const isCheckoutDisabled = (): boolean => {
    // Converte todas as condições para boolean explícito
    return Boolean(
      loadingPrice ||
        loadingCheckout ||
        !unitPrice ||
        !minCredits ||
        !isAuthenticated ||
        (unitPrice &&
          maxCreditPurchaseLimit &&
          quantity * unitPrice > maxCreditPurchaseLimit)
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm w-full mb-10">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">{t.title}</h2>

      {!isAuthenticated && !loadingPrice && (
        <div className="mb-4 text-xs text-yellow-600 bg-yellow-50 border border-yellow-100 rounded-md px-3 py-2">
          {t.loginWarning}
        </div>
      )}

      {error && (
        <div className="mb-4 text-xs text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-xs text-gray-600 mb-2 font-medium">
            {t.quantityLabel}
          </label>
          <input
            type="number"
            value={loadingPrice ? t.loading : tempQuantity}
            onChange={handleQuantityChange}
            onBlur={handleQuantityBlur}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-200"
            min={minCredits || 1}
            max={calculateMaxQuantityByLimit()}
            disabled={loadingPrice}
          />
          <div className="mt-1 space-y-1">
            {minCredits !== null && !loadingPrice && (
              <p className="text-xs text-gray-500">
                {t.min} {minCredits}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-2 font-medium">
            {t.unitPriceLabel}
          </label>
          <input
            type="text"
            value={
              loadingPrice
                ? t.loadingPrices
                : unitPrice !== null
                ? `${currencySymbol} ${unitPrice.toFixed(2)}`
                : t.na
            }
            disabled={true}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 bg-gray-50 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-2 font-medium">
            {t.totalLabel}
          </label>
          <input
            type="text"
            value={
              loadingPrice || !unitPrice
                ? `${currencySymbol} 0.00`
                : `${currencySymbol} ${total.toFixed(2)}`
            }
            disabled={true}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 bg-gray-50 cursor-not-allowed"
          />
          {maxCreditPurchaseLimit !== null &&
            unitPrice !== null &&
            !loadingPrice && (
              <div className="mt-1">
                <div
                  className={`text-xs ${
                    total > maxCreditPurchaseLimit
                      ? "text-red-600 font-semibold"
                      : "text-gray-500"
                  }`}
                >
                  {total > maxCreditPurchaseLimit
                    ? `${t.maxLimitError}!`
                    : `${
                        t.maxLimit
                      }: ${currencySymbol} ${maxCreditPurchaseLimit.toFixed(
                        2
                      )}`}
                </div>
              </div>
            )}
        </div>
      </div>

      <button
        onClick={handleCheckout}
        disabled={isCheckoutDisabled()}
        className="w-50 py-3 bg-primary-900 disabled:opacity-60 text-white rounded-lg font-medium text-sm hover:bg-primary-800 transition-colors disabled:cursor-not-allowed"
      >
        {loadingPrice
          ? t.loadingPrices
          : loadingCheckout
          ? t.loadingCheckout
          : !isAuthenticated
          ? t.loginRequired
          : t.goToCheckout}
      </button>

      {!isAuthenticated && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <button
            onClick={() => {
              const currentUrl = encodeURIComponent(window.location.pathname);
              window.location.href = `/login?redirect=${currentUrl}`;
            }}
            className="w-full py-2 bg-gray-100 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-200 transition-colors"
          >
            {t.loginToPurchase}
          </button>
        </div>
      )}
    </div>
  );
}
