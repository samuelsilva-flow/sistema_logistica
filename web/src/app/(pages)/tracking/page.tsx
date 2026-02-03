"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState, useEffect, Suspense } from "react";
import Image from "next/image";
import { getLogoImagePath } from "@/utils/image-utils";
import { Box, CircularProgress } from "@mui/material";
import { useSearchParams } from "next/navigation";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";

// Componente interno que usa useSearchParams
function TrackingSearchContent() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(true);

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
        pageSubtitle:
          "Digite seu código de rastreamento abaixo para verificar o status da sua entrega.",
        trackingCodeLabel: "Código de rastreamento",
        trackingCodePlaceholder: "ex: PL123456789PL",
        submitButton: "Verificar status de rastreamento",
        loading: "Carregando...",
        errorMessage: "Por favor, insira seu código de rastreamento.",
        hint: "Certifique-se de digitar o código de rastreamento exatamente como aparece na sua confirmação de pedido.",
        companyName: process.env.NEXT_PUBLIC_TITLE,
      };
    } else {
      return {
        pageTitle: "Track Your Shipment",
        pageSubtitle:
          "Enter your tracking code below to check the status of your delivery.",
        trackingCodeLabel: "Tracking code",
        trackingCodePlaceholder: "e.g. PL123456789PL",
        submitButton: "Check tracking status",
        loading: "Loading...",
        errorMessage: "Please enter your tracking code.",
        hint: "Make sure you type the tracking code exactly as it appears in your order confirmation.",
        companyName: process.env.NEXT_PUBLIC_TITLE,
      };
    }
  };

  const texts = getText();

  // Função para quando o idioma é alterado no modo local
  const handleLanguageChange = (newLanguage: Language) => {
    console.log("TrackingSearchPage: Idioma alterado para:", newLanguage);
    setCurrentLanguage(newLanguage);
    setError(null); // Limpa erro ao mudar idioma
  };

  useEffect(() => {
    async function fetchImage() {
      try {
        setImageLoading(true);
        const path = await getLogoImagePath();
        setImagePath(path);
      } catch (err) {
        console.error("Error loading image:", err);
      } finally {
        setImageLoading(false);
      }
    }

    if (isInitialized) {
      fetchImage();
    }
  }, [isInitialized]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = code.trim();

    if (!trimmed) {
      setError(texts.errorMessage);
      return;
    }

    // Normaliza para uppercase
    const normalized = trimmed.toUpperCase();

    setLoading(true);
    router.push(`/tracking/${encodeURIComponent(normalized)}`);
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-custom-white flex flex-col items-center justify-start px-4 py-6 md:py-10">
        {/* Loading skeleton */}
        <div className="w-full max-w-4xl mb-6 md:mb-10">
          <div className="flex justify-center items-center">
            <Box
              sx={{
                width: { xs: "280px", sm: "320px", md: "360px" },
                height: { xs: "200px", sm: "220px", md: "240px" },
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div className="w-full h-full bg-gray-200 animate-pulse rounded-lg"></div>
            </Box>
          </div>
        </div>

        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="h-8 bg-gray-200 rounded w-48 mx-auto"></div>
            <div className="h-4 bg-gray-200 rounded w-64 mx-auto"></div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
            <div>
              <div className="h-4 bg-gray-200 rounded w-32 mb-1"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-custom-white flex flex-col items-center justify-start px-4 py-6 md:py-10">
      {/* Seletor de idioma no canto superior direito */}
      <div className="absolute top-4 right-4 z-10">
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

      {/* Logo Section */}
      <div className="w-full max-w-4xl mb-6 md:mb-10">
        <div className="flex justify-center items-center">
          <Box
            sx={{
              width: { xs: "280px", sm: "320px", md: "360px" },
              height: { xs: "200px", sm: "220px", md: "240px" },
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {imageLoading ? (
              <div className="flex items-center justify-center w-full h-full">
                <CircularProgress
                  size={40}
                  thickness={4}
                  className="text-primary-900"
                />
              </div>
            ) : imagePath ? (
              <Image
                src={imagePath}
                alt={texts.companyName || ""}
                fill
                sizes="(max-width: 640px) 180px, (max-width: 768px) 220px, 260px"
                style={{ objectFit: "contain" }}
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-4">
                <span className="text-sm text-gray-500 text-center">
                  {texts.companyName}
                </span>
              </div>
            )}
          </Box>
        </div>
      </div>

      {/* Tracking Search Card */}
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold text-gray-900">
            {texts.pageTitle}
          </h1>
          <p className="text-sm text-gray-600">{texts.pageSubtitle}</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="tracking-code"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                {texts.trackingCodeLabel}
              </label>
              <input
                id="tracking-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={texts.trackingCodePlaceholder}
                className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-900 focus:border-transparent"
                disabled={loading}
                aria-label={texts.trackingCodeLabel}
                aria-required="true"
              />
            </div>

            {error && (
              <div className="p-2 rounded-md bg-red-50 border border-red-200 text-xs text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-primary-900 text-white text-sm font-medium shadow-[0_4px_10px_rgba(0,0,0,0.18)] hover:bg-primary-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={loading ? texts.loading : texts.submitButton}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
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
                  {texts.loading}
                </>
              ) : (
                texts.submitButton
              )}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-gray-500 text-center">
            {texts.hint}
          </p>
        </div>
      </div>
    </div>
  );
}

// Componente principal que envolve tudo em Suspense
export default function TrackingSearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-custom-white flex flex-col items-center justify-start px-4 py-6 md:py-10">
          {/* Loading skeleton */}
          <div className="w-full max-w-4xl mb-6 md:mb-10">
            <div className="flex justify-center items-center">
              <Box
                sx={{
                  width: { xs: "280px", sm: "320px", md: "360px" },
                  height: { xs: "200px", sm: "220px", md: "240px" },
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div className="w-full h-full bg-gray-200 animate-pulse rounded-lg"></div>
              </Box>
            </div>
          </div>

          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <div className="h-8 bg-gray-200 rounded w-48 mx-auto"></div>
              <div className="h-4 bg-gray-200 rounded w-64 mx-auto"></div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
              <div>
                <div className="h-4 bg-gray-200 rounded w-32 mb-1"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      }
    >
      <TrackingSearchContent />
    </Suspense>
  );
}
