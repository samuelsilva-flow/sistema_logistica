"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sidebar, Header } from "@/components/layout";
import { DashboardContent } from "@/components/dashboard";
import { CreditsContent } from "@/components/credits";
import { OrdersContent } from "@/components/orders";
import { TrackingContent } from "@/components/tracking/TrackingContent";
import { ShopifyIntegrationContent } from "@/components/integrations/ShopifyIntegrationContent";
import { ConfigurationContent } from "@/components/configuration";
import { ReportsContent } from "@/components/reports";
import { UsersManagementContent } from "@/components/user-management/UsersManagementContent";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { getMenuItems, getSystemMenuItems } from "@/constants/menuItems";
import { clientSideLogout } from "@/lib/actions";

// Componente interno que usa useSearchParams
function DashboardContentInternal() {
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userLanguage, setUserLanguage] = useState<Language>("PORTUGUESE");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // estados para Shopify connect/reconnect
  const [isConnectingShopify, setIsConnectingShopify] = useState(false);
  const [shopifyError, setShopifyError] = useState<string | null>(null);
  const [shopifyNeedsReconnect, setShopifyNeedsReconnect] = useState(false);
  const [shopifyDomain, setShopifyDomain] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMenu = searchParams?.get("page") || "dashboard";
  const [activeMenu, setActiveMenu] = useState(initialMenu);

  // Dentro do componente DashboardPage, antes do JSX:
  const currentMenuItems = getMenuItems(userLanguage);
  const currentSystemMenuItems = getSystemMenuItems(userLanguage);

  // Traduções para a página
  const translations = {
    PORTUGUESE: {
      loadingUserData: "Carregando dados do usuário...",
      failedToLoad: "Falha ao carregar",
      tryAgain: "Tentar novamente",
      goToLogin: "Ir para Login",
      userDataError: "Falha ao carregar dados do usuário",
      invalidUserData: "Dados do usuário inválidos",
      logoutModalTitle: "Confirmar Logout",
      logoutModalMessage: "Tem certeza de que deseja sair?",
      cancel: "Não, Cancelar",
      confirmLogout: "Sim, Sair",
      loggingOut: "Saindo...",
      shopifyReconnectTitle: "Sua loja Shopify precisa ser reconectada.",
      shopifyStore: "Loja:",
      shopifyReconnectButton: "Reconectar Shopify",
      shopifyConnecting: "Conectando...",
      shopifyReconnectNeeded: "Sua loja Shopify precisa ser reconectada.",
      languageUpdating: "Atualizando...",
      languageLoading: "Carregando...",
      portuguese: "Português (PT)",
      english: "English (EN)",
      selectLanguage: "Selecionar idioma",
    },
    ENGLISH: {
      loadingUserData: "Loading user data...",
      failedToLoad: "Failed to load",
      tryAgain: "Try Again",
      goToLogin: "Go to Login",
      userDataError: "Failed to load user data",
      invalidUserData: "Invalid user data",
      logoutModalTitle: "Confirm Logout",
      logoutModalMessage: "Are you sure you want to log out?",
      cancel: "No, Cancel",
      confirmLogout: "Yes, Logout",
      loggingOut: "Logging out...",
      shopifyReconnectTitle: "Your Shopify store needs to be reconnected.",
      shopifyStore: "Store:",
      shopifyReconnectButton: "Reconnect Shopify",
      shopifyConnecting: "Connecting...",
      shopifyReconnectNeeded: "Your Shopify store needs to be reconnected.",
      languageUpdating: "Updating...",
      languageLoading: "Loading...",
      portuguese: "Português (PT)",
      english: "English (EN)",
      selectLanguage: "Select language",
    },
  };

  const t = translations[userLanguage];

  // Busca dados do usuário
  useEffect(() => {
    const fetchUserData = async () => {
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
          if (response.status === 401 || response.status === 403) {
            router.push("/login");
            return;
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.success && data.user) {
          setUserName(data.user.name || "User Name");
          setUserEmail(data.user.email || "user@example.com");
          setUserRole(data.user.role || "VISITOR");
          setUserLanguage(data.user.language || "PORTUGUESE");
        } else {
          throw new Error(data.message || t.invalidUserData);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        setError(error instanceof Error ? error.message : t.userDataError);

        setTimeout(() => {
          fetchUserData();
        }, 3000);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, [router, t.invalidUserData, t.userDataError]);

  // Função para quando o idioma é atualizado no servidor
  const handleLanguageUpdated = (newLanguage: Language) => {
    setUserLanguage(newLanguage);
    console.log("Idioma atualizado no servidor:", newLanguage);
  };

  // Função para erro no servidor
  const handleServerError = (error: string) => {
    console.error("Erro ao buscar idioma do servidor:", error);
  };

  // Buscar status da loja Shopify (needsReconnect, domain)
  useEffect(() => {
    const fetchShopifyStoreStatus = async () => {
      try {
        const res = await fetch("/api/integrations/shopify/store", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        console.log("res= ", res);
        if (!res.ok) return;

        const data = await res.json();
        if (data.success) {
          // Verifica multiplas stores
          if (Array.isArray(data.stores)) {
            const needsReconnect = data.stores.some(
              (store: any) => store.needsReconnect,
            );
            setShopifyNeedsReconnect(needsReconnect);
            if (data.stores[0]?.shopDomain) {
              setShopifyDomain(data.stores[0].shopDomain);
            }
            return;
          }

          // Loja única
          // setShopifyNeedsReconnect(!!data.needsReconnect);
          // setShopifyDomain(data.shopDomain || null);
        }
      } catch {
        // silencioso aqui; não deve quebrar dashboard
      }
    };

    // chama uma vez ao montar
    fetchShopifyStoreStatus();
  }, []);

  // Validar menu ativo
  useEffect(() => {
    const activeMenuItem =
      currentMenuItems.find((item) => item.id === activeMenu) ||
      currentSystemMenuItems.find((item) => item.id === activeMenu);
    if (!activeMenuItem) {
      setActiveMenu("dashboard");
      router.push("/dashboard");
    }
  }, [activeMenu, router, currentMenuItems, currentSystemMenuItems]);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setIsLoggingOut(true);

    try {
      await clientSideLogout();
      router.push("/login");
    } catch (error) {
      console.error("Error during logout process:", error);
      alert(
        userLanguage === "PORTUGUESE"
          ? "Ocorreu um erro durante o logout. Por favor, tente novamente."
          : "An error occurred during logout. Please try again.",
      );
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  // Automatizar handleConnect usando link do backend
  const handleShopifyConnect = async () => {
    try {
      setShopifyError(null);
      setIsConnectingShopify(true);

      const currentUrl =
        typeof window !== "undefined" ? window.location.href : undefined;

      if (typeof window !== "undefined") {
        // opcional: marcar que veio de um fluxo de sync
        localStorage.setItem("shopify_redirect_page", "SYNC");
      }

      // Monta a URL da rota de reconnect com returnTo
      const reconnectUrl = `/api/integrations/shopify/reconnect-link${
        currentUrl ? `?returnTo=${encodeURIComponent(currentUrl)}` : ""
      }`;

      // Navegação top-level: o browser faz o GET, recebe o redirect
      // + Set-Cookie e segue para o authorize do Shopify
      window.location.href = reconnectUrl;
    } catch (err: any) {
      console.error("❌ Error connecting to Shopify:", err);
      setShopifyError(
        err.message ||
          (userLanguage === "PORTUGUESE"
            ? "Erro ao conectar ao Shopify"
            : "Error connecting to Shopify"),
      );
      setIsConnectingShopify(false);
    }
  };

  const activeMenuItem =
    currentMenuItems.find((item) => item.id === activeMenu) ||
    currentSystemMenuItems.find((item) => item.id === activeMenu);
  const title = activeMenuItem?.label || "Dashboard";

  if (isLoading) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t.loadingUserData}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center max-w-md p-6 bg-white rounded-lg shadow-lg">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {t.failedToLoad}
          </h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
          >
            {t.tryAgain}
          </button>
          <button
            onClick={() => router.push("/login")}
            className="ml-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition"
          >
            {t.goToLogin}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar
        menuItems={currentMenuItems}
        systemMenuItems={currentSystemMenuItems}
        activeMenu={activeMenu}
        setActiveMenu={(menuId) => {
          setActiveMenu(menuId);
          const newUrl =
            menuId === "dashboard" ? "/dashboard" : `/dashboard?page=${menuId}`;
          router.push(newUrl, undefined);
        }}
        onLogout={handleLogout}
        userName={userName || "User Name"}
        userEmail={userEmail || "user@example.com"}
        userRole={userRole || "VISITOR"}
        userLanguage={userLanguage}
      />

      <main className="flex-1 overflow-auto">
        <Header title={title} />

        {/* NOVO: Controle de Idioma usando o componente LanguageSelector */}
        <div className="absolute top-4 right-4 z-10">
          <LanguageSelector
            mode="server"
            serverLanguage={userLanguage}
            onLanguageUpdated={handleLanguageUpdated}
            onServerError={handleServerError}
            texts={{
              updating: t.languageUpdating,
              loading: t.languageLoading,
              portuguese: t.portuguese,
              english: t.english,
              selectLanguage: t.selectLanguage,
            }}
            showLoading={false}
          />
        </div>

        {/* Banner de reconexão Shopify no topo quando estiver na aba de integrações */}
        {shopifyNeedsReconnect && (
          <div className="mx-6 mt-4 mb-2 rounded-md border border-yellow-300 bg-yellow-50 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-800">
                {t.shopifyReconnectNeeded}
              </p>
              {shopifyDomain && (
                <p className="text-xs text-yellow-700 mt-1">
                  {t.shopifyStore} {shopifyDomain}
                </p>
              )}
              {shopifyError && (
                <p className="text-xs text-red-600 mt-1">{shopifyError}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleShopifyConnect}
              disabled={isConnectingShopify}
              className="ml-4 inline-flex items-center rounded-md bg-yellow-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-white">
                {isConnectingShopify
                  ? t.shopifyConnecting
                  : t.shopifyReconnectButton}
              </span>
            </button>
          </div>
        )}

        <DashboardContent
          hidden={activeMenu !== "dashboard"}
          userLanguage={userLanguage}
        />
        <CreditsContent
          hidden={activeMenu !== "credits"}
          userLanguage={userLanguage}
        />
        <OrdersContent
          hidden={activeMenu !== "orders"}
          userLanguage={userLanguage}
        />
        <TrackingContent
          hidden={activeMenu !== "tracking"}
          userEmail={userEmail}
          userLanguage={userLanguage}
        />
        <ShopifyIntegrationContent
          hidden={activeMenu !== "integrations"}
          userLanguage={userLanguage}
        />
        <ReportsContent
          hidden={activeMenu !== "reports"}
          userLanguage={userLanguage}
        />
        <ConfigurationContent
          hidden={activeMenu !== "settings"}
          userLanguage={userLanguage}
        />
        <UsersManagementContent
          hidden={activeMenu !== "users"}
          userLanguage={userLanguage}
        />
      </main>

      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {t.logoutModalTitle}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                {t.logoutModalMessage}
              </p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={cancelLogout}
                disabled={isLoggingOut}
                className="px-4 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                disabled={isLoggingOut}
                className="px-4 py-2 rounded-md bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoggingOut ? t.loggingOut : t.confirmLogout}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Componente principal que envolve tudo em Suspense
export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen bg-gray-50 items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Carregando dashboard...</p>
          </div>
        </div>
      }
    >
      <DashboardContentInternal />
    </Suspense>
  );
}
