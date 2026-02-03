"use client";

import { useState, useEffect } from "react";
import { Language } from "@/components/language/LanguageSelector";

const LOCAL_STORAGE_KEY = "user_language_preference";

interface UseLanguageDetectionOptions {
  /** Parâmetros de URL para verificar ?lang= */
  searchParams?: URLSearchParams | null;
}

export const useLanguageDetection = ({
  searchParams,
}: UseLanguageDetectionOptions = {}) => {
  const [currentLanguage, setCurrentLanguage] = useState<Language>("ENGLISH");
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Verifica parâmetro de URL ?lang=pt
    const urlLang = searchParams?.get("lang");
    let detectedLanguage: Language = "ENGLISH";

    if (urlLang === "pt" || urlLang === "PT") {
      detectedLanguage = "PORTUGUESE";
    } else {
      // 2. Verifica localStorage
      const savedLanguage = localStorage.getItem(LOCAL_STORAGE_KEY) as Language;
      if (
        savedLanguage &&
        (savedLanguage === "PORTUGUESE" || savedLanguage === "ENGLISH")
      ) {
        detectedLanguage = savedLanguage;
      }
      // 3. Se não tiver nada, mantém ENGLISH como default
    }

    console.log("useLanguageDetection: Idioma detectado:", detectedLanguage);
    setCurrentLanguage(detectedLanguage);
    setIsInitialized(true);
  }, [searchParams]);

  const updateLanguage = (newLanguage: Language) => {
    setCurrentLanguage(newLanguage);
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, newLanguage);
    }
  };

  return {
    currentLanguage,
    setCurrentLanguage: updateLanguage,
    isInitialized,
  };
};
