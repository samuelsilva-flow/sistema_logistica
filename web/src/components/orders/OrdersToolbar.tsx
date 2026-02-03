"use client";

import { useState, useEffect } from "react";
import type { OrderStatusFilter } from "@/types/orders.types";
import SearchIcon from "@mui/icons-material/Search";
import FilterListIcon from "@mui/icons-material/FilterList";
import RefreshIcon from "@mui/icons-material/Refresh";

interface OrdersToolbarProps {
  filter: OrderStatusFilter;
  setFilter: (f: OrderStatusFilter) => void;
  search: string;
  setSearch: (value: string) => void;
  onRefresh?: () => void;
  tabCounts?: {
    all: number;
    pending: number;
    shipped: number;
    delivered: number;
    withTracking: number;
    withoutTracking: number;
  };
  loading?: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

export function OrdersToolbar({
  filter,
  setFilter,
  search,
  setSearch,
  onRefresh,
  tabCounts,
  loading = false,
  userLanguage = "ENGLISH",
}: OrdersToolbarProps) {
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [searchInput, setSearchInput] = useState(search);
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  // Traduções
  const translations = {
    PORTUGUESE: {
      orders: "Pedidos",
      totalOrders: "pedidos totais",
      searchPlaceholder: "Buscar pedidos...",
      refresh: "Atualizar pedidos",
      showFilters: "Mostrar filtros",
      filterBy: "Filtrar por",
      all: "Todos",
      pending: "Pendentes",
      shipped: "Enviados",
      delivered: "Entregues",
      withTracking: "Com Rastreamento",
      withoutTracking: "Sem Rastreamento",
      activeFilter: "Filtro ativo:",
      search: "Busca:",
    },
    ENGLISH: {
      orders: "Orders",
      totalOrders: "total orders",
      searchPlaceholder: "Search orders...",
      refresh: "Refresh orders",
      showFilters: "Show filters",
      filterBy: "Filter by",
      all: "All",
      pending: "Pending",
      shipped: "Shipped",
      delivered: "Delivered",
      withTracking: "With Tracking",
      withoutTracking: "Without Tracking",
      activeFilter: "Active filter:",
      search: "Search:",
    },
  };

  const t = translations[userLanguage];

  // Tab labels traduzidas
  const TAB_LABELS = {
    all: t.all,
    pending: t.pending,
    shipped: t.shipped,
    delivered: t.delivered,
    "with-tracking": t.withTracking,
    "without-tracking": t.withoutTracking,
  };

  // Debounce para a busca
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Atualizar busca quando debouncedSearch mudar
  useEffect(() => {
    if (debouncedSearch !== search) {
      setSearch(debouncedSearch);
    }
  }, [debouncedSearch, setSearch, search]);

  // Valores padrão para tabCounts
  const counts = tabCounts || {
    all: 0,
    pending: 0,
    shipped: 0,
    delivered: 0,
    withTracking: 0,
    withoutTracking: 0,
  };

  const TABS: { id: OrderStatusFilter; label: string; count: number }[] = [
    { id: "all", label: TAB_LABELS.all, count: counts.all },
    { id: "pending", label: TAB_LABELS.pending, count: counts.pending },
    { id: "shipped", label: TAB_LABELS.shipped, count: counts.shipped },
    { id: "delivered", label: TAB_LABELS.delivered, count: counts.delivered },
    {
      id: "with-tracking",
      label: TAB_LABELS["with-tracking"],
      count: counts.withTracking,
    },
    {
      id: "without-tracking",
      label: TAB_LABELS["without-tracking"],
      count: counts.withoutTracking,
    },
  ];

  // Função para limpar busca
  const handleClearSearch = () => {
    setSearchInput("");
    setSearch("");
  };

  // Função para obter cor do contador baseado no filtro ativo
  const getCountColor = (tabId: OrderStatusFilter) => {
    if (filter === tabId) {
      return "bg-blue-100 text-blue-700";
    }
    return "bg-gray-100 text-gray-600";
  };

  // Função para obter cor do texto da tab baseado no filtro ativo
  const getTabTextColor = (tabId: OrderStatusFilter) => {
    if (filter === tabId) {
      return "text-blue-600 border-b-2 border-blue-600";
    }
    return "text-gray-500 hover:text-gray-700";
  };

  return (
    <div className="space-y-4 mb-6">
      {/* Barra superior com busca e ações */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        {/* Título e contagem total */}
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{t.orders}</h2>
            <p className="text-sm text-gray-500">
              {counts.all} {t.totalOrders}
            </p>
          </div>
        </div>

        {/* Controles: Busca e Refresh */}
        <div className="flex items-center gap-3">
          {/* Barra de busca */}
          <div className="relative flex-1 sm:max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <SearchIcon className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchInput && (
              <button
                onClick={handleClearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                <span className="text-gray-400 hover:text-gray-600">✕</span>
              </button>
            )}
          </div>

          {/* Botões de ação */}
          <div className="flex items-center gap-2">
            {/* Botão Refresh */}
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={loading}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                title={t.refresh}
              >
                <RefreshIcon
                  className={`h-5 w-5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            )}

            {/* Botão de filtros mobile (somente em telas pequenas) */}
            <button
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors sm:hidden"
              title={t.showFilters}
            >
              <FilterListIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs - Desktop */}
      <div className="hidden sm:flex items-center gap-2 border-b border-gray-200 pb-2">
        {TABS.map((tab: any) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors relative ${getTabTextColor(
              tab.id
            )}`}
          >
            <span>{tab.label}</span>
            <span
              className={`inline-flex items-center justify-center min-w-6 h-6 text-xs rounded-full px-1 ${getCountColor(
                tab.id
              )}`}
            >
              {tab.count}
            </span>
            {filter === tab.id && (
              <div className="absolute bottom-[-9px] left-0 right-0 h-0.5 bg-blue-600"></div>
            )}
          </button>
        ))}
      </div>

      {/* Tabs - Mobile (expandível) */}
      {showMobileFilters && (
        <div className="sm:hidden bg-gray-50 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-900">{t.filterBy}</h3>
            <button
              onClick={() => setShowMobileFilters(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
          {TABS.map((tab: any) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setShowMobileFilters(false);
              }}
              className={`flex items-center justify-between w-full px-3 py-2 text-sm rounded-lg transition-colors ${
                filter === tab.id
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`inline-flex items-center justify-center min-w-6 h-6 text-xs rounded-full px-1 ${
                  filter === tab.id
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Filtro ativo atual */}
      {filter !== "all" && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-600">{t.activeFilter}</span>
          <div className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full">
            <span>{TABS.find((t) => t.id === filter)?.label}</span>
            <button
              onClick={() => setFilter("all")}
              className="text-blue-500 hover:text-blue-700"
            >
              ✕
            </button>
          </div>
          {search && (
            <div className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full">
              <span>
                {t.search} "{search}"
              </span>
              <button
                onClick={handleClearSearch}
                className="text-blue-500 hover:text-blue-700"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
