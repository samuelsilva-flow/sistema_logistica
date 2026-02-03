"use client";

import { useState, useEffect, useCallback } from "react";
import { Language } from "@/components/language/LanguageSelector";

const LOCAL_STORAGE_KEY = "user_language_preference";

interface UseLanguageOptions {
  /** Idioma padrão se não houver preferência salva */
  defaultLanguage?: Language;
  /** Modo de funcionamento */
  mode?: "server" | "local";
  /** Recarregar automaticamente no modo server */
  autoReload?: boolean;
}

export const useLanguage = (options: UseLanguageOptions = {}) => {
  const {
    defaultLanguage = "ENGLISH",
    mode = "local",
    autoReload = true,
  } = options;

  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [isLoading, setIsLoading] = useState(mode === "server");
  const [error, setError] = useState<string | null>(null);

  // Função para buscar idioma do servidor
  const fetchServerLanguage = useCallback(async () => {
    if (mode !== "server") return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.user && data.user.language) {
        const serverLang = data.user.language;
        if (serverLang === "PORTUGUESE" || serverLang === "ENGLISH") {
          setLanguage(serverLang);
        }
      }
    } catch (err) {
      console.error("Error fetching server language:", err);
      setError(err instanceof Error ? err.message : "Failed to load language");
    } finally {
      setIsLoading(false);
    }
  }, [mode]);

  // Carrega idioma baseado no modo
  useEffect(() => {
    if (mode === "server") {
      fetchServerLanguage();
    } else {
      // Modo local: carrega do localStorage
      if (typeof window !== "undefined") {
        const savedLanguage = localStorage.getItem(
          LOCAL_STORAGE_KEY
        ) as Language;
        if (
          savedLanguage &&
          (savedLanguage === "PORTUGUESE" || savedLanguage === "ENGLISH")
        ) {
          setLanguage(savedLanguage);
        }
      }
      setIsLoading(false);
    }
  }, [mode, fetchServerLanguage]);

  // Atualiza idioma
  const updateLanguage = useCallback(
    async (newLanguage: Language) => {
      if (newLanguage === language) return;

      if (mode === "server") {
        try {
          const response = await fetch("/api/user/language", {
            method: "PUT",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ language: newLanguage }),
          });

          if (response.ok) {
            const data = await response.json();
            if (data.success) {
              setLanguage(newLanguage);
              if (autoReload) {
                setTimeout(() => window.location.reload(), 500);
              }
              return true;
            }
          }
          return false;
        } catch (error) {
          console.error("Error updating language:", error);
          return false;
        }
      } else {
        setLanguage(newLanguage);
        if (typeof window !== "undefined") {
          localStorage.setItem(LOCAL_STORAGE_KEY, newLanguage);
        }
        return true;
      }
    },
    [language, mode, autoReload]
  );

  // Traduções simples
  const t = useCallback(
    (portuguese: string, english: string) => {
      return language === "PORTUGUESE" ? portuguese : english;
    },
    [language]
  );

  // Recarregar dados do servidor
  const refresh = useCallback(() => {
    if (mode === "server") {
      fetchServerLanguage();
    }
  }, [mode, fetchServerLanguage]);

  return {
    language,
    setLanguage: updateLanguage,
    isLoading,
    error,
    t,
    refresh,
  };
};
