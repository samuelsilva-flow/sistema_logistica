"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Trash2,
  Power,
  RefreshCw,
  AlertCircle,
  Info,
  X,
  Check,
  ShoppingBag,
} from "lucide-react";

import {
  ShopifyStore,
  StoresResponse,
  AddStoreResponse,
} from "@/types/shopify.types";

interface ContentProps {
  hidden: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

// Modal de Confirmação
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

// Tipo para ação pendente no modal
interface PendingAction {
  type: "delete" | "toggle";
  storeId?: number;
  permanent?: boolean;
  storeDomain?: string;
  currentState?: boolean;
}

// Tipo para estado de sincronização sequencial
interface SequentialSyncState {
  isRunning: boolean;
  storesToSync: ShopifyStore[];
  currentIndex: number;
  totalStores: number;
}

const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
  userLanguage = "ENGLISH",
}: ConfirmationModalProps) => {
  if (!isOpen) return null;

  // Traduções para o modal
  const translations = {
    PORTUGUESE: {
      confirm: "Confirmar",
      cancel: "Cancelar",
    },
    ENGLISH: {
      confirm: "Confirm",
      cancel: "Cancel",
    },
  };

  const t = translations[userLanguage];

  const variantStyles = {
    danger: {
      bg: "bg-red-50",
      border: "border-red-200",
      icon: "text-red-600",
      button: "bg-red-600 hover:bg-red-700 text-white",
    },
    warning: {
      bg: "bg-yellow-50",
      border: "border-yellow-200",
      icon: "text-yellow-600",
      button: "bg-yellow-600 hover:bg-yellow-700 text-white",
    },
    info: {
      bg: "bg-blue-50",
      border: "border-blue-200",
      icon: "text-blue-600",
      button: "bg-primary-600 hover:bg-primary-700 text-white",
    },
  };

  const style = variantStyles[variant];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      ></div>

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
          {/* Cabeçalho */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${style.bg}`}>
                <AlertCircle size={24} className={style.icon} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-gray-100 transition"
            >
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          {/* Mensagem */}
          <div className="mb-6">
            <p className="text-gray-600">{message}</p>
          </div>

          {/* Ações */}
          <div className="flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition font-medium"
            >
              {cancelText}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`px-4 py-2 rounded-lg ${style.button} transition font-medium`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Função para validar o formato da URL do Shopify
const validateShopifyDomain = (
  domain: string
): { isValid: boolean; message?: string } => {
  const trimmedDomain = domain.trim();

  if (!trimmedDomain) {
    return {
      isValid: false,
      message: "Please enter your Shopify store domain",
    };
  }

  // Remover protocolo http/https e espaços
  const cleanDomain = trimmedDomain
    .replace(/^(https?:\/\/)?/, "") // Remove protocolo
    .replace(/\/$/, "") // Remove barra no final
    .toLowerCase();

  // Verificar se termina com .myshopify.com
  if (!cleanDomain.endsWith(".myshopify.com")) {
    return {
      isValid: false,
      message:
        "Domain must end with .myshopify.com (e.g., your-store.myshopify.com)",
    };
  }

  // Extrair a parte do nome da loja (antes de .myshopify.com)
  const shopName = cleanDomain.replace(".myshopify.com", "");

  // Validar o nome da loja
  if (shopName.length < 3) {
    return {
      isValid: false,
      message: "Store name must be at least 3 characters long",
    };
  }

  if (shopName.length > 63) {
    return {
      isValid: false,
      message: "Store name cannot exceed 63 characters",
    };
  }

  // Validar caracteres permitidos: letras, números, hífens
  const shopNameRegex = /^[a-z0-9][a-z0-9\-]*[a-z0-9]$/;
  if (!shopNameRegex.test(shopName)) {
    return {
      isValid: false,
      message:
        "Store name can only contain lowercase letters, numbers, and hyphens. Cannot start or end with hyphen.",
    };
  }

  // Não pode ter hífens consecutivos
  if (shopName.includes("--")) {
    return {
      isValid: false,
      message: "Store name cannot contain consecutive hyphens",
    };
  }

  return { isValid: true };
};

// Função para formatar múltiplos domínios Shopify
const formatMultipleShopifyDomains = (input: string): string[] => {
  // Dividir por vírgulas, ponto e vírgula ou novas linhas
  const domains = input
    .split(/[,;\n]/)
    .map((domain: any) => domain.trim())
    .filter((domain) => domain.length > 0);

  return domains.map((domain: any) => {
    // Remover espaços e converter para minúsculas
    let formatted = domain.trim().toLowerCase();

    // Remover protocolo se existir
    formatted = formatted.replace(/^(https?:\/\/)?/, "");

    // Remover barra no final se existir
    formatted = formatted.replace(/\/$/, "");

    // Se não terminar com .myshopify.com, adicionar
    if (!formatted.endsWith(".myshopify.com")) {
      // Se o usuário digitou apenas o nome da loja
      if (!formatted.includes(".")) {
        formatted = `${formatted}.myshopify.com`;
      }
    }

    return formatted;
  });
};

// Função para validar múltiplos domínios Shopify
const validateMultipleShopifyDomains = (
  domains: string[]
): { isValid: boolean; validDomains: string[]; errors: string[] } => {
  const validDomains: string[] = [];
  const errors: string[] = [];

  domains.forEach((domain, index) => {
    const validation = validateShopifyDomain(domain);
    if (validation.isValid) {
      validDomains.push(domain);
    } else {
      errors.push(`Store ${index + 1}: ${validation.message}`);
    }
  });

  return {
    isValid: validDomains.length > 0 && errors.length === 0,
    validDomains,
    errors,
  };
};

// Hook para gerenciar parâmetros de URL
const useURLParams = () => {
  const getParams = () => {
    if (typeof window === "undefined") return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  };

  const setParam = (key: string, value: string) => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    params.set(key, value);

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", newUrl);
  };

  const removeParam = (key: string) => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    params.delete(key);

    const newUrl = params.toString()
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;

    window.history.replaceState({}, "", newUrl);
  };

  const getParam = (key: string) => {
    const params = getParams();
    return params.get(key);
  };

  const clearAllParams = () => {
    if (typeof window === "undefined") return;
    window.history.replaceState({}, "", window.location.pathname);
  };

  return { getParam, setParam, removeParam, clearAllParams, getParams };
};

export function ShopifyIntegrationContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [shopUrl, setShopUrl] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isLoadingStores, setIsLoadingStores] = useState<boolean>(true);
  const [stores, setStores] = useState<ShopifyStore[]>([]);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [selectedStores, setSelectedStores] = useState<number[]>([]);
  const [syncingStoreId, setSyncingStoreId] = useState<number | null>(null);

  // Estados para o fluxo de sincronização sequencial
  const [sequentialSync, setSequentialSync] = useState<SequentialSyncState>({
    isRunning: false,
    storesToSync: [],
    currentIndex: 0,
    totalStores: 0,
  });

  // Estados para o modal de confirmação
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  // Hook para gerenciar parâmetros de URL
  const urlParams = useURLParams();

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Lojas Shopify",
      subtitle: "Gerencie suas lojas Shopify conectadas e sincronize dados",
      addStore: "Adicionar Loja",
      sequentialSyncActive: "⚡ Sincronização Sequencial Ativa",
      progress: "Progresso:",
      of: "de",
      currentStore: "Loja Atual:",
      syncInstructions:
        "Você será redirecionado para o Shopify para autorização. Após aprovar, você voltará aqui automaticamente para continuar com a próxima loja.",
      completed: "✅ Concluído:",
      cancelSync: "Cancelar Sincronização",
      storeAdded: "Loja adicionada com sucesso!",
      allStoresSynced: "Todas as lojas sincronizadas com sucesso!",
      storeActivated: "Loja ativada com sucesso!",
      storeDeactivated: "Loja desativada com sucesso!",
      storeDeleted: "Loja deletada permanentemente com sucesso!",
      storesDeleted: "Loja desativada com sucesso!",
      authError: "Autenticação necessária. Por favor, faça login novamente.",
      storesTotal: "lojas conectadas",
      active: "ativas",
      needsReconnect: "precisam reconectar",
      activeLabel: "Ativa",
      inactiveLabel: "Inativa",
      loadingStores: "Carregando lojas...",
      noStores: "Nenhuma loja conectada ainda",
      noStoresMessage: "Adicione sua primeira loja Shopify para começar",
      addFirstStore: "Adicione Sua Primeira Loja",
      addNewStore: "Adicionar Nova Loja",
      shopifyDomain: "Domínio do Shopify",
      shopifyInfoTitle: "Domínio da Loja Shopify",
      shopifyInfo:
        "Adicione o domínio da sua loja Shopify para começar a gerenciá-la. Após adicionar, use 'Conectar Lojas' para autorizar e sincronizar dados.",
      shopifyFormat: "Formato: sua-loja.myshopify.com",
      storeName: "Nome da Loja",
      enterDomain:
        "Digite seu nome da loja ou domínio completo (ex: minha-loja.myshopify.com)",
      adding: "Adicionando...",
      addStoreBtn: "Adicionar Loja",
      cancel: "Cancelar",
      lastSync: "Última Sincronização:",
      added: "Adicionada:",
      lastError: "Último Erro:",
      synchronize: "Sincronizar esta loja",
      deactivate: "Desativar",
      activate: "Ativar",
      removeStore: "Remover Loja",
      need: "precisa",
      needs: "precisam",
      syncInProgress: "⚡ Sincronização em andamento",
      syncingNow: "Sincronizando Agora",
      never: "Nunca",
      allStoresSyncedMsg: "Todas as lojas sincronizadas com sucesso!",
      syncCancelled: "Sincronização sequencial cancelada pelo usuário",
      invalidDomain: "Formato de domínio Shopify inválido",
      failedToLoad: "Falha ao carregar lojas",
      failedToAdd: "Falha ao adicionar loja",
      failedToUpdate: "Falha ao atualizar loja",
      failedToDelete: "Falha ao deletar loja",
      storeNotFound: "Loja não encontrada",
      failedToStart: "Falha ao iniciar sincronização",
      unexpectedError: "Erro inesperado",
    },
    ENGLISH: {
      title: "Shopify Stores",
      subtitle: "Manage your connected Shopify stores and synchronize data",
      addStore: "Add Store",
      sequentialSyncActive: "⚡ Sequential Sync Active",
      progress: "Progress:",
      of: "of",
      currentStore: "Current Store:",
      syncInstructions:
        "You'll be redirected to Shopify for authorization. After approving, you'll return here automatically to continue with the next store.",
      completed: "✅ Completed:",
      cancelSync: "Cancel Sync",
      storeAdded: "Store added successfully!",
      allStoresSynced: "All stores synchronized successfully!",
      storeActivated: "Store activated successfully!",
      storeDeactivated: "Store deactivated successfully!",
      storeDeleted: "Store permanently deleted successfully!",
      storesDeleted: "Store deactivated successfully!",
      authError: "Authentication required. Please log in again.",
      storesTotal: "stores connected",
      active: "active",
      needsReconnect: "needs reconnect",
      activeLabel: "Active",
      inactiveLabel: "Inactive",
      loadingStores: "Loading stores...",
      noStores: "No stores connected yet",
      noStoresMessage: "Add your first Shopify store to get started",
      addFirstStore: "Add Your First Store",
      addNewStore: "Add New Store",
      shopifyDomain: "Shopify Store Domain",
      shopifyInfoTitle: "Shopify Store Domain",
      shopifyInfo:
        "Add your Shopify store domain to start managing it. After adding, use 'Connect Stores' to authorize and sync data.",
      shopifyFormat: "Format: your-store.myshopify.com",
      storeName: "Store Name",
      enterDomain:
        "Enter your store name or full domain (e.g., my-store.myshopify.com)",
      adding: "Adding...",
      addStoreBtn: "Add Store",
      cancel: "Cancel",
      lastSync: "Last Sync:",
      added: "Added:",
      lastError: "Last Error:",
      synchronize: "Synchronize this store",
      deactivate: "Deactivate",
      activate: "Activate",
      removeStore: "Remove Store",
      need: "needs",
      needs: "need",
      syncInProgress: "⚡ Sync in progress",
      syncingNow: "Syncing Now",
      never: "Never",
      allStoresSyncedMsg: "All stores synchronized successfully!",
      syncCancelled: "Sequential sync cancelled by user",
      invalidDomain: "Invalid Shopify domain format",
      failedToLoad: "Failed to load stores",
      failedToAdd: "Failed to add store",
      failedToUpdate: "Failed to update store",
      failedToDelete: "Failed to delete store",
      storeNotFound: "Store not found",
      failedToStart: "Failed to start synchronization",
      unexpectedError: "Unexpected error",
    },
  };

  const t = translations[userLanguage];
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";

  // Carregar lojas do usuário
  const loadStores = useCallback(async () => {
    try {
      setIsLoadingStores(true);
      setApiError(null);
      setValidationError(null);

      const res = await fetch("/api/shopify/store", {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        throw new Error(`${t.failedToLoad}: ${res.status}`);
      }

      const data: StoresResponse = await res.json();

      if (data.success) {
        setStores(data.stores);
        setSelectedStores([]);
      } else {
        setApiError(data.error || t.failedToLoad);
      }
    } catch (err: any) {
      console.error("❌ Error loading stores:", err);
      setApiError(err.message || t.failedToLoad);
    } finally {
      setIsLoadingStores(false);
    }
  }, [t.failedToLoad]);

  // Adicionar no useEffect principal
  useEffect(() => {
    const initialize = async () => {
      await loadStores();
      checkAndContinueSequentialSync();

      // Verificar se acabou de completar uma sincronização
      const params = new URLSearchParams(window.location.search);
      if (params.get("sync_complete") === "true") {
        setSuccess(t.allStoresSyncedMsg);
        // Remove o parâmetro da URL
        params.delete("sync_complete");
        const newUrl = params.toString()
          ? `${window.location.pathname}?${params.toString()}`
          : window.location.pathname;
        window.history.replaceState({}, "", newUrl);
      }
    };

    initialize();
  }, [loadStores, t.allStoresSyncedMsg]);

  // Função para verificar e continuar sincronização sequencial
  const checkAndContinueSequentialSync = useCallback(async () => {
    // Verifica se há parâmetros de sincronização sequencial na URL
    const isSequentialSync = urlParams.getParam("sequential_sync") === "true";
    const storeIdsParam = urlParams.getParam("store_ids");
    const currentIndexParam = urlParams.getParam("current_index");
    const redirectSource = urlParams.getParam("redirect_source");

    if (isSequentialSync && storeIdsParam && currentIndexParam) {
      try {
        const storeIds = storeIdsParam
          .split(",")
          .map(Number)
          .filter((id) => !isNaN(id));
        const currentIndex = parseInt(currentIndexParam);

        if (storeIds.length > 0 && currentIndex < storeIds.length) {
          // Encontra a store atual
          const currentStore = stores.find(
            (store) => store.id === storeIds[currentIndex]
          );

          if (currentStore) {
            // Verifica se estamos voltando de um redirecionamento do Shopify
            if (redirectSource === "shopify_return") {
              // Remove o parâmetro de redirecionamento
              urlParams.removeParam("redirect_source");

              // Marca que esta store foi processada e avança para a próxima
              await processNextStore(storeIds, currentIndex);
            } else {
              // É um início ou continuação normal, configura o estado
              const activeStores = stores.filter(
                (store) => storeIds.includes(store.id) && store.is_active
              );

              setSequentialSync({
                isRunning: true,
                storesToSync: activeStores,
                currentIndex: currentIndex,
                totalStores: storeIds.length,
              });

              // Inicia a sincronização após um breve delay
              setTimeout(() => {
                startStoreSync(currentStore, storeIds, currentIndex);
              }, 1000);
            }
          } else {
            // Store não encontrada, avança para próxima
            await processNextStore(storeIds, currentIndex);
          }
        } else {
          // Fluxo finalizado
          finishSequentialSync();
        }
      } catch (error) {
        console.error("❌ Error in sequential sync:", error);
        finishSequentialSync();
      }
    }
  }, [stores, urlParams]);

  // Processar próxima store no fluxo
  const processNextStore = async (storeIds: number[], currentIndex: number) => {
    const nextIndex = currentIndex + 1;

    if (nextIndex < storeIds.length) {
      // Atualiza URL com próximo índice
      urlParams.setParam("current_index", nextIndex.toString());
      urlParams.removeParam("redirect_source");

      // Recarrega a página para continuar com próxima store
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } else {
      // Todas as stores foram processadas
      finishSequentialSync();
    }
  };

  // Iniciar sincronização de uma store específica no fluxo sequencial
  const startStoreSync = async (
    store: ShopifyStore,
    storeIds: number[],
    currentIndex: number
  ) => {
    try {
      setIsConnecting(true);
      setSyncingStoreId(store.id);
      setApiError(null);

      // Marcar na URL que estamos iniciando um redirecionamento
      urlParams.setParam("redirect_source", "shopify_start");

      // Chamar a rota de sincronização
      const response = await fetch(
        `/api/shopify/start?shop=${encodeURIComponent(store.shopDomain)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 401) {
        throw new Error(t.authError);
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          (data && (data.error || data.message)) ||
          `${t.failedToStart} (status ${response.status})`;
        throw new Error(message);
      }

      if (!data || !data.redirectUrl) {
        throw new Error(t.unexpectedError);
      }

      // Redireciona para o Shopify
      window.location.href = data.redirectUrl;
    } catch (err: any) {
      console.error("❌ Error synchronizing store:", err);
      setApiError(err.message || t.failedToStart);

      // Se houver erro, continua com a próxima store
      await processNextStore(storeIds, currentIndex);
    } finally {
      setSyncingStoreId(null);
    }
  };

  // Função para finalizar o fluxo sequencial
  const finishSequentialSync = () => {
    setSequentialSync({
      isRunning: false,
      storesToSync: [],
      currentIndex: 0,
      totalStores: 0,
    });

    // Limpa todos os parâmetros da URL
    urlParams.clearAllParams();

    setIsConnecting(false);
    setSuccess(t.allStoresSyncedMsg);

    // Recarrega a lista de stores
    loadStores();
  };

  // Cancelar fluxo sequencial
  const cancelSequentialSync = () => {
    finishSequentialSync();
    setApiError(t.syncCancelled);
  };

  // Função para sincronizar uma loja específica (individual)
  const handleSyncSingleStore = async (storeId: number, shopDomain: string) => {
    try {
      setSyncingStoreId(storeId);
      setApiError(null);

      // Limpar qualquer fluxo sequencial anterior
      if (sequentialSync.isRunning) {
        finishSequentialSync();
      }

      // Marcar que este fluxo veio do dashboard (SYNC)
      if (typeof window !== "undefined") {
        localStorage.setItem("shopify_redirect_page", "SYNC");
      }

      // Chamar a rota específica para sincronizar uma store
      const response = await fetch(
        `/api/shopify/start?shop=${encodeURIComponent(shopDomain)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 401) {
        throw new Error(t.authError);
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          (data && (data.error || data.message)) ||
          `${t.failedToStart} (status ${response.status})`;
        throw new Error(message);
      }

      if (!data || !data.redirectUrl) {
        throw new Error(t.unexpectedError);
      }

      // Redirecionar para a URL do Shopify
      window.location.href = data.redirectUrl;
    } catch (err: any) {
      console.error("❌ Error synchronizing store:", err);
      setApiError(err.message || t.failedToStart);
    } finally {
      setSyncingStoreId(null);
    }
  };

  // Selecionar/deselecionar todas as lojas ativas
  const toggleSelectAllActive = () => {
    const activeStoreIds = stores
      .filter((store) => store.is_active)
      .map((store: any) => store.id);

    if (selectedStores.length === activeStoreIds.length) {
      setSelectedStores([]);
    } else {
      setSelectedStores([...activeStoreIds]);
    }
  };

  // Toggle seleção de uma loja específica
  const toggleStoreSelection = (storeId: number) => {
    setSelectedStores((prev) => {
      if (prev.includes(storeId)) {
        return prev.filter((id) => id !== storeId);
      } else {
        return [...prev, storeId];
      }
    });
  };

  // Validar URL enquanto o usuário digita
  const handleShopUrlChange = (value: string) => {
    setShopUrl(value);

    if (!value.trim()) {
      setValidationError(null);
      return;
    }

    const formatted = formatMultipleShopifyDomains(value)[0];
    const validation = validateShopifyDomain(formatted);

    if (!validation.isValid) {
      setValidationError(validation.message || null);
    } else {
      setValidationError(null);
    }
  };

  // Adicionar loja manualmente
  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();

    const shops = formatMultipleShopifyDomains(shopUrl);
    if (shops.length === 0) {
      setValidationError("Please enter a Shopify store domain");
      return;
    }

    const validation = validateShopifyDomain(shops[0]);
    if (!validation.isValid) {
      setValidationError(validation.message || t.invalidDomain);
      return;
    }

    setApiError(null);
    setValidationError(null);
    setIsConnecting(true);

    try {
      const response = await fetch("/api/shopify/store", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          shopDomain: shops[0],
        }),
      });

      const data: AddStoreResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || t.failedToAdd);
      }

      setSuccess(t.storeAdded);
      setShopUrl("");
      setShowAddForm(false);
      setValidationError(null);

      await loadStores();
    } catch (err: any) {
      console.error("❌ Error adding store:", err);
      setApiError(err.message || t.failedToAdd);
    } finally {
      setIsConnecting(false);
    }
  };

  // Solicitar confirmação para ativar/desativar loja
  const requestToggleStore = (
    storeId: number,
    storeDomain: string,
    isActive: boolean
  ) => {
    setPendingAction({
      type: "toggle",
      storeId,
      storeDomain,
      currentState: isActive,
    });
    setShowConfirmModal(true);
  };

  // Executar ativação/desativação após confirmação
  const handleToggleStore = async (storeId: number, isActive: boolean) => {
    try {
      const response = await fetch(`/api/shopify/store?id=${storeId}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_active: !isActive }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || t.failedToUpdate);
      }

      setSuccess(isActive ? t.storeDeactivated : t.storeActivated);
      await loadStores();
    } catch (err: any) {
      console.error("❌ Error toggling store:", err);
      setApiError(err.message || t.failedToUpdate);
    }
  };

  // Solicitar confirmação para remover loja
  const requestDeleteStore = (
    storeId: number,
    storeDomain: string,
    permanent: boolean = false
  ) => {
    setPendingAction({
      type: "delete",
      storeId,
      permanent,
      storeDomain,
    });
    setShowConfirmModal(true);
  };

  // Executar remoção após confirmação
  const handleDeleteStore = async (
    storeId: number,
    permanent: boolean = false
  ) => {
    try {
      const response = await fetch(
        `/api/shopify/store?id=${storeId}&permanent=${permanent}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || t.failedToDelete);
      }

      setSuccess(permanent ? t.storeDeleted : t.storesDeleted);
      await loadStores();
    } catch (err: any) {
      console.error("❌ Error deleting store:", err);
      setApiError(err.message || t.failedToDelete);
    }
  };

  // Processar ação confirmada
  const handleConfirmAction = () => {
    if (!pendingAction) return;

    switch (pendingAction.type) {
      case "delete":
        if (pendingAction.storeId !== undefined) {
          handleDeleteStore(pendingAction.storeId, pendingAction.permanent);
        }
        break;
      case "toggle":
        if (
          pendingAction.storeId !== undefined &&
          pendingAction.currentState !== undefined
        ) {
          handleToggleStore(pendingAction.storeId, pendingAction.currentState);
        }
        break;
    }

    setPendingAction(null);
  };

  // Renderizar conteúdo do modal baseado na ação pendente
  const renderModalContent = (): {
    title: string;
    message: string;
    variant?: "danger" | "warning" | "info";
    confirmText?: string;
    cancelText?: string;
  } => {
    if (!pendingAction) return { title: "", message: "" };

    switch (pendingAction.type) {
      case "delete":
        const deleteTranslations = {
          PORTUGUESE: {
            title: pendingAction.permanent
              ? "Excluir Loja Permanentemente"
              : "Desativar Loja",
            message: `Tem certeza de que deseja ${
              pendingAction.permanent ? "excluir permanentemente" : "desativar"
            } "${pendingAction.storeDomain}"? ${
              pendingAction.permanent
                ? "Esta ação não pode ser desfeita."
                : "Você pode reativá-la depois."
            }`,
            confirmText: pendingAction.permanent
              ? "Excluir Permanentemente"
              : "Desativar",
          },
          ENGLISH: {
            title: pendingAction.permanent
              ? "Delete Store Permanently"
              : "Deactivate Store",
            message: `Are you sure you want to ${
              pendingAction.permanent ? "permanently delete" : "deactivate"
            } "${pendingAction.storeDomain}"? ${
              pendingAction.permanent
                ? "This action cannot be undone."
                : "You can reactivate it later."
            }`,
            confirmText: pendingAction.permanent
              ? "Delete Permanently"
              : "Deactivate",
          },
        };

        const deleteT = deleteTranslations[userLanguage];
        return {
          title: deleteT.title,
          message: deleteT.message,
          variant: pendingAction.permanent ? "danger" : "warning",
          confirmText: deleteT.confirmText,
          cancelText: t.cancel,
        };

      case "toggle":
        const isActivating = !pendingAction.currentState;
        const toggleTranslations = {
          PORTUGUESE: {
            title: isActivating ? "Ativar Loja" : "Desativar Loja",
            message: `Tem certeza de que deseja ${
              isActivating ? "ativar" : "desativar"
            } "${pendingAction.storeDomain}"? ${
              isActivating
                ? "A loja começará a sincronizar dados."
                : "A loja parará de sincronizar dados."
            }`,
            confirmText: isActivating ? "Ativar" : "Desativar",
          },
          ENGLISH: {
            title: isActivating ? "Activate Store" : "Deactivate Store",
            message: `Are you sure you want to ${
              isActivating ? "activate" : "deactivate"
            } "${pendingAction.storeDomain}"? ${
              isActivating
                ? "The store will start syncing data."
                : "The store will stop syncing data."
            }`,
            confirmText: isActivating ? "Activate" : "Deactivate",
          },
        };

        const toggleT = toggleTranslations[userLanguage];
        return {
          title: toggleT.title,
          message: toggleT.message,
          variant: isActivating ? "info" : "warning",
          confirmText: toggleT.confirmText,
          cancelText: t.cancel,
        };

      default:
        return { title: "", message: "" };
    }
  };

  // Formatar data
  const formatDate = (dateString: string | null) => {
    if (!dateString) return t.never;

    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };

    if (userLanguage === "PORTUGUESE") {
      options.timeZone = "America/Sao_Paulo";
    }

    try {
      return new Date(dateString).toLocaleDateString(locale, options);
    } catch {
      return dateString;
    }
  };

  const modalContent = renderModalContent();

  return (
    <>
      {/* Modal de Confirmação */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setPendingAction(null);
        }}
        onConfirm={handleConfirmAction}
        title={modalContent.title}
        message={modalContent.message}
        confirmText={modalContent.confirmText}
        cancelText={modalContent.cancelText}
        variant={modalContent.variant}
        userLanguage={userLanguage}
      />

      <div
        hidden={hidden}
        className="w-11/12 mx-6 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6 mt-8"
      >
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold">{t.title}</h2>
            <p className="text-sm text-gray-500 mt-1">{t.subtitle}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowAddForm(!showAddForm);
                setShopUrl("");
                setValidationError(null);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-md border border-primary-900 text-primary-900 font-medium hover:bg-primary-50 transition"
            >
              <Plus size={16} />
              {t.addStore}
            </button>
          </div>
        </div>

        {/* Indicador de Progresso do Fluxo Sequencial */}
        {sequentialSync.isRunning && (
          <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <RefreshCw size={20} className="animate-spin text-blue-600" />
                <h3 className="font-medium text-blue-800">
                  {t.sequentialSyncActive}
                </h3>
              </div>
              <button
                onClick={cancelSequentialSync}
                className="text-sm px-3 py-1 bg-white border border-blue-300 text-blue-700 hover:bg-blue-50 rounded-md transition"
              >
                {t.cancelSync}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-blue-700 font-medium">
                    {t.progress} {sequentialSync.currentIndex + 1} {t.of}{" "}
                    {sequentialSync.totalStores} {t.storesTotal}
                  </span>
                  <span className="text-blue-600">
                    {Math.round(
                      ((sequentialSync.currentIndex + 1) /
                        sequentialSync.totalStores) *
                        100
                    )}
                    %
                  </span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${
                        ((sequentialSync.currentIndex + 1) /
                          sequentialSync.totalStores) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
              </div>

              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">
                  {t.currentStore}{" "}
                  {
                    sequentialSync.storesToSync[sequentialSync.currentIndex]
                      ?.shopDomain
                  }
                </p>
                <p className="text-blue-600">{t.syncInstructions}</p>
              </div>

              {sequentialSync.currentIndex > 0 && (
                <div className="text-xs text-blue-600 bg-blue-100 p-2 rounded">
                  {t.completed}{" "}
                  {sequentialSync.storesToSync
                    .slice(0, sequentialSync.currentIndex)
                    .map((store: any) => store.shopDomain)
                    .join(", ")}
                </div>
              )}
            </div>
          </div>
        )}

        {success && (
          <div className="p-3 bg-green-50 text-green-700 rounded-md flex items-center gap-2">
            <Check size={16} />
            {success}
          </div>
        )}

        {apiError && (
          <div className="p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2">
            <AlertCircle size={16} />
            {apiError}
          </div>
        )}

        {/* Formulário para adicionar nova loja */}
        {showAddForm && (
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-md font-medium mb-4">{t.addNewStore}</h3>

            <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-md text-sm flex items-start gap-2">
              <Info size={16} className="mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium mb-1">{t.shopifyInfoTitle}</p>
                <p>{t.shopifyInfo}</p>
                <p className="mt-1 text-xs">{t.shopifyFormat}</p>
              </div>
            </div>

            <div className="space-y-4">
              <form
                onSubmit={handleAddStore}
                className="space-y-4 border-t pt-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t.shopifyDomain}
                  </label>
                  <input
                    type="text"
                    placeholder="your-store.myshopify.com"
                    value={shopUrl}
                    onChange={(e) => handleShopUrlChange(e.target.value)}
                    className={`w-full rounded-md border px-3 py-2 text-sm ${
                      validationError
                        ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                        : "border-gray-300 focus:border-primary-500 focus:ring-primary-200"
                    } focus:ring-2 focus:outline-none transition`}
                    required
                  />
                  <div className="mt-1 text-xs text-gray-500">
                    {t.enterDomain}
                  </div>

                  {validationError && (
                    <div className="mt-1 text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle size={14} />
                      {validationError}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isConnecting || !!validationError}
                    className="px-4 py-2 rounded-md bg-primary-900 text-white font-medium hover:bg-primary-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isConnecting ? `${t.adding}...` : t.addStoreBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setValidationError(null);
                      setApiError(null);
                    }}
                    className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
                  >
                    {t.cancel}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Lista de lojas */}
        <div className="border border-gray-200 rounded-lg">
          {isLoadingStores ? (
            <div className="p-8 text-center text-gray-500">
              <RefreshCw size={24} className="mx-auto mb-3 animate-spin" />
              {t.loadingStores}
            </div>
          ) : stores.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <ShoppingBag size={48} className="mx-auto mb-4 text-gray-300" />
              <p className="mb-2 text-lg font-medium">{t.noStores}</p>
              <p className="text-sm text-gray-500 mb-6">{t.noStoresMessage}</p>
              <button
                onClick={() => setShowAddForm(true)}
                className="px-6 py-2 rounded-md bg-primary-900 text-white font-medium hover:bg-primary-800 transition"
              >
                {t.addFirstStore}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              <div className="p-4 bg-gray-50 flex justify-between items-center">
                <div className="text-sm font-medium text-gray-700">
                  {stores.length} {t.storesTotal} •{" "}
                  {stores.filter((s) => s.is_active).length} {t.active} •{" "}
                  {stores.filter((s) => s.needsReconnect).length}{" "}
                  {stores.filter((s) => s.needsReconnect).length !== 1
                    ? t.needs
                    : t.need}{" "}
                  {t.needsReconnect}
                </div>
                {sequentialSync.isRunning && (
                  <div className="text-sm text-blue-600 font-medium animate-pulse">
                    {t.syncInProgress}
                  </div>
                )}
              </div>

              {stores.map((store: any) => (
                <div
                  key={store.id}
                  className={`p-4 hover:bg-gray-50 transition-colors ${
                    sequentialSync.isRunning &&
                    sequentialSync.storesToSync[sequentialSync.currentIndex]
                      ?.id === store.id
                      ? "bg-blue-50 border-l-4 border-blue-500"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            store.is_active ? "bg-green-500" : "bg-gray-300"
                          }`}
                        />
                        <h3 className="font-medium">{store.shopDomain}</h3>
                        {store.needsReconnect && (
                          <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">
                            {t.needsReconnect}
                          </span>
                        )}
                        {sequentialSync.isRunning &&
                          sequentialSync.storesToSync[
                            sequentialSync.currentIndex
                          ]?.id === store.id && (
                            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full animate-pulse flex items-center gap-1">
                              <RefreshCw size={10} className="animate-spin" />
                              {t.syncingNow}
                            </span>
                          )}
                      </div>

                      <div className="mt-2 text-sm text-gray-500">
                        <div className="flex flex-wrap gap-4">
                          <div>
                            <span className="font-medium">{t.lastSync}</span>{" "}
                            {formatDate(store.lastSyncAt)}
                          </div>
                          <div>
                            <span className="font-medium">{t.added}</span>{" "}
                            {formatDate(store.createdAt)}
                          </div>
                          {store.lastSyncError && (
                            <div className="text-red-600">
                              <span className="font-medium">{t.lastError}</span>{" "}
                              {store.lastSyncError.length > 50
                                ? `${store.lastSyncError.substring(0, 50)}...`
                                : store.lastSyncError}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Botão de Sincronização Individual */}
                      <button
                        onClick={() =>
                          handleSyncSingleStore(store.id, store.shopDomain)
                        }
                        disabled={
                          syncingStoreId !== null ||
                          !store.is_active ||
                          sequentialSync.isRunning
                        }
                        className="p-2 rounded-md text-primary-900 hover:bg-primary-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        title={t.synchronize}
                      >
                        <RefreshCw
                          size={18}
                          className={
                            syncingStoreId === store.id ? "animate-spin" : ""
                          }
                        />
                      </button>

                      <button
                        onClick={() =>
                          requestToggleStore(
                            store.id,
                            store.shopDomain,
                            store.is_active
                          )
                        }
                        disabled={sequentialSync.isRunning}
                        className={`p-2 rounded-md ${
                          store.is_active
                            ? "text-gray-700 hover:bg-gray-100"
                            : "text-green-600 hover:bg-green-50"
                        } disabled:opacity-50 disabled:cursor-not-allowed transition`}
                        title={store.is_active ? t.deactivate : t.activate}
                      >
                        <Power size={18} />
                      </button>

                      <button
                        onClick={() =>
                          requestDeleteStore(store.id, store.shopDomain, true)
                        }
                        disabled={sequentialSync.isRunning}
                        className="p-2 rounded-md text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        title={t.removeStore}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Estatísticas */}
        {stores.length > 0 && (
          <div className="flex justify-between items-center text-sm text-gray-500">
            <div>
              <p>
                {stores.length} {t.storesTotal} •{" "}
                {stores.filter((s) => s.is_active).length} {t.active} •{" "}
                {stores.filter((s) => s.needsReconnect).length}{" "}
                {stores.filter((s) => s.needsReconnect).length !== 1
                  ? t.needs
                  : t.need}{" "}
                {t.needsReconnect}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span>{t.activeLabel}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                  <span>{t.inactiveLabel}</span>
                </div>
              </div>
              {sequentialSync.isRunning && (
                <div className="text-blue-600 font-medium">
                  {t.syncInProgress}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
