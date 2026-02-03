"use client";

import { JSX, useEffect, useState } from "react";

interface ContentProps {
  hidden: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

type ConfigurationValueType =
  | "STRING"
  | "NUMBER"
  | "BOOLEAN"
  | "JSON"
  | "IMAGE";
type ConfigurationValue = string | number | boolean | object | null;

interface ConfigurationData {
  key: string;
  value: ConfigurationValue;
  type: ConfigurationValueType;
  description?: string | null;
}

interface ConfigurationResponse {
  configurations: ConfigurationData[];
}

interface ErrorResponse {
  error: string;
}

interface EditedConfiguration {
  original: ConfigurationData;
  current: ConfigurationData;
}

export function ConfigurationContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [configurations, setConfigurations] = useState<ConfigurationData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editedConfigs, setEditedConfigs] = useState<
    Map<string, EditedConfiguration>
  >(new Map());

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Configuração",
      subtitle: "Gerencie as configurações e preferências da sua aplicação",
      loading: "Carregando configurações...",
      noConfigurations: "Nenhuma configuração encontrada",
      noConfigurationsMessage:
        "As configurações aparecerão aqui assim que forem criadas.",
      save: "Salvar",
      cancel: "Cancelar",
      enabled: "Ativado",
      disabled: "Desativado",
      uploadImage: "Enviar nova imagem",
      imageUploadHint: "PNG, JPG, GIF até 5MB",
      noImage: "Sem imagem",
      noImageMessage: "Faça upload de uma imagem para começar",
      unsavedChanges: "Alterações não salvas",
      invalidFormat: "Formato {type} inválido",
      authenticationError:
        "Autenticação necessária. Por favor, faça login novamente.",
      failedToLoad: "Falha ao carregar configurações",
      failedToSave: "Falha ao salvar configuração",
      failedToUpload: "Falha ao fazer upload da imagem",
      savedSuccessfully: 'Configuração "{key}" salva com sucesso',
      imageUploaded: 'Imagem enviada com sucesso para "{key}"',
      footerInfo:
        "Configurações de imagem são enviadas diretamente. Outras alterações são salvas individualmente. Use Salvar para aplicar alterações ou Cancelar para reverter.",
      jsonPlaceholder: "Insira JSON válido...",
      error: "Erro",
      success: "Sucesso",
      configuration: "Configuração",
      imageConfiguration: "Configuração de imagem - envie e visualize imagens",
      boolean: "booleano",
      number: "número",
      string: "texto",
      json: "JSON",
    },
    ENGLISH: {
      title: "Configuration",
      subtitle: "Manage your application settings and preferences",
      loading: "Loading configurations...",
      noConfigurations: "No configurations found",
      noConfigurationsMessage:
        "Configuration settings will appear here once they are created.",
      save: "Save",
      cancel: "Cancel",
      enabled: "Enabled",
      disabled: "Disabled",
      uploadImage: "Upload new image",
      imageUploadHint: "PNG, JPG, GIF up to 5MB",
      noImage: "No image",
      noImageMessage: "Upload an image to get started",
      unsavedChanges: "Unsaved changes",
      invalidFormat: "Invalid {type} format",
      authenticationError: "Authentication required. Please log in again.",
      failedToLoad: "Failed to load configurations",
      failedToSave: "Failed to save configuration",
      failedToUpload: "Failed to upload image",
      savedSuccessfully: 'Configuration "{key}" saved successfully',
      imageUploaded: 'Image uploaded successfully for "{key}"',
      footerInfo:
        "Image configurations upload directly. Other changes are saved individually. Use Save to apply changes or Cancel to revert.",
      jsonPlaceholder: "Enter valid JSON...",
      error: "Error",
      success: "Success",
      configuration: "Configuration",
      imageConfiguration: "Image configuration - upload and preview images",
      boolean: "boolean",
      number: "number",
      string: "string",
      json: "JSON",
    },
  };

  const t = translations[userLanguage];

  // Load all configurations from API
  useEffect(() => {
    const fetchConfigurations = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const res = await fetch("/api/configuration/all", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (res.status === 401) {
          throw new Error(t.authenticationError);
        }

        if (!res.ok) {
          const errorData: ErrorResponse = await res.json();
          throw new Error(errorData.error || t.failedToLoad);
        }

        const data: ConfigurationResponse = await res.json();
        setConfigurations(data.configurations);
      } catch (err: any) {
        console.error("❌ Error fetching configurations:", err);
        setError(err.message || t.failedToLoad);
      } finally {
        setIsLoading(false);
      }
    };

    fetchConfigurations();
  }, [t.authenticationError, t.failedToLoad]);

  const handleSaveConfiguration = async (key: string) => {
    try {
      setError(null);
      setSuccess(null);

      const editedConfig = editedConfigs.get(key);
      if (!editedConfig) return;

      const response = await fetch("/api/configuration", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          key: editedConfig.current.key,
          value: editedConfig.current.value,
          type: editedConfig.current.type,
          description: editedConfig.current.description,
        }),
      });

      if (!response.ok) {
        const errorData: ErrorResponse = await response.json();
        throw new Error(errorData.error || t.failedToSave);
      }

      // Update local state
      setConfigurations((prev) =>
        prev.map((item: any) => (item.key === key ? editedConfig.current : item))
      );

      // Remove from edited configs
      const newEditedConfigs = new Map(editedConfigs);
      newEditedConfigs.delete(key);
      setEditedConfigs(newEditedConfigs);

      setSuccess(t.savedSuccessfully.replace("{key}", key));
    } catch (err: any) {
      console.error("❌ Error saving configuration:", err);
      setError(err.message || t.failedToSave);
    }
  };

  const handleCancelEdit = (key: string) => {
    const newEditedConfigs = new Map(editedConfigs);
    newEditedConfigs.delete(key);
    setEditedConfigs(newEditedConfigs);
  };

  const handleValueChange = (
    config: ConfigurationData,
    newValue: ConfigurationValue
  ) => {
    const editedConfig: EditedConfiguration = {
      original: config,
      current: { ...config, value: newValue },
    };

    const newEditedConfigs = new Map(editedConfigs);
    newEditedConfigs.set(config.key, editedConfig);
    setEditedConfigs(newEditedConfigs);
  };

  const handleImageUpload = async (
    config: ConfigurationData,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);
    formData.append("key", config.key);

    try {
      const response = await fetch("/api/configuration/image-upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!response.ok) {
        const errorData: ErrorResponse = await response.json();
        throw new Error(errorData.error || t.failedToUpload);
      }

      const result = await response.json();
      handleValueChange(config, result.imagePath);
      setSuccess(t.imageUploaded.replace("{key}", config.key));
    } catch (err: any) {
      console.error("❌ Error uploading image:", err);
      setError(err.message || t.failedToUpload);
    }
  };

  const formatKeyToLabel = (key: string) => {
    return key
      .split("_")
      .map((word: any) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const getValueAsString = (value: ConfigurationValue): string => {
    if (value === null || value === undefined) return "";
    return String(value);
  };

  const getValueAsNumber = (value: ConfigurationValue): number => {
    if (value === null || value === undefined) return 0;
    return Number(value);
  };

  const getValueAsBoolean = (value: ConfigurationValue): boolean => {
    if (value === null || value === undefined) return false;
    return Boolean(value);
  };

  const getValueAsJSONString = (value: ConfigurationValue): string => {
    if (value === null || value === undefined) return "";
    try {
      return typeof value === "string" ? value : JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  };

  const validateInput = (
    value: string,
    type: ConfigurationValueType
  ): boolean => {
    switch (type) {
      case "NUMBER":
        return !isNaN(Number(value)) && value.trim() !== "";
      case "JSON":
        try {
          if (value.trim() === "") return true;
          JSON.parse(value);
          return true;
        } catch {
          return false;
        }
      default:
        return true;
    }
  };

  const getInputClassName = (isValid: boolean = true) => {
    const baseClasses =
      "block w-full rounded-lg border px-4 py-3 text-sm transition-colors focus:outline-none focus:ring-2";
    if (!isValid) {
      return `${baseClasses} border-red-300 bg-red-50 focus:border-red-500 focus:ring-red-200`;
    }
    return `${baseClasses} border-gray-300 bg-white focus:border-primary-500 focus:ring-primary-200`;
  };

  // Função para obter o tipo de configuração traduzido
  const getTranslatedType = (type: ConfigurationValueType): string => {
    const typeMap: Record<ConfigurationValueType, string> = {
      STRING: t.string,
      NUMBER: t.number,
      BOOLEAN: t.boolean,
      JSON: t.json,
      IMAGE: "image",
    };
    return typeMap[type] || type.toLowerCase();
  };

  const renderConfigurationField = (config: ConfigurationData) => {
    const editedConfig = editedConfigs.get(config.key);
    const isEdited = !!editedConfig;
    const currentValue = isEdited ? editedConfig!.current.value : config.value;
    const isImageConfig =
      config.key.toLowerCase().startsWith("image") && config.type === "IMAGE";

    let isValid = true;
    let inputElement: JSX.Element;

    switch (config.type) {
      case "IMAGE":
        inputElement = (
          <div className="space-y-4">
            {/* Image Preview */}
            {currentValue && typeof currentValue === "string" && (
              <div className="text-center">
                <img
                  src={currentValue}
                  alt={formatKeyToLabel(config.key)}
                  className="max-w-full max-h-64 object-contain rounded-lg border border-gray-200 shadow-sm mx-auto"
                  loading="lazy"
                  onLoad={() => console.log(`✅ Image loaded: ${currentValue}`)}
                  onError={(e) => {
                    console.error(`❌ Image failed: ${currentValue}`);
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                    target.nextElementSibling?.classList.remove("hidden");
                  }}
                />
              </div>
            )}

            {/* No image state */}
            {!currentValue && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors">
                <svg
                  className="w-12 h-12 text-gray-400 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 48 48"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 9h18l5-5h9l5 5v6a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 20v10a2 2 0 002 2h10a2 2 0 002-2V20m-9 0V9a2 2 0 012-2h6a2 2 0 012 2v11"
                  />
                </svg>
                <p className="text-sm font-medium text-gray-900 mb-1">
                  {t.noImage}
                </p>
                <p className="text-xs text-gray-500 mb-4">{t.noImageMessage}</p>
              </div>
            )}

            {/* File Input */}
            <div>
              <label
                htmlFor={`${config.key}-upload`}
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                {t.uploadImage}
              </label>
              <input
                id={`${config.key}-upload`}
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(config, e)}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 transition-colors"
              />
              <p className="mt-1 text-xs text-gray-500">{t.imageUploadHint}</p>
            </div>
          </div>
        );
        break;

      case "BOOLEAN":
        inputElement = (
          <div className="flex items-center space-x-3">
            <div className="relative">
              <input
                id={config.key}
                type="checkbox"
                checked={getValueAsBoolean(currentValue)}
                onChange={(e) => handleValueChange(config, e.target.checked)}
                className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500 transition-colors"
              />
            </div>
            <label
              htmlFor={config.key}
              className="text-sm font-medium text-gray-700"
            >
              {getValueAsBoolean(currentValue) ? t.enabled : t.disabled}
            </label>
          </div>
        );
        break;

      case "NUMBER":
        const numberValue = getValueAsNumber(currentValue);
        const numberString = numberValue.toString();
        isValid = validateInput(numberString, "NUMBER");

        inputElement = (
          <input
            id={config.key}
            type="number"
            value={numberValue}
            onChange={(e) => handleValueChange(config, Number(e.target.value))}
            className={getInputClassName(isValid)}
            step="any"
          />
        );
        break;

      case "JSON":
        const jsonString = getValueAsJSONString(currentValue);
        isValid = validateInput(jsonString, "JSON");

        inputElement = (
          <textarea
            id={config.key}
            value={jsonString}
            onChange={(e) => handleValueChange(config, e.target.value)}
            onBlur={(e) => {
              try {
                if (e.target.value.trim() === "") {
                  handleValueChange(config, null);
                } else {
                  const parsedValue = JSON.parse(e.target.value);
                  handleValueChange(config, parsedValue);
                }
              } catch {
                // Mantém o valor como string para validação
              }
            }}
            rows={4}
            className={getInputClassName(isValid)}
            placeholder={t.jsonPlaceholder}
          />
        );
        break;

      default: // STRING
        inputElement = (
          <input
            id={config.key}
            type="text"
            value={getValueAsString(currentValue)}
            onChange={(e) => handleValueChange(config, e.target.value)}
            className={getInputClassName()}
          />
        );
        break;
    }

    return (
      <div
        key={config.key}
        className="bg-white rounded-xl border border-gray-200 p-6 hover:border-gray-300 transition-colors"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <label
              htmlFor={config.key}
              className="block text-lg font-semibold text-gray-900 mb-2"
            >
              {config.description || formatKeyToLabel(config.key)}
            </label>
            {isImageConfig && (
              <p className="text-sm text-gray-500">{t.imageConfiguration}</p>
            )}
          </div>
          {isEdited && config.type !== "IMAGE" && (
            <div className="flex items-center space-x-2 ml-4">
              <button
                onClick={() => handleSaveConfiguration(config.key)}
                className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors"
              >
                {t.save}
              </button>
              <button
                onClick={() => handleCancelEdit(config.key)}
                className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
              >
                {t.cancel}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {inputElement}

          {!isValid && config.type !== "IMAGE" && (
            <p className="text-sm text-red-600 flex items-center">
              <svg
                className="w-4 h-4 mr-1"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              {t.invalidFormat.replace(
                "{type}",
                getTranslatedType(config.type)
              )}
            </p>
          )}
        </div>

        {isEdited && config.type !== "IMAGE" && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500 flex items-center">
              <svg
                className="w-3 h-3 mr-1"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                  clipRule="evenodd"
                />
              </svg>
              {t.unsavedChanges}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      hidden={hidden}
      className="max-w-4xl mx-auto bg-gray-50 min-h-screen p-6"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t.title}</h1>
        <p className="text-gray-600">{t.subtitle}</p>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center">
          <svg
            className="w-5 h-5 text-red-400 mr-3"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-red-700 text-sm font-medium">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center">
          <svg
            className="w-5 h-5 text-green-400 mr-3"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-green-700 text-sm font-medium">{success}</p>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-12">
          <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500 text-lg">{t.loading}</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && configurations.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <svg
            className="w-16 h-16 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t.noConfigurations}
          </h3>
          <p className="text-gray-500 mb-4">{t.noConfigurationsMessage}</p>
        </div>
      )}

      {/* Configurations Grid */}
      {!isLoading && configurations.length > 0 && (
        <div className="grid gap-6">
          {configurations.map(renderConfigurationField)}
        </div>
      )}

      {/* Footer Info */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <p className="text-sm text-gray-500 text-center">{t.footerInfo}</p>
      </div>
    </div>
  );
}
