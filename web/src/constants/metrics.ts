import { MetricData } from "@/types/metrics.types";

// Dashboard metrics data
// In a real application, this would be fetched from an API
export const dashboardMetrics: MetricData[] = [
  {
    label: "Orders in Period",
    value: "120",
    color: "blue",
  },
  {
    label: "Credits Total",
    value: "3,298",
    color: "blue",
  },
  {
    label: "Credits Used",
    value: "1,564",
    color: "blue",
  },
  {
    label: "Credits Available",
    value: "1,734",
    color: "blue",
  },
  {
    label: "Credits Depletion",
    sublabel: "(days remaining)",
    value: "15",
    color: "blue",
  },
  {
    label: "Sales in Period ($)",
    value: "$ 8,450.90",
    color: "blue",
  },
];
