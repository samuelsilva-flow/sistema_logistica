import type {
  ConfigurationValueType,
  ConfigurationValue,
} from "@/types/configuration.types";

export function serializeValue(
  value: ConfigurationValue,
  type: ConfigurationValueType
): string {
  switch (type) {
    case "STRING":
      if (typeof value !== "string") return String(value);
      return value;

    case "NUMBER":
      if (typeof value !== "number") {
        const n = Number(value);
        if (isNaN(n)) {
          throw new Error("Invalid NUMBER value");
        }
        return n.toString();
      }
      return value.toString();

    case "BOOLEAN":
      if (typeof value !== "boolean") {
        if (value === "true" || value === "1" || value === 1) return "true";
        if (value === "false" || value === "0" || value === 0) return "false";
        throw new Error("Invalid BOOLEAN value");
      }
      return value ? "true" : "false";

    case "JSON":
      return JSON.stringify(value);

    case "IMAGE":
      if (typeof value !== "string") {
        throw new Error("IMAGE value must be a string path");
      }
      // Valida se parece um path de imagem válido
      if (!value.startsWith('/') || !value.includes('.')) {
        throw new Error("IMAGE value must be a valid image path (e.g. /uploads/images/logo.png)");
      }
      return value;

    default:
      throw new Error(`Unsupported type: ${type}`);
  }
}

export function deserializeValue(
  raw: string,
  type: ConfigurationValueType
): ConfigurationValue {
  switch (type) {
    case "STRING":
      return raw;

    case "NUMBER": {
      const n = Number(raw);
      if (isNaN(n)) {
        throw new Error("Stored value is not a valid NUMBER");
      }
      return n;
    }

    case "BOOLEAN": {
      const lower = raw.toLowerCase();
      if (lower === "true" || lower === "1") return true;
      if (lower === "false" || lower === "0") return false;
      throw new Error("Stored value is not a valid BOOLEAN");
    }

    case "JSON":
      return JSON.parse(raw);

    case "IMAGE":
      if (!raw || raw.trim() === '') {
        return "";
      }
      return raw.trim();

    default:
      throw new Error(`Unsupported type: ${type}`);
  }
}
