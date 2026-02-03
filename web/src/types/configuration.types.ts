export type ConfigurationValueType = "STRING" | "NUMBER" | "BOOLEAN" | "JSON" | "IMAGE";

export type ConfigurationValue =
  | string
  | number
  | boolean
  | Record<string, unknown>
  | unknown[]; // para JSON genérico

// Tipo para os registros do Prisma (com todos os campos)
export interface ConfigurationRecord {
  key: string;
  value: string; // Valor como string no banco de dados
  type: ConfigurationValueType;
  description?: string | null; // ✅ CORRIGIDO: aceitar null
}

// Tipo para os itens processados (frontend)
export interface ConfigurationItem {
  key: string;
  value: ConfigurationValue; // Valor já desserializado
  type: ConfigurationValueType;
  description?: string | null; // ✅ CORRIGIDO: aceitar null
}

export interface ConfigurationGetAllResponse {
  configurations: ConfigurationItem[];
}

export interface ConfigurationGetResponse {
  key: string;
  value: ConfigurationValue; // já convertido
  type: ConfigurationValueType;
  description?: string | null; // ✅ CORRIGIDO: aceitar null
}

export interface ConfigurationPostBody {
  key: string;
  value: ConfigurationValue;
  type: ConfigurationValueType;
  description?: string | null; // ✅ CORRIGIDO: aceitar null
}

export interface ConfigurationPostResponse {
  message: string;
  configuration: ConfigurationItem;
}

export interface ErrorResponse {
  error: string;
}
