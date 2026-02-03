import Image from "next/image";
import { useAnimatedIndicator } from "@/hooks/useAnimatedIndicator";
import { SidebarProps } from "@/types/menu.types";
import { useState, useEffect } from "react";
import { getSidebarImagePath } from "@/utils/image-utils";

// Tipo para as traduções
type TranslationKeys = {
  dashboardSubtitle: string;
  failedToLoadLogo: string;
  mainNavigation: string;
  userInfo: string;
};

type Translations = {
  PORTUGUESE: TranslationKeys;
  ENGLISH: TranslationKeys;
};

/**
 * Sidebar Component
 * Painel de navegação esquerdo correspondendo ao design exato do mockup
 *
 * Especificações de design:
 * - Largura: 176px (w-44)
 * - Fundo: Branco (#FFFFFF)
 * - Borda: Borda direita cinza claro
 * - Logo: Círculo azul escuro com ícone de águia branca
 * - Item selecionado: Fundo azul claro (#EBF5FF)
 * - Cores do texto: Cinza-600 padrão, Azul-500 selecionado
 */
export function Sidebar({
  menuItems,
  systemMenuItems,
  activeMenu,
  setActiveMenu,
  onLogout,
  userName,
  userEmail,
  userRole,
  userLanguage = "ENGLISH",
}: SidebarProps) {
  const { indicatorStyle, menuRefs } = useAnimatedIndicator(activeMenu);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Traduções - corrigindo o tipo para dashboardSubtitle ser string
  const translations: Translations = {
    PORTUGUESE: {
      dashboardSubtitle: `Painel (${userRole})`,
      failedToLoadLogo: "Falha ao carregar logo",
      mainNavigation: "Navegação principal",
      userInfo: "Info. do usuário",
    },
    ENGLISH: {
      dashboardSubtitle: `Dashboard (${userRole})`,
      failedToLoadLogo: "Failed to load logo",
      mainNavigation: "Main navigation",
      userInfo: "User info",
    },
  };

  // Função para obter tradução com tipo seguro
  const getTranslation = <K extends keyof TranslationKeys>(key: K): string => {
    const lang = userLanguage;
    return translations[lang][key];
  };

  useEffect(() => {
    async function fetchImage() {
      try {
        setLoading(true);
        setError(null);
        // Carregar a imagem da sidebar com a chave específica
        const path = await getSidebarImagePath();
        setImagePath(path);
      } catch (err) {
        console.error("Erro ao carregar imagem da sidebar:", err);
        setError(getTranslation("failedToLoadLogo"));
        // Fallback para imagem padrão
        setImagePath("/logo-sidebar.png");
      } finally {
        setLoading(false);
      }
    }

    fetchImage();
  }, [userLanguage, userRole]); // Adicionei userRole às dependências

  // Filtrar menu items baseado no papel do usuário
  const filteredMenuItems = menuItems.filter((item) => {
    // Menu principal não deve aparecer para ADMIN
    return userRole !== "ADMIN";
  });

  // Filtrar system menu items baseado no papel do usuário
  const filteredSystemMenuItems = systemMenuItems.filter((item) => {
    // System Settings e Audit & Logs apenas para ADMIN
    if (item.id !== "logout") {
      return userRole === "ADMIN";
    }
    // Logout deve aparecer para ambos
    if (item.id === "logout") {
      return true;
    }
    return false;
  });

  // Loading state para a sidebar
  if (loading) {
    return (
      <nav
        className="w-44 bg-white border-r border-gray-200 flex flex-col h-screen"
        aria-label={getTranslation("mainNavigation")}
      >
        {/* Seção do Logo - Esqueleto */}
        <div className="px-4 pt-6 pb-8 border-b border-gray-100">
          <div className="flex items-center justify-center w-14 h-14 bg-gray-200 rounded-full mx-auto mb-2 animate-pulse">
            <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
          </div>
          <div className="h-3 bg-gray-200 rounded w-20 mx-auto animate-pulse"></div>
        </div>

        {/* Seção do Menu - Esqueleto */}
        {userRole !== "ADMIN" && (
          <div className="flex-1 px-4 py-6">
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i: any) => (
                <div
                  key={i}
                  className="h-8 bg-gray-200 rounded-lg animate-pulse"
                ></div>
              ))}
            </div>
          </div>
        )}

        {/* Seção do Menu do Sistema - Esqueleto */}
        <div className="px-4 py-4 border-t border-gray-100">
          <div className="space-y-3 mb-4">
            {[1, 2].map((i: any) => (
              <div
                key={i}
                className="h-8 bg-gray-200 rounded-lg animate-pulse"
              ></div>
            ))}
          </div>
          <div className="px-4 pt-4 pb-4 border-t border-gray-100">
            <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse"></div>
            <div className="h-3 bg-gray-200 rounded w-32 animate-pulse"></div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav
      className="w-44 bg-white border-r border-gray-200 flex flex-col h-screen"
      aria-label={getTranslation("mainNavigation")}
    >
      {/* Seção do Logo */}
      <div className="px-4 pt-6 pb-8 border-b border-gray-100">
        {/* Círculo do logo com ícone de águia */}
        <div className="flex items-center justify-center w-14 h-14 bg-primary-900 rounded-full mx-auto mb-2">
          {imagePath && !error ? (
            <Image
              src={imagePath}
              alt="Logo - Sidebar"
              width={134}
              height={134}
              className="object-contain"
              priority
              onError={() => {
                console.error(
                  "Falha ao carregar imagem da sidebar, usando fallback"
                );
                setImagePath("/logo-sidebar.png");
              }}
            />
          ) : (
            <div className="flex items-center justify-center w-full h-full">
              <svg
                className="w-8 h-8 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
            </div>
          )}
        </div>
        {/* Subtítulo */}
        <p className="text-xs text-gray-400 text-center font-normal">
          {getTranslation("dashboardSubtitle")}
        </p>
        {error && (
          <p className="text-xs text-red-500 text-center mt-1">{error}</p>
        )}
      </div>

      {/* Menu de Navegação Principal - Só aparece para SELLER */}
      {userRole !== "ADMIN" && (
        <div className="flex-1 px-4 py-6 relative overflow-y-auto">
          {/* Indicador animado de seleção */}
          <div
            className="absolute left-4 right-4 bg-primary-50 rounded-lg transition-all duration-300 ease-out"
            style={indicatorStyle}
            aria-hidden="true"
          />

          {/* Lista de Itens do Menu */}
          <ul className="space-y-1 relative z-10">
            {filteredMenuItems.map((item: any) => (
              <li
                key={item.id}
                ref={(el) => {
                  if (el) {
                    menuRefs.current[item.id] = el;
                  }
                }}
              >
                <button
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-lg transition-colors duration-150 text-sm font-normal ${
                    activeMenu === item.id
                      ? "text-primary-600 font-medium"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                  aria-current={activeMenu === item.id ? "page" : undefined}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Seção do Menu do Sistema */}
      <div className="px-4 py-4 border-t border-gray-100">
        <ul className="space-y-1 mb-4">
          {filteredSystemMenuItems.map((item: any) => (
            <li key={item.id}>
              <button
                onClick={() => {
                  if (item.id === "logout") {
                    onLogout();
                  } else {
                    setActiveMenu(item.id);
                  }
                }}
                className="w-full text-left px-4 py-2.5 rounded-lg text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors duration-150 font-normal"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        {/* Seção de Informações do Usuário */}
        <div className="px-4 pt-4 pb-4 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-900 uppercase tracking-wide">
            {getTranslation("userInfo")}
          </p>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{userEmail}</p>
        </div>
      </div>
    </nav>
  );
}
