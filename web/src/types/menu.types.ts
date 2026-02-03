// Type definitions for menu items and navigation
export interface MenuItem {
  id: string;
  label: string;
  icon: string;
}

export interface SidebarProps {
  menuItems: MenuItem[];
  systemMenuItems: MenuItem[];
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
  onLogout: () => void;
  userName: string;
  userEmail: string;
  userRole: string;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}
