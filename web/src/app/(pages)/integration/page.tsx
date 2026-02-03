"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";

// Componente interno que usa useSearchParams
function ShopifyIntegrationContent() {
  const [shopUrl, setShopUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();

  const { currentLanguage, setCurrentLanguage, isInitialized } =
    useLanguageDetection({
      searchParams,
    });

  const integrationEmail = searchParams?.get("l") || "";
  const integrationPassword = searchParams?.get("s") || "";
  const hasIntegrationParams = integrationEmail && integrationPassword;

  // Textos baseados no idioma atual
  const getText = () => {
    if (currentLanguage === "PORTUGUESE") {
      return {
        pageTitle: "Integração Shopify",
        shopUrlLabel: "URL da loja Shopify",
        shopUrlPlaceholder: "sua-loja.myshopify.com",
        connectButton: "Conectar com Shopify",
        connecting: "Conectando...",
        howToConnect: "Como conectar:",
        steps: [
          "Digite a URL da sua loja Shopify",
          'Clique em "Conectar com Shopify"',
          "Autorize o acesso na página do Shopify",
          "Você será redirecionado de volta após a autorização",
        ],
        credentialsTitle: "Credenciais de integração",
        emailLabel: "Email",
        passwordLabel: "Senha",
        copyEmail: "Copiar email",
        copyPassword: "Copiar senha",
        copied: "Copiado",
        showPassword: "Mostrar senha",
        hidePassword: "Ocultar senha",
        credentialsNote:
          "Use estas credenciais para configurar a integração na sua loja Shopify.",
        goToLogin: "Ir para página de login",
        pleaseProvideStore:
          "Por favor, forneça o domínio da sua loja (.myshopify.com)",
        connectionError: "Erro ao conectar com o Shopify",
        apiError: "API não retornou redirectUrl",
        failedOAuth: "Falha ao iniciar OAuth com Shopify",
      };
    } else {
      return {
        pageTitle: "Shopify Integration",
        shopUrlLabel: "Shopify store URL",
        shopUrlPlaceholder: "your-store.myshopify.com",
        connectButton: "Connect with Shopify",
        connecting: "Connecting...",
        howToConnect: "How to connect:",
        steps: [
          "Enter your Shopify store URL",
          'Click on "Connect with Shopify"',
          "Authorize access on the Shopify page",
          "You will be redirected back after authorization",
        ],
        credentialsTitle: "Integration credentials",
        emailLabel: "Email",
        passwordLabel: "Password",
        copyEmail: "Copy email",
        copyPassword: "Copy password",
        copied: "Copied",
        showPassword: "Show password",
        hidePassword: "Hide password",
        credentialsNote:
          "Use these credentials to configure the integration in your Shopify store.",
        goToLogin: "Go to login page",
        pleaseProvideStore: "Please provide your store domain (.myshopify.com)",
        connectionError: "Error connecting to Shopify",
        apiError: "API did not return redirectUrl",
        failedOAuth: "Failed to start OAuth with Shopify",
      };
    }
  };

  const texts = getText();

  // Função para quando o idioma é alterado no modo local
  const handleLanguageChange = (newLanguage: Language) => {
    console.log("ShopifyIntegrationPage: Idioma alterado para:", newLanguage);
    setCurrentLanguage(newLanguage);
  };

  const handleConnect = async () => {
    const cleanedShop = shopUrl.trim();
    if (!cleanedShop) {
      setError(texts.pleaseProvideStore);
      return;
    }

    setError(null);
    setIsConnecting(true);

    try {
      // Define que este fluxo é de CONN
      if (typeof window !== "undefined") {
        localStorage.setItem("shopify_redirect_page", "CONN");
      }

      const response = await fetch(
        `/api/shopify/start?shop=${encodeURIComponent(cleanedShop)}`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          (data && (data.error || data.message)) ||
          `${texts.failedOAuth} (status ${response.status})`;
        throw new Error(message);
      }

      if (!data || !data.redirectUrl) {
        throw new Error(texts.apiError);
      }

      window.location.href = data.redirectUrl;
    } catch (err: any) {
      console.error("Error connecting to Shopify:", err);
      setError(err.message || texts.connectionError);
      setIsConnecting(false);
    }
  };

  const copyToClipboard = (text: string, type: "email" | "password") => {
    if (!text) return;
    navigator.clipboard.writeText(text);

    if (type === "email") {
      setCopiedEmail(true);
    } else {
      setCopiedPassword(true);
    }
  };

  useEffect(() => {
    if (copiedEmail || copiedPassword) {
      const timer = setTimeout(() => {
        setCopiedEmail(false);
        setCopiedPassword(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [copiedEmail, copiedPassword]);

  if (!isInitialized) {
    return (
      <div className="flex h-screen bg-gray-50 overflow-hidden">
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

        <div className="flex-1 overflow-auto">
          <div className="flex items-center justify-center min-h-[calc(100vh-80px)] p-6">
            <div className="w-full max-w-2xl">
              <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-48 mx-auto mb-6"></div>
                <div className="space-y-4">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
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

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto">
        {/* Centered Integration Content */}
        <div className="flex items-center justify-center min-h-[calc(100vh-80px)] p-6">
          <div className="w-full max-w-2xl">
            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
              <h2 className="text-2xl font-semibold mb-6 text-center">
                {texts.pageTitle}
              </h2>

              {/* Connection Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConnect();
                }}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="shopUrl"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    {texts.shopUrlLabel}
                  </label>
                  <input
                    id="shopUrl"
                    type="text"
                    placeholder={texts.shopUrlPlaceholder}
                    value={shopUrl}
                    onChange={(e) => setShopUrl(e.target.value)}
                    className="block w-full rounded-md border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-red-600 text-sm">{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isConnecting}
                  className="w-full px-4 py-3 rounded-md bg-primary-900 text-white font-medium hover:bg-primary-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isConnecting ? texts.connecting : texts.connectButton}
                </button>
              </form>

              {/* Additional Info */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">
                  {texts.howToConnect}
                </h4>
                <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
                  {texts.steps.map((step: any, index: any) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>

              {/* Integration Credentials */}
              {hasIntegrationParams && (
                <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4 mt-4">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    {texts.credentialsTitle}
                  </h3>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {texts.emailLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={integrationEmail}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm pr-10"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(integrationEmail, "email")
                        }
                        className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-600 hover:bg-gray-100 transition"
                        aria-label={texts.copyEmail}
                      >
                        {/* Copy icon (clipboard) */}
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path d="M6 2a2 2 0 00-2 2v9h2V4h7V2H6z" />
                          <path d="M8 6a2 2 0 012-2h5a2 2 0 012 2v10a2 2 0 01-2 2h-5a2 2 0 01-2-2V6z" />
                        </svg>
                      </button>
                      {copiedEmail && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {texts.copied}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {texts.passwordLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={integrationPassword}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm font-mono pr-10"
                        />
                        {/* Eye icon inside input */}
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-2 flex items-center text-gray-500 hover:text-gray-700"
                          aria-label={
                            showPassword
                              ? texts.hidePassword
                              : texts.showPassword
                          }
                        >
                          {showPassword ? (
                            // Open eye
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          ) : (
                            // Eye off
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M17.94 17.94A10.07 10.07 0 0112 20C5 20 1 12 1 12a18.45 18.45 0 015.06-5.94" />
                              <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-3.16 4.19" />
                              <path d="M1 1l22 22" />
                            </svg>
                          )}
                        </button>
                      </div>

                      {/* Copy button with icon */}
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(integrationPassword, "password")
                        }
                        className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-600 hover:bg-gray-100 transition"
                        aria-label={texts.copyPassword}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path d="M6 2a2 2 0 00-2 2v9h2V4h7V2H6z" />
                          <path d="M8 6a2 2 0 012-2h5a2 2 0 012 2v10a2 2 0 01-2 2h-5a2 2 0 01-2-2V6z" />
                        </svg>
                      </button>
                      {copiedPassword && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {texts.copied}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-gray-800 mt-3">
                    {texts.credentialsNote}
                  </p>
                </div>
              )}

              {/* Login button */}
              <div className="pt-4 border-t border-gray-200 mt-4">
                <button
                  type="button"
                  onClick={() => router.push("/login")}
                  className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                >
                  {texts.goToLogin}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// Componente principal que envolve tudo em Suspense
export default function ShopifyIntegrationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen bg-gray-50 overflow-hidden">
          <div className="absolute top-4 right-4 z-10">
            {/* Simples placeholder para o seletor de idioma */}
            <div className="w-32 h-10 bg-gray-200 rounded animate-pulse"></div>
          </div>

          <div className="flex-1 overflow-auto">
            <div className="flex items-center justify-center min-h-[calc(100vh-80px)] p-6">
              <div className="w-full max-w-2xl">
                <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm animate-pulse">
                  <div className="h-8 bg-gray-200 rounded w-48 mx-auto mb-6"></div>
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                    <div className="h-10 bg-gray-200 rounded"></div>
                    <div className="h-10 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <ShopifyIntegrationContent />
    </Suspense>
  );
}
