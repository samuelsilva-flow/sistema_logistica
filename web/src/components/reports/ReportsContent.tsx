"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ReportsApiResponse,
  ReportFilters,
  SalesReport,
  CustomerReport,
  ProductReport,
  TrackingReport,
} from "@/types/reports.types";
import {
  BarChart3,
  Users,
  Package,
  TrendingUp,
  Download,
  Calendar,
  Filter,
  RefreshCw,
  PieChart,
  DollarSign,
} from "lucide-react";

interface ContentProps {
  hidden: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

export function ReportsContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [filters, setFilters] = useState<ReportFilters>({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // 30 dias atrás
    endDate: new Date().toISOString().split("T")[0],
    groupBy: "month",
  });
  const [reportType, setReportType] = useState<string>("sales");
  const [reportData, setReportData] = useState<ReportsApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const [chartType, setChartType] = useState<"bar" | "pie">("bar");

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Relatórios & Análises",
      subtitle: "Insights baseados em dados para seu negócio de logística",
      exportCSV: "Exportar CSV",
      exporting: "Exportando...",
      refresh: "Atualizar",
      reportType: "Tipo de Relatório",
      salesReport: "Relatório de Vendas",
      customerReport: "Relatório de Clientes",
      productReport: "Relatório de Produtos",
      trackingReport: "Relatório de Rastreamento",
      salesDescription: "Tendências de receita e pedidos",
      customersDescription: "Comportamento e valor do cliente",
      productsDescription: "Produtos mais vendidos",
      trackingDescription: "Desempenho de entrega",
      filtersTitle: "Filtros & Período",
      startDate: "Data Inicial",
      endDate: "Data Final",
      groupBy: "Agrupar por",
      groupByDay: "Diário",
      groupByWeek: "Semanal",
      groupByMonth: "Mensal",
      groupByYear: "Anual",
      applyFilters: "Aplicar Filtros",
      showingData: "Mostrando dados de",
      to: "até",
      groupedBy: "agrupados por",
      totalRevenue: "Receita Total",
      totalOrders: "Total de Pedidos",
      totalCustomers: "Total de Clientes",
      avgOrderValue: "Valor Médio do Pedido",
      deliveryRate: "Taxa de Entrega",
      revenueDesc: "Receita total de vendas",
      ordersDesc: "Número de pedidos",
      customersDesc: "Clientes únicos",
      avgOrderDesc: "Tamanho médio do pedido",
      deliveryDesc: "Entregas bem-sucedidas",
      period: "Período",
      orders: "Pedidos",
      revenue: "Receita",
      avgOrder: "Méd. Pedido",
      growth: "Crescimento",
      visualization: "Visualização",
      barChart: "Gráfico de Barras",
      pieChart: "Gráfico de Pizza",
      customer: "Cliente",
      customers: "Clientes",
      email: "E-mail",
      totalSpent: "Total Gasto",
      firstOrder: "Primeiro Pedido",
      lastOrder: "Último Pedido",
      showingTop: "Mostrando top",
      outOf: "de",
      bestSeller: "Mais Vendido",
      highestRevenue: "Maior Receita",
      totalProducts: "Total de Produtos",
      avgPrice: "Preço Médio",
      uniqueSKUs: "SKUs únicos",
      acrossAllProducts: "Em todos os produtos",
      product: "Produto",
      products: "Produtos",
      sku: "SKU",
      category: "Categoria",
      unitsSold: "Unidades Vendidas",
      performance: "Desempenho",
      delivered: "Entregues",
      inTransit: "Em Trânsito",
      exceptions: "Exceções",
      avgDeliveryTime: "Tempo Médio de Entrega",
      activeShipments: "Envios ativos",
      issuesDetected: "Problemas detectados",
      forDeliveredShipments: "Para envios entregues",
      trackingCode: "Código de Rastreio",
      carrier: "Transportadora",
      status: "Status",
      shipped: "Enviado",
      deliveryDays: "Dias para Entrega",
      shipments: "envios",
      generatingReport: "Gerando relatório...",
      pleaseWait: "Por favor, aguarde enquanto processamos seus dados",
      errorLoading: "Erro ao Carregar Relatório",
      tryAgain: "Tentar novamente",
      noDataFound: "Nenhum Dado Encontrado",
      noRecords:
        "Não há registros para o tipo de relatório e período selecionados.",
      tryLastDays: "Tentar Últimos 90 Dias",
      loadingReports: "Carregando relatórios...",
      failedToLoad: "Falha ao carregar relatórios",
      days: "dias",
      showing: "Mostrando",
      percentage: "%",
      na: "N/A",
    },
    ENGLISH: {
      title: "Reports & Analytics",
      subtitle: "Data-driven insights for your logistics business",
      exportCSV: "Export CSV",
      exporting: "Exporting...",
      refresh: "Refresh",
      reportType: "Report Type",
      salesReport: "Sales Report",
      customerReport: "Customer Report",
      productReport: "Product Report",
      trackingReport: "Tracking Report",
      salesDescription: "Revenue and order trends",
      customersDescription: "Customer behavior and value",
      productsDescription: "Best selling products",
      trackingDescription: "Delivery performance",
      filtersTitle: "Filters & Date Range",
      startDate: "Start Date",
      endDate: "End Date",
      groupBy: "Group By",
      groupByDay: "Daily",
      groupByWeek: "Weekly",
      groupByMonth: "Monthly",
      groupByYear: "Yearly",
      applyFilters: "Apply Filters",
      showingData: "Showing data from",
      to: "to",
      groupedBy: "grouped by",
      totalRevenue: "Total Revenue",
      totalOrders: "Total Orders",
      totalCustomers: "Total Customers",
      avgOrderValue: "Avg. Order Value",
      deliveryRate: "Delivery Rate",
      revenueDesc: "Total sales revenue",
      ordersDesc: "Number of orders",
      customersDesc: "Unique customers",
      avgOrderDesc: "Average order size",
      deliveryDesc: "Successful deliveries",
      period: "Period",
      orders: "Orders",
      revenue: "Revenue",
      avgOrder: "Avg. Order",
      growth: "Growth",
      visualization: "Visualization",
      barChart: "Bar Chart",
      pieChart: "Pie Chart",
      customer: "Customer",
      customers: "Customers",
      email: "Email",
      totalSpent: "Total Spent",
      firstOrder: "First Order",
      lastOrder: "Last Order",
      showingTop: "Showing top",
      outOf: "out of",
      bestSeller: "Best Seller",
      highestRevenue: "Highest Revenue",
      totalProducts: "Total Products",
      avgPrice: "Avg. Price",
      uniqueSKUs: "Unique SKUs",
      acrossAllProducts: "Across all products",
      product: "Product",
      products: "Products",
      sku: "SKU",
      category: "Category",
      unitsSold: "Units Sold",
      performance: "Performance",
      delivered: "Delivered",
      inTransit: "In Transit",
      exceptions: "Exceptions",
      avgDeliveryTime: "Avg. Delivery Time",
      activeShipments: "Active shipments",
      issuesDetected: "Issues detected",
      forDeliveredShipments: "For delivered shipments",
      trackingCode: "Tracking Code",
      carrier: "Carrier",
      status: "Status",
      shipped: "Shipped",
      deliveryDays: "Delivery Days",
      shipments: "shipments",
      generatingReport: "Generating report...",
      pleaseWait: "Please wait while we process your data",
      errorLoading: "Error Loading Report",
      tryAgain: "Try again",
      noDataFound: "No Data Found",
      noRecords:
        "There are no records for the selected report type and date range.",
      tryLastDays: "Try Last 90 Days",
      loadingReports: "Loading reports...",
      failedToLoad: "Failed to load reports",
      days: "days",
      showing: "Showing",
      percentage: "%",
      na: "N/A",
    },
  };

  const t = translations[userLanguage];
  const locale = userLanguage === "PORTUGUESE" ? "pt-BR" : "en-US";
  const currencyCode = userLanguage === "PORTUGUESE" ? "BRL" : "USD";
  const currencySymbol = userLanguage === "PORTUGUESE" ? "R$" : "$";

  // Tipos de relatório disponíveis
  const reportTypes = [
    {
      id: "sales",
      label: t.salesReport,
      icon: <BarChart3 className="h-4 w-4" />,
      description: t.salesDescription,
      hasChart: true,
    },
    {
      id: "customers",
      label: t.customerReport,
      icon: <Users className="h-4 w-4" />,
      description: t.customersDescription,
      hasChart: false,
    },
    {
      id: "products",
      label: t.productReport,
      icon: <Package className="h-4 w-4" />,
      description: t.productsDescription,
      hasChart: false,
    },
    {
      id: "tracking",
      label: t.trackingReport,
      icon: <TrendingUp className="h-4 w-4" />,
      description: t.trackingDescription,
      hasChart: false,
    },
  ];

  // Carregar relatórios
  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        startDate: filters.startDate,
        endDate: filters.endDate,
        type: reportType,
        groupBy: filters.groupBy || "month",
      });

      const response = await fetch(`/api/reports?${params.toString()}`, {
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }

      const data: ReportsApiResponse = await response.json();

      if (data.success) {
        setReportData(data);
      } else {
        throw new Error(t.failedToLoad);
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
      setError(error instanceof Error ? error.message : t.failedToLoad);
      setReportData(null);
    } finally {
      setLoading(false);
    }
  }, [filters, reportType, t.failedToLoad]);

  // Carregar relatórios inicialmente e quando filtros mudarem
  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Exportar relatório
  const handleExport = async () => {
    setExporting(true);
    try {
      if (!reportData) {
        throw new Error("No data to export");
      }

      let csvContent = "data:text/csv;charset=utf-8,";
      let filename = `${reportType}_report_${
        new Date().toISOString().split("T")[0]
      }.csv`;

      switch (reportType) {
        case "sales":
          csvContent +=
            t.period +
            "," +
            t.orders +
            "," +
            t.revenue +
            "," +
            t.avgOrder +
            "\n";
          reportData.data.salesReport?.forEach((item: SalesReport) => {
            csvContent += `${item.period},${item.totalOrders},${item.totalRevenue},${item.averageOrderValue}\n`;
          });
          break;
        case "customers":
          csvContent +=
            t.customer +
            "," +
            t.email +
            "," +
            t.orders +
            "," +
            t.totalSpent +
            "," +
            t.avgOrder +
            "," +
            t.firstOrder +
            "," +
            t.lastOrder +
            "\n";
          reportData.data.customerReport?.forEach((item: CustomerReport) => {
            csvContent += `"${item.name}",${item.email},${item.totalOrders},${item.totalSpent},${item.averageOrderValue},${item.firstOrderDate},${item.lastOrderDate}\n`;
          });
          break;
        case "products":
          csvContent +=
            t.product +
            "," +
            t.sku +
            "," +
            t.category +
            "," +
            t.unitsSold +
            "," +
            t.revenue +
            "," +
            t.avgPrice +
            "\n";
          reportData.data.productReport?.forEach((item: ProductReport) => {
            csvContent += `"${item.name}",${item.sku},${
              item.category || t.na
            },${item.totalSold},${item.totalRevenue},${item.averagePrice}\n`;
          });
          break;
        case "tracking":
          csvContent +=
            t.trackingCode +
            "," +
            t.carrier +
            "," +
            t.status +
            "," +
            t.orders +
            "," +
            t.customer +
            "," +
            t.shipped +
            "," +
            t.deliveryDays +
            "\n";
          reportData.data.trackingReport?.forEach((item: TrackingReport) => {
            csvContent += `${item.code},${item.carrier},${item.status},${
              item.orderId
            },"${item.customerName}",${item.shippedAt},${
              item.deliveryTimeDays || t.na
            }\n`;
          });
          break;
      }

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Export error:", error);
      alert("Failed to export report");
    } finally {
      setExporting(false);
    }
  };

  // Formatar moeda
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
    }).format(value);
  };

  // Formatar data
  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "short",
      day: "numeric",
    };

    if (userLanguage === "PORTUGUESE") {
      options.timeZone = "America/Sao_Paulo";
    }

    return new Date(dateString).toLocaleDateString(locale, options);
  };

  // Formatar período baseado no agrupamento
  const formatPeriod = (period: string) => {
    let long = false;
    if (filters.groupBy === "month") {
      console.log("period received: ", period);

      // Tenta detectar o formato do período
      // Formato 1: "January 2026" (nome completo do mês em inglês)
      // Formato 2: "2026-01" (formato ano-mês)
      // Formato 3: "Jan 2026" (abreviação do mês)

      // Lista de meses em inglês completo
      const englishMonthsFull = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ];

      // Lista de meses em inglês abreviado
      const englishMonthsShort = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];

      // Lista de meses em português completo
      const portugueseMonthsFull = [
        "Janeiro",
        "Fevereiro",
        "Março",
        "Abril",
        "Maio",
        "Junho",
        "Julho",
        "Agosto",
        "Setembro",
        "Outubro",
        "Novembro",
        "Dezembro",
      ];

      // Lista de meses em português abreviado
      const portugueseMonthsShort =
        userLanguage === "PORTUGUESE"
          ? [
              "Jan",
              "Fev",
              "Mar",
              "Abr",
              "Mai",
              "Jun",
              "Jul",
              "Ago",
              "Set",
              "Out",
              "Nov",
              "Dez",
            ]
          : [
              "Jan",
              "Feb",
              "Mar",
              "Apr",
              "May",
              "Jun",
              "Jul",
              "Aug",
              "Sep",
              "Oct",
              "Nov",
              "Dec",
            ];

      let monthNumber: number | null = null;
      let year: string | null = null;

      // Tentativa 1: Formato "January 2026"
      for (let i = 0; i < englishMonthsFull.length; i++) {
        if (period.includes(englishMonthsFull[i])) {
          long = true;
          monthNumber = i + 1;
          year = period.replace(englishMonthsFull[i], "").trim();
          break;
        }
      }

      // Tentativa 2: Formato "Jan 2026"
      if (monthNumber === null) {
        for (let i = 0; i < englishMonthsShort.length; i++) {
          if (period.includes(englishMonthsShort[i])) {
            monthNumber = i + 1;
            year = period.replace(englishMonthsShort[i], "").trim();
            break;
          }
        }
      }

      // Tentativa 3: Formato "2026-01"
      if (monthNumber === null && period.includes("-")) {
        const parts = period.split("-");
        if (parts.length === 2) {
          year = parts[0];
          monthNumber = parseInt(parts[1]);
        }
      }

      // Tentativa 4: Formato "Janeiro 2026" (português)
      if (monthNumber === null && userLanguage === "PORTUGUESE") {
        for (let i = 0; i < portugueseMonthsFull.length; i++) {
          if (period.includes(portugueseMonthsFull[i])) {
            long = true;
            monthNumber = i + 1;
            year = period.replace(portugueseMonthsFull[i], "").trim();
            break;
          }
        }
      }

      // Se encontrou mês e ano, formata de acordo com o idioma
      if (
        monthNumber !== null &&
        year !== null &&
        monthNumber >= 1 &&
        monthNumber <= 12
      ) {
        const monthIndex = monthNumber - 1;

        if (userLanguage === "PORTUGUESE") {
          if (long) {
            // Retorna formato em português: "Janeiro 2026"
            return `${portugueseMonthsFull[monthIndex]} ${year}`;
          }
          // Retorna formato em português: "Jan 2026"
          return `${portugueseMonthsShort[monthIndex]} ${year}`;
        } else {
          if (long) {
            // Retorna formato em inglês: "January 2026"
            return `${englishMonthsFull[monthIndex]} ${year}`;
          }
          // Retorna formato em inglês: "Jan 2026"
          return `${englishMonthsShort[monthIndex]} ${year}`;
        }
      }

      // Se não conseguiu parsear, retorna o período original
      console.warn("Could not parse period:", period);
      return period;
    }

    // Para outros agrupamentos (day, week, year), retorna o período original
    return period;
  };

  // Renderizar relatório baseado no tipo
  const renderReportContent = () => {
    if (!reportData) return null;

    const currentReportType = reportTypes.find((t) => t.id === reportType);
    const hasChart = currentReportType?.hasChart;

    switch (reportType) {
      case "sales":
        return renderSalesReport(hasChart);
      case "customers":
        return renderCustomerReport();
      case "products":
        return renderProductReport();
      case "tracking":
        return renderTrackingReport();
      default:
        return null;
    }
  };

  // Relatório de vendas
  const renderSalesReport = (showChart: boolean = true) => {
    const salesData = reportData?.data.salesReport || [];

    return (
      <div className="space-y-6">
        {/* Tabela de dados */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.period}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.orders}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.revenue}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.avgOrder}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.growth}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {salesData.map((item: SalesReport, index: number) => {
                // Calcular crescimento em relação ao período anterior
                let growth = null;
                if (index > 0) {
                  const prevRevenue = salesData[index - 1].totalRevenue;
                  growth =
                    prevRevenue > 0
                      ? ((item.totalRevenue - prevRevenue) / prevRevenue) * 100
                      : 100;
                }

                return (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">
                        {formatPeriod(item.period)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <span className="mr-2">{item.totalOrders}</span>
                        <div className="h-2 w-16 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500"
                            style={{
                              width: `${Math.min(
                                100,
                                (item.totalOrders /
                                  Math.max(
                                    ...salesData.map((d: any) => d.totalOrders)
                                  )) *
                                  100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {formatCurrency(item.totalRevenue)}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(item.averageOrderValue)}
                    </td>
                    <td className="px-4 py-3">
                      {growth !== null ? (
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            growth > 0
                              ? "bg-green-100 text-green-800"
                              : growth < 0
                              ? "bg-red-100 text-red-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {growth > 0 ? "↑" : growth < 0 ? "↓" : "→"}
                          {Math.abs(growth).toFixed(1)}
                          {t.percentage}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Relatório de clientes
  const renderCustomerReport = () => {
    const customerData = reportData?.data.customerReport || [];

    return (
      <div className="space-y-6">
        {/* Top customers card */}
        {customerData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {customerData
              .slice(0, 3)
              .map((customer: CustomerReport, index: number) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center mb-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                      {customer.name.charAt(0)}
                    </div>
                    <div className="ml-3">
                      <div className="font-medium text-gray-900">
                        {customer.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {customer.email}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <div className="text-gray-500">{t.orders}</div>
                      <div className="font-semibold">
                        {customer.totalOrders}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500">{t.totalSpent}</div>
                      <div className="font-semibold">
                        {formatCurrency(customer.totalSpent)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Tabela completa */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.customer}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.email}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.orders}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.totalSpent}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.avgOrder}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.firstOrder}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.lastOrder}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {customerData
                .slice(0, 20)
                .map((customer: CustomerReport, index: number) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{customer.name}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {customer.email}
                    </td>
                    <td className="px-4 py-3">{customer.totalOrders}</td>
                    <td className="px-4 py-3 font-medium">
                      {formatCurrency(customer.totalSpent)}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(customer.averageOrderValue)}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {formatDate(customer.firstOrderDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {formatDate(customer.lastOrderDate)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {customerData.length > 20 && (
            <div className="bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">
              {t.showingTop} 20 {t.customers.toLowerCase()} {t.outOf}{" "}
              {customerData.length}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Relatório de produtos
  const renderProductReport = () => {
    const productData = reportData?.data.productReport || [];

    return (
      <div className="space-y-6">
        {/* Top products summary */}
        {productData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="text-xs text-gray-500 mb-1">{t.bestSeller}</div>
              <div className="font-semibold text-gray-900 truncate">
                {productData[0]?.name || "—"}
              </div>
              <div className="text-xs text-gray-500">
                {productData[0]?.totalSold || 0} {t.unitsSold.toLowerCase()}
              </div>
            </div>
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="text-xs text-gray-500 mb-1">
                {t.highestRevenue}
              </div>
              <div className="font-semibold text-gray-900 truncate">
                {productData.sort((a, b) => b.totalRevenue - a.totalRevenue)[0]
                  ?.name || "—"}
              </div>
              <div className="text-xs text-gray-500">
                {formatCurrency(
                  productData.sort((a, b) => b.totalRevenue - a.totalRevenue)[0]
                    ?.totalRevenue || 0
                )}
              </div>
            </div>
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="text-xs text-gray-500 mb-1">
                {t.totalProducts}
              </div>
              <div className="font-semibold text-gray-900">
                {productData.length}
              </div>
              <div className="text-xs text-gray-500">{t.uniqueSKUs}</div>
            </div>
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="text-xs text-gray-500 mb-1">{t.avgPrice}</div>
              <div className="font-semibold text-gray-900">
                {productData.length > 0
                  ? formatCurrency(
                      productData.reduce((sum, p) => sum + p.averagePrice, 0) /
                        productData.length
                    )
                  : "—"}
              </div>
              <div className="text-xs text-gray-500">{t.acrossAllProducts}</div>
            </div>
          </div>
        )}

        {/* Tabela completa */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.product}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.sku}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.category}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.unitsSold}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.revenue}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.avgPrice}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.performance}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {productData
                .slice(0, 20)
                .map((product: ProductReport, index: number) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{product.name}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-mono">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                          product.category
                            ? "bg-gray-100 text-gray-800"
                            : "bg-gray-50 text-gray-500"
                        }`}
                      >
                        {product.category || t.na}
                      </span>
                    </td>
                    <td className="px-4 py-3">{product.totalSold}</td>
                    <td className="px-4 py-3 font-medium">
                      {formatCurrency(product.totalRevenue)}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(product.averagePrice)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-2 w-16 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{
                            width: `${Math.min(
                              100,
                              (product.totalRevenue /
                                Math.max(
                                  ...productData.map((p: any) => p.totalRevenue)
                                )) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {productData.length > 20 && (
            <div className="bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">
              {t.showingTop} 20 {t.products.toLowerCase()} {t.outOf}{" "}
              {productData.length}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Relatório de rastreamento
  const renderTrackingReport = () => {
    const trackingData = reportData?.data.trackingReport || [];

    // Calcular estatísticas
    const delivered = trackingData.filter(
      (t) => t.status === "DELIVERED"
    ).length;
    const inTransit = trackingData.filter(
      (t) => t.status === "IN_TRANSIT"
    ).length;
    const exceptions = trackingData.filter(
      (t) => t.status === "EXCEPTION"
    ).length;
    const avgDeliveryDays =
      trackingData
        .filter((t) => t.deliveryTimeDays !== null)
        .reduce((sum, t) => sum + (t.deliveryTimeDays || 0), 0) / delivered ||
      0;

    // Traduzir status
    const translateStatus = (status: string) => {
      if (userLanguage === "PORTUGUESE") {
        const statusMap: Record<string, string> = {
          DELIVERED: "ENTREGUE",
          IN_TRANSIT: "EM TRÂNSITO",
          EXCEPTION: "EXCEÇÃO",
          PENDING: "PENDENTE",
        };
        return statusMap[status] || status;
      }
      return status.replace("_", " ");
    };

    return (
      <div className="space-y-6">
        {/* Status summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">{t.delivered}</div>
            <div className="font-semibold text-green-600">{delivered}</div>
            <div className="text-xs text-gray-500">
              {trackingData.length > 0
                ? `${((delivered / trackingData.length) * 100).toFixed(1)}%`
                : "0%"}
            </div>
          </div>
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">{t.inTransit}</div>
            <div className="font-semibold text-blue-600">{inTransit}</div>
            <div className="text-xs text-gray-500">{t.activeShipments}</div>
          </div>
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">{t.exceptions}</div>
            <div className="font-semibold text-red-600">{exceptions}</div>
            <div className="text-xs text-gray-500">{t.issuesDetected}</div>
          </div>
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">
              {t.avgDeliveryTime}
            </div>
            <div className="font-semibold text-gray-900">
              {avgDeliveryDays.toFixed(1)} {t.days}
            </div>
            <div className="text-xs text-gray-500">
              {t.forDeliveredShipments}
            </div>
          </div>
        </div>

        {/* Tabela */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.trackingCode}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.carrier}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.status}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.orders}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.customer}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.shipped}
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-900">
                  {t.deliveryDays}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {trackingData
                .slice(0, 20)
                .map((tracking: TrackingReport, index: number) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-gray-600">
                      {tracking.code}
                    </td>
                    <td className="px-4 py-3">{tracking.carrier}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                          tracking.status === "DELIVERED"
                            ? "bg-green-100 text-green-800"
                            : tracking.status === "IN_TRANSIT"
                            ? "bg-blue-100 text-blue-800"
                            : tracking.status === "EXCEPTION"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {translateStatus(tracking.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {tracking.orderId}
                    </td>
                    <td className="px-4 py-3">{tracking.customerName}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {formatDate(tracking.shippedAt)}
                    </td>
                    <td className="px-4 py-3">
                      {tracking.deliveryTimeDays !== null ? (
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            tracking.deliveryTimeDays <= 3
                              ? "bg-green-100 text-green-800"
                              : tracking.deliveryTimeDays <= 7
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {tracking.deliveryTimeDays} {t.days}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {trackingData.length > 20 && (
            <div className="bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">
              {t.showing} 20 {t.shipments} {t.outOf} {trackingData.length}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Resumo de métricas
  const renderMetrics = () => {
    if (!reportData?.summary) return null;

    const { summary } = reportData;
    const metrics = [
      {
        label: t.totalRevenue,
        value: formatCurrency(summary.totalRevenue),
        icon: <DollarSign className="h-4 w-4" />,
        color: "bg-blue-50 text-blue-700",
        description: t.revenueDesc,
      },
      {
        label: t.totalOrders,
        value: summary.totalOrders.toLocaleString(locale),
        icon: <Package className="h-4 w-4" />,
        color: "bg-green-50 text-green-700",
        description: t.ordersDesc,
      },
      {
        label: t.totalCustomers,
        value: summary.totalCustomers.toLocaleString(locale),
        icon: <Users className="h-4 w-4" />,
        color: "bg-purple-50 text-purple-700",
        description: t.customersDesc,
      },
      {
        label: t.avgOrderValue,
        value: formatCurrency(summary.averageOrderValue),
        icon: <TrendingUp className="h-4 w-4" />,
        color: "bg-orange-50 text-orange-700",
        description: t.avgOrderDesc,
      },
      {
        label: t.deliveryRate,
        value: `${summary.deliveryRate.toFixed(1)}%`,
        icon: <BarChart3 className="h-4 w-4" />,
        color: "bg-indigo-50 text-indigo-700",
        description: t.deliveryDesc,
      },
    ];

    return (
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {metrics.map((metric: any, index: any) => (
          <div
            key={index}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className={`p-2 rounded-lg ${metric.color.split(" ")[0]}`}>
                <div className={`${metric.color.split(" ")[1]}`}>
                  {metric.icon}
                </div>
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl font-bold text-gray-900">
                {metric.value}
              </div>
              <div className="text-sm font-medium text-gray-900">
                {metric.label}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {metric.description}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div hidden={hidden} className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t.title}</h1>
              <p className="text-gray-600">{t.subtitle}</p>
            </div>
            <div className="flex items-center space-x-3 mt-4 lg:mt-0">
              <button
                onClick={handleExport}
                disabled={exporting || !reportData}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Download className="h-4 w-4 mr-2" />
                {exporting ? t.exporting : t.exportCSV}
              </button>
              <button
                onClick={fetchReports}
                disabled={loading}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
                />
                {t.refresh}
              </button>
            </div>
          </div>

          {/* Tipo de relatório */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-900 mb-3">
              {t.reportType}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {reportTypes.map((type: any) => (
                <button
                  key={type.id}
                  onClick={() => setReportType(type.id)}
                  className={`flex flex-col items-center p-4 rounded-lg border transition-all ${
                    reportType === type.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <div
                    className={`mb-2 p-2 rounded-lg ${
                      reportType === type.id
                        ? "bg-blue-100 text-blue-600"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {type.icon}
                  </div>
                  <div className="font-medium text-gray-900">{type.label}</div>
                  <div className="text-xs text-gray-500 mt-1 text-center">
                    {type.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Filtros */}
          <div className="border border-gray-200 rounded-lg p-5 mb-6 bg-gray-50">
            <div className="flex items-center mb-4">
              <Filter className="h-4 w-4 text-gray-500 mr-2" />
              <h3 className="text-sm font-medium text-gray-900">
                {t.filtersTitle}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t.startDate}
                </label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t.endDate}
                </label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t.groupBy}
                </label>
                <select
                  value={filters.groupBy}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      groupBy: e.target.value as any,
                    }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="day">{t.groupByDay}</option>
                  <option value="week">{t.groupByWeek}</option>
                  <option value="month">{t.groupByMonth}</option>
                  <option value="year">{t.groupByYear}</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={fetchReports}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {t.applyFilters}
                </button>
              </div>
            </div>
            <div className="flex items-center text-sm text-gray-500 mt-4">
              <Calendar className="h-4 w-4 mr-2" />
              <span>
                {t.showingData} {formatDate(filters.startDate)} {t.to}{" "}
                {formatDate(filters.endDate)}
                {filters.groupBy &&
                  `, ${t.groupedBy} ${(() => {
                    switch (filters.groupBy) {
                      case "day":
                        return t.groupByDay.toLowerCase();
                      case "week":
                        return t.groupByWeek.toLowerCase();
                      case "month":
                        return t.groupByMonth.toLowerCase();
                      case "year":
                        return t.groupByYear.toLowerCase();
                      default:
                        return "";
                    }
                  })()}`}
              </span>
            </div>
          </div>

          {/* Métricas */}
          {renderMetrics()}

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
              <div className="text-gray-600 font-medium">
                {t.generatingReport}
              </div>
              <div className="text-sm text-gray-500 mt-2">{t.pleaseWait}</div>
            </div>
          ) : error ? (
            <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg
                    className="h-5 w-5 text-red-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    {t.errorLoading}
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>{error}</p>
                  </div>
                  <div className="mt-4">
                    <button
                      onClick={fetchReports}
                      className="text-sm font-medium text-red-700 hover:text-red-600"
                    >
                      {t.tryAgain}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : reportData ? (
            <>
              {/* Conteúdo do relatório */}
              <div className="mb-8">
                <div className="flex items-center space-x-3 mb-6">
                  {reportTypes.find((t) => t.id === reportType)?.icon}
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {reportTypes.find((t) => t.id === reportType)?.label}
                    </h2>
                    <p className="text-gray-600">
                      {
                        reportTypes.find((t) => t.id === reportType)
                          ?.description
                      }
                    </p>
                  </div>
                </div>
                {renderReportContent()}
              </div>

              {/* Dados vazios */}
              {(() => {
                const hasData =
                  (reportType === "sales" &&
                    reportData.data.salesReport?.length === 0) ||
                  (reportType === "customers" &&
                    reportData.data.customerReport?.length === 0) ||
                  (reportType === "products" &&
                    reportData.data.productReport?.length === 0) ||
                  (reportType === "tracking" &&
                    reportData.data.trackingReport?.length === 0);

                if (hasData) {
                  return (
                    <div className="text-center py-12">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                        <BarChart3 className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {t.noDataFound}
                      </h3>
                      <p className="text-gray-600 max-w-md mx-auto mb-6">
                        {t.noRecords}
                      </p>
                      <button
                        onClick={() =>
                          setFilters({
                            startDate: new Date(
                              Date.now() - 90 * 24 * 60 * 60 * 1000
                            )
                              .toISOString()
                              .split("T")[0],
                            endDate: new Date().toISOString().split("T")[0],
                            groupBy: "month",
                          })
                        }
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
                      >
                        {t.tryLastDays}
                      </button>
                    </div>
                  );
                }
                return null;
              })()}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
