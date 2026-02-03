import { MenuItem } from "@/types/menu.types";

// Main navigation menu items
// These items appear in the primary navigation section
export const menuItems: MenuItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "credits", label: "Credits", icon: "💳" },
  { id: "orders", label: "Orders", icon: "📦" },
  { id: "tracking", label: "Tracking", icon: "📍" },
  { id: "integrations", label: "Integrations", icon: "🔗" },
  { id: "reports", label: "Reports", icon: "📈" },
];

// System menu items
// These items appear at the bottom of the sidebar for system-level actions
export const systemMenuItems: MenuItem[] = [
  { id: "settings", label: "System Settings", icon: "⚙️" },
  { id: "users", label: "Users", icon: "👥" },
  // { id: "audit", label: "Audit & Logs", icon: "📋" },
  { id: "logout", label: "Logout", icon: "🚪" },
];

// Versão em português dos itens do menu
export const menuItemsPT: MenuItem[] = [
  { id: "dashboard", label: "Painel", icon: "📊" },
  { id: "credits", label: "Créditos", icon: "💳" },
  { id: "orders", label: "Pedidos", icon: "📦" },
  { id: "tracking", label: "Rastreamento", icon: "📍" },
  { id: "integrations", label: "Integrações", icon: "🔗" },
  { id: "reports", label: "Relatórios", icon: "📈" },
];

export const systemMenuItemsPT: MenuItem[] = [
  { id: "settings", label: "Configurações do Sistema", icon: "⚙️" },
  { id: "users", label: "Usuários", icon: "👥" },
  // { id: "audit", label: "Auditoria & Logs", icon: "📋" },
  { id: "logout", label: "Sair", icon: "🚪" },
];

// Funções para obter os itens do menu baseado no idioma
export function getMenuItems(
  language: "PORTUGUESE" | "ENGLISH" = "ENGLISH"
): MenuItem[] {
  return language === "PORTUGUESE" ? menuItemsPT : menuItems;
}

export function getSystemMenuItems(
  language: "PORTUGUESE" | "ENGLISH" = "ENGLISH"
): MenuItem[] {
  return language === "PORTUGUESE" ? systemMenuItemsPT : systemMenuItems;
}

// Função para obter um item de menu específico por ID
export function getMenuItem(
  id: string,
  language: "PORTUGUESE" | "ENGLISH" = "ENGLISH"
): MenuItem | undefined {
  const items = language === "PORTUGUESE" ? menuItemsPT : menuItems;
  const systemItems =
    language === "PORTUGUESE" ? systemMenuItemsPT : systemMenuItems;

  return (
    items.find((item) => item.id === id) ||
    systemItems.find((item) => item.id === id)
  );
}
