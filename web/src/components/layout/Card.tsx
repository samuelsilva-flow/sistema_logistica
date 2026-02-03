"use client";

import React, { useState } from "react";
import { RefreshCw, DollarSign, Bitcoin } from "lucide-react";

/**
 * Card aprimorado visualmente com suporte para conversão de moeda
 */
export interface CardProps {
  label?: string;
  children: React.ReactNode;
  value?: number; // Valor em USD para conversão (opcional)
  showCurrencyToggle?: boolean; // Se deve mostrar o botão de conversão
  currencySymbol?: string; // Símbolo da moeda atual
  onCurrencyToggle?: (isBRL: boolean) => void; // Callback quando alterna moeda
  isBRL?: boolean; // Estado atual da moeda
  exchangeRate?: number; // Taxa de câmbio atual
}

export function Card({
  label,
  children,
  value,
  showCurrencyToggle = false,
  currencySymbol,
  onCurrencyToggle,
  isBRL = false,
  exchangeRate = 5.5,
}: CardProps) {
  const [localIsBRL, setLocalIsBRL] = useState(isBRL);
  const [isHovering, setIsHovering] = useState(false);

  // Se não tem onCurrencyToggle, gerencia estado local
  const currentIsBRL = onCurrencyToggle ? isBRL : localIsBRL;

  const handleCurrencyToggle = () => {
    const newIsBRL = !currentIsBRL;

    if (onCurrencyToggle) {
      onCurrencyToggle(newIsBRL);
    } else {
      setLocalIsBRL(newIsBRL);
    }
  };

  // Adicionar símbolo de moeda ao label se fornecido
  const formattedLabel =
    currencySymbol && label ? `${label} (${currencySymbol})` : label;

  // Converter valor se necessário
  const displayValue =
    value && currentIsBRL
      ? (value * exchangeRate).toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : value?.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });

  return (
    <div
      className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-200 relative"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Botão de conversão de moeda no canto superior direito */}
      {showCurrencyToggle && (
        <button
          onClick={handleCurrencyToggle}
          className={`
            absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center
            transition-all duration-200 z-10
            ${
              currentIsBRL
                ? "bg-green-100 text-green-600 hover:bg-green-200"
                : "bg-blue-100 text-blue-600 hover:bg-blue-200"
            }
            ${isHovering ? "opacity-100" : "opacity-70"}
            hover:scale-110 active:scale-95
          `}
          title={currentIsBRL ? "Mostrar em USD" : "Mostrar em BRL"}
        >
          {currentIsBRL ? (
            <DollarSign className="w-3.5 h-3.5" />
          ) : (
            <Bitcoin className="w-3.5 h-3.5" />
          )}
        </button>
      )}

      {/* Header */}
      <div className="mb-2 pr-8">
        <h3 className="text-xs font-medium text-gray-600 leading-tight tracking-wide">
          {formattedLabel}
        </h3>
      </div>

      {/* Conteúdo principal */}
      <div className="relative">
        {children}

        {/* Valor convertido (se fornecido) */}
        {value !== undefined && (
          <div className="mt-2 text-xs text-gray-500">
            {currentIsBRL ? (
              <>
                <span className="font-medium">R$ {displayValue}</span>
                <span className="ml-1">
                  (US${" "}
                  {value.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  )
                </span>
              </>
            ) : (
              <>
                <span className="font-medium">US$ {displayValue}</span>
                <span className="ml-1">
                  (≈ R${" "}
                  {(value * exchangeRate).toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  )
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Indicador de moeda pequeno no canto inferior direito */}
      {showCurrencyToggle && (
        <div className="absolute bottom-2 right-2">
          <span
            className={`
            text-[10px] px-1.5 py-0.5 rounded-full font-medium
            ${
              currentIsBRL
                ? "bg-green-50 text-green-700"
                : "bg-blue-50 text-blue-700"
            }
          `}
          >
            {currentIsBRL ? "BRL" : "USD"}
          </span>
        </div>
      )}
    </div>
  );
}
