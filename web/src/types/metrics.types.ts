// Type definitions for dashboard metrics
export interface MetricData {
  label: string;
  sublabel?: string;
  value: string;
  color?: string;
  valueInUSD?: number;
  oppositeValue?: string;
}

export interface MetricCardProps {
  label: string;
  sublabel?: string;
  value: string;
  color?: string;
  oppositeValue?: string;
  showCurrencyToggle?: boolean;
  isBRL: boolean;
  onCurrencyToggle?: (isBRL: boolean) => void;
  exchangeRate?: number;
}

export type MetricColor =
  | "blue"
  | "green"
  | "red"
  | "yellow"
  | "purple"
  | "gray";
