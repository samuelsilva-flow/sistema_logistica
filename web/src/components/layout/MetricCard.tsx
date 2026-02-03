"use client";

import React, { useState } from "react";
import { DollarSign, Bitcoin, Info } from "lucide-react";
import { MetricCardProps } from "@/types/metrics.types";

// Manter apenas as classes de cor para o texto
const colorClasses = {
  blue: "text-blue-600",
  green: "text-green-600",
  red: "text-red-600",
  yellow: "text-yellow-600",
  purple: "text-purple-600",
  gray: "text-gray-600",
};

/**
 * MetricCard aprimorado visualmente com suporte para conversão de moeda
 * Mantém o estilo original do design
 */
export function MetricCard({
  label,
  sublabel,
  value, // Valor atual (já formatado)
  color = "blue",
  // Nova prop para o valor oposto
  oppositeValue,
  showCurrencyToggle = false,
  isBRL: externalIsBRL,
  onCurrencyToggle,
  exchangeRate = 5.5,
}: MetricCardProps) {
  const [localIsBRL, setLocalIsBRL] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [showRateInfo, setShowRateInfo] = useState(false);

  // Determinar se estamos usando estado controlado ou não controlado
  const isControlled = externalIsBRL !== undefined;
  const isBRL = isControlled ? externalIsBRL : localIsBRL;

  const handleCurrencyToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newIsBRL = !isBRL;

    if (isControlled && onCurrencyToggle) {
      onCurrencyToggle(newIsBRL);
    } else {
      setLocalIsBRL(newIsBRL);
    }
  };

  const handleInfoClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowRateInfo(!showRateInfo);
  };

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
            transition-all duration-200 z-10 border
            ${
              isBRL
                ? "bg-green-100 text-green-600 hover:bg-green-200 border-green-300"
                : "bg-blue-100 text-blue-600 hover:bg-blue-200 border-blue-300"
            }
            ${isHovering ? "opacity-100 scale-100" : "opacity-80 scale-95"}
            hover:scale-110 active:scale-95
            shadow-sm
          `}
          title={isBRL ? "Mostrar em USD ($)" : "Mostrar em BRL (R$)"}
          aria-label={
            isBRL
              ? "Alternar para Dólar Americano"
              : "Alternar para Real Brasileiro"
          }
        >
          {isBRL ? (
            <DollarSign className="w-3.5 h-3.5" />
          ) : (
            <Bitcoin className="w-3.5 h-3.5" />
          )}
        </button>
      )}

      {/* Botão de informações da taxa */}
      {showCurrencyToggle && isBRL && (
        <button
          onClick={handleInfoClick}
          className="absolute top-3 right-11 w-7 h-7 rounded-full flex items-center justify-center
                   bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300
                   transition-all duration-200 z-10 shadow-sm
                   hover:scale-110 active:scale-95"
          title="Ver taxa de câmbio"
          aria-label="Informações da taxa de câmbio"
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Header */}
      <div className={`mb-2 ${showCurrencyToggle ? "pr-12" : ""}`}>
        <h3 className="text-xs font-medium text-gray-600 leading-tight tracking-wide">
          {label}
        </h3>
        {sublabel && (
          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
            {sublabel}
          </p>
        )}
      </div>

      {/* Value */}
      <div className="text-3xl font-semibold text-gray-900 mt-1">{value}</div>

      {/* Valor oposto (conversão) */}
      {showCurrencyToggle && oppositeValue && (
        <div className="mt-2 text-xs text-gray-500">
          {isBRL ? "Equivale a " : "Aproximadamente "}
          <span className="font-medium text-gray-700">{oppositeValue}</span>
        </div>
      )}

      {/* Indicador de moeda pequeno */}
      {showCurrencyToggle && (
        <div className="absolute bottom-3 right-3">
          <span
            className={`
            text-[10px] px-1.5 py-0.5 rounded-full font-medium
            ${
              isBRL
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-blue-50 text-blue-700 border border-blue-200"
            }
          `}
          >
            {isBRL ? "BRL" : "USD"}
          </span>
        </div>
      )}

      {/* Popup de informações da taxa */}
      {showRateInfo && showCurrencyToggle && isBRL && (
        <div className="absolute right-0 top-12 w-64 bg-white rounded-lg shadow-xl border border-gray-200 p-4 z-20">
          <div className="flex justify-between items-center mb-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Taxa de Câmbio
            </h4>
            <button
              onClick={handleInfoClick}
              className="text-gray-400 hover:text-gray-600"
              aria-label="Fechar"
            >
              ×
            </button>
          </div>

          <div className="mb-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">USD/BRL:</span>
              <span className="font-bold text-lg text-blue-600">
                R$ {exchangeRate.toFixed(4)}
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              1 Dólar = {exchangeRate.toFixed(4)} Reais
            </div>
          </div>

          <div className="text-xs text-gray-500">
            A taxa é atualizada automaticamente e mantida em cache por 5
            minutos.
          </div>
        </div>
      )}

      {/* Overlay para fechar popup ao clicar fora */}
      {showRateInfo && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setShowRateInfo(false)}
        />
      )}
    </div>
  );
}
