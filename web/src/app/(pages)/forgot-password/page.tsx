"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";

// Componente interno que usa useSearchParams
function ForgotPasswordContent() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const searchParams = useSearchParams();
  const { currentLanguage, setCurrentLanguage, isInitialized } =
    useLanguageDetection({
      searchParams,
    });

  // Textos baseados no idioma atual
  const getText = () => {
    if (currentLanguage === "PORTUGUESE") {
      return {
        pageTitle: "Redefinir sua senha",
        pageSubtitle:
          "Digite seu endereço de email e enviaremos um link de redefinição.",
        emailLabel: "Endereço de email",
        emailPlaceholder: "Digite seu endereço de email",
        sendButton: "Enviar link de redefinição",
        sending: "Enviando link...",
        backToLogin: "Voltar para login",
        successMessage:
          "Se existir uma conta com esse email, você receberá um link para redefinir a senha.",
        errorMessage: "Algo deu errado. Por favor, tente novamente.",
        networkError:
          "Erro de rede. Por favor, verifique sua conexão e tente novamente.",
        requiredField: "Este campo é obrigatório",
      };
    } else {
      return {
        pageTitle: "Reset your password",
        pageSubtitle:
          "Enter your email address and we'll send you a reset link.",
        emailLabel: "Email address",
        emailPlaceholder: "Enter your email address",
        sendButton: "Send reset link",
        sending: "Sending reset link...",
        backToLogin: "Back to login",
        successMessage:
          "If an account with that email exists, you will receive a password reset link.",
        errorMessage: "Something went wrong. Please try again.",
        networkError:
          "Network error. Please check your connection and try again.",
        requiredField: "This field is required",
      };
    }
  };

  const texts = getText();

  // Função para quando o idioma é alterado no modo local
  const handleLanguageChange = (newLanguage: Language) => {
    console.log("ForgotPasswordPage: Idioma alterado para:", newLanguage);
    setCurrentLanguage(newLanguage);
    // Limpa mensagens anteriores ao mudar idioma
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({
          type: "success",
          text: texts.successMessage,
        });
        setEmail("");
      } else {
        setMessage({
          type: "error",
          text: data.error || texts.errorMessage,
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: texts.networkError,
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        {/* Seletor de idioma no canto superior direito */}
        {isInitialized && (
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
                  currentLanguage === "PORTUGUESE"
                    ? "Carregando..."
                    : "Loading...",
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
        )}

        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 animate-pulse">
            <div className="text-center mb-8">
              <div className="h-8 bg-gray-200 rounded w-64 mx-auto mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-48 mx-auto"></div>
            </div>
            <div className="space-y-6">
              <div>
                <div className="h-4 bg-gray-200 rounded w-32 mb-1"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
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

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900">
              {texts.pageTitle}
            </h2>
            <p className="mt-2 text-sm text-gray-600">{texts.pageSubtitle}</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                {texts.emailLabel}
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  placeholder={texts.emailPlaceholder}
                  aria-label={texts.emailLabel}
                  aria-required="true"
                />
              </div>
            </div>

            {message && (
              <div
                className={`rounded-md p-4 ${
                  message.type === "success"
                    ? "bg-green-50 border border-green-200"
                    : "bg-red-50 border border-red-200"
                }`}
              >
                <p
                  className={`text-sm ${
                    message.type === "success"
                      ? "text-green-800"
                      : "text-red-800"
                  }`}
                >
                  {message.text}
                </p>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center px-3 py-3 rounded-md bg-primary-900 !text-white font-medium hover:bg-primary-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label={isLoading ? texts.sending : texts.sendButton}
              >
                {isLoading ? texts.sending : texts.sendButton}
              </button>
            </div>

            <div className="text-center">
              <Link
                href="/login"
                className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-md border border-gray-300 bg-white text-sm font-medium !text-gray-700 hover:bg-gray-100 transition"
                aria-label={texts.backToLogin}
              >
                {texts.backToLogin}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Componente principal que envolve tudo em Suspense
export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
          <div className="absolute top-4 right-4 z-10">
            {/* Simples placeholder para o seletor de idioma */}
            <div className="w-32 h-10 bg-gray-200 rounded animate-pulse"></div>
          </div>

          <div className="sm:mx-auto sm:w-full sm:max-w-md">
            <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 animate-pulse">
              <div className="text-center mb-8">
                <div className="h-8 bg-gray-200 rounded w-64 mx-auto mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-48 mx-auto"></div>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="h-4 bg-gray-200 rounded w-32 mb-1"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
                <div className="h-10 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
