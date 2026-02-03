"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";

// Componente interno que usa useSearchParams
function ResetPasswordContent() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isValidToken, setIsValidToken] = useState<boolean | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const searchParams = useSearchParams();
  const { currentLanguage, setCurrentLanguage, isInitialized } =
    useLanguageDetection({
      searchParams,
    });

  // Textos baseados no idioma atual
  const getText = () => {
    if (currentLanguage === "PORTUGUESE") {
      return {
        pageTitle: "Definir nova senha",
        pageSubtitle: "Crie uma senha forte com pelo menos 8 caracteres",
        newPasswordLabel: "Nova senha",
        newPasswordPlaceholder: "Digite a nova senha (mín. 8 caracteres)",
        confirmPasswordLabel: "Confirmar nova senha",
        confirmPasswordPlaceholder: "Confirme a nova senha",
        resetButton: "Redefinir senha",
        resetting: "Redefinindo senha...",
        backToLogin: "Voltar para login",
        showPassword: "Mostrar senha",
        hidePassword: "Ocultar senha",
        showConfirmPassword: "Mostrar senha de confirmação",
        hideConfirmPassword: "Ocultar senha de confirmação",
        passwordStrength: "Força da senha:",
        passwordRequirements: "Requisitos da senha:",
        requirementsList: [
          "Pelo menos 8 caracteres",
          "Uma letra minúscula",
          "Uma letra maiúscula",
          "Um número",
          "Um caractere especial (@$!%*?&)",
        ],
        enterPassword: "Digite uma senha",
        veryWeak: "Muito fraca",
        weak: "Fraca",
        fair: "Razoável",
        good: "Boa",
        strong: "Forte",
        passwordsMatch: "✓ Senhas correspondem",
        passwordsDontMatch: "As senhas não correspondem",
        fixRequirements: "Por favor, corrija os requisitos da senha abaixo.",
        resetSuccessTitle: "Senha Redefinida com Sucesso!",
        resetSuccessMessage:
          "Sua senha foi redefinida com sucesso. Agora você pode fazer login com sua nova senha.",
        goToLogin: "Ir para Login",
        invalidLinkTitle: "Link inválido ou expirado",
        invalidLinkMessage:
          "Este link de redefinição de senha é inválido ou expirou.",
        requestNewLink: "Solicitar novo link de redefinição",
        validatingToken: "Validando token de redefinição...",
        networkError:
          "Erro de rede. Por favor, verifique sua conexão e tente novamente.",
        linkExpired: "Falha ao redefinir a senha. O link pode ter expirado.",
      };
    } else {
      return {
        pageTitle: "Set new password",
        pageSubtitle: "Create a strong password with at least 8 characters",
        newPasswordLabel: "New password",
        newPasswordPlaceholder: "Enter new password (min. 8 characters)",
        confirmPasswordLabel: "Confirm new password",
        confirmPasswordPlaceholder: "Confirm new password",
        resetButton: "Reset password",
        resetting: "Resetting password...",
        backToLogin: "Back to login",
        showPassword: "Show password",
        hidePassword: "Hide password",
        showConfirmPassword: "Show confirm password",
        hideConfirmPassword: "Hide confirm password",
        passwordStrength: "Password strength:",
        passwordRequirements: "Password requirements:",
        requirementsList: [
          "At least 8 characters long",
          "One lowercase letter",
          "One uppercase letter",
          "One number",
          "One special character (@$!%*?&)",
        ],
        enterPassword: "Enter a password",
        veryWeak: "Very Weak",
        weak: "Weak",
        fair: "Fair",
        good: "Good",
        strong: "Strong",
        passwordsMatch: "✓ Passwords match",
        passwordsDontMatch: "Passwords do not match",
        fixRequirements: "Please fix the password requirements below.",
        resetSuccessTitle: "Password Reset Successful!",
        resetSuccessMessage:
          "Your password has been reset successfully. You can now login with your new password.",
        goToLogin: "Go to Login",
        invalidLinkTitle: "Invalid or expired link",
        invalidLinkMessage:
          "This password reset link is invalid or has expired.",
        requestNewLink: "Request new reset link",
        validatingToken: "Validating reset token...",
        networkError:
          "Network error. Please check your connection and try again.",
        linkExpired: "Failed to reset password. The link may have expired.",
      };
    }
  };

  const texts = getText();

  // Função para quando o idioma é alterado no modo local
  const handleLanguageChange = (newLanguage: Language) => {
    console.log("ResetPasswordPage: Idioma alterado para:", newLanguage);
    setCurrentLanguage(newLanguage);
    // Limpa mensagens anteriores ao mudar idioma
    setMessage(null);
  };

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    if (tokenParam) {
      setToken(tokenParam);
      validateToken(tokenParam);
    } else {
      setIsValidToken(false);
    }
  }, [searchParams]);

  const validatePassword = (password: string): string[] => {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push(
        currentLanguage === "PORTUGUESE"
          ? "A senha deve ter pelo menos 8 caracteres"
          : "Password must be at least 8 characters long",
      );
    }

    if (!/(?=.*[a-z])/.test(password)) {
      errors.push(
        currentLanguage === "PORTUGUESE"
          ? "A senha deve conter pelo menos uma letra minúscula"
          : "Password must contain at least one lowercase letter",
      );
    }

    if (!/(?=.*[A-Z])/.test(password)) {
      errors.push(
        currentLanguage === "PORTUGUESE"
          ? "A senha deve conter pelo menos uma letra maiúscula"
          : "Password must contain at least one uppercase letter",
      );
    }

    if (!/(?=.*\d)/.test(password)) {
      errors.push(
        currentLanguage === "PORTUGUESE"
          ? "A senha deve conter pelo menos um número"
          : "Password must contain at least one number",
      );
    }

    if (!/(?=.*[@$!%*?&])/.test(password)) {
      errors.push(
        currentLanguage === "PORTUGUESE"
          ? "A senha deve conter pelo menos um caractere especial (@$!%*?&)"
          : "Password must contain at least one special character (@$!%*?&)",
      );
    }

    return errors;
  };

  const validateToken = async (token: string) => {
    try {
      const response = await fetch(
        `/api/auth/validate-reset-token?token=${encodeURIComponent(token)}`,
      );
      if (response.ok) {
        setIsValidToken(true);
      } else {
        setIsValidToken(false);
      }
    } catch (error) {
      setIsValidToken(false);
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setPassword(newPassword);

    const errors = validatePassword(newPassword);
    setPasswordErrors(errors);
  };

  const getPasswordStrength = (
    password: string,
  ): { strength: string; color: string } => {
    const errors = validatePassword(password);
    const passedValidations = 5 - errors.length;

    if (password.length === 0) {
      return { strength: texts.enterPassword, color: "text-gray-500" };
    }

    if (passedValidations <= 1)
      return { strength: texts.veryWeak, color: "text-red-600" };
    if (passedValidations <= 2)
      return { strength: texts.weak, color: "text-orange-600" };
    if (passedValidations <= 3)
      return { strength: texts.fair, color: "text-yellow-600" };
    if (passedValidations <= 4)
      return { strength: texts.good, color: "text-blue-600" };
    return { strength: texts.strong, color: "text-green-600" };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const passwordValidationErrors = validatePassword(password);

    if (passwordValidationErrors.length > 0) {
      setPasswordErrors(passwordValidationErrors);
      setMessage({
        type: "error",
        text: texts.fixRequirements,
      });
      return;
    }

    if (password !== confirmPassword) {
      setMessage({
        type: "error",
        text:
          currentLanguage === "PORTUGUESE"
            ? "As senhas não correspondem"
            : "Passwords do not match",
      });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setResetSuccess(true);
        setMessage({
          type: "success",
          text: texts.resetSuccessMessage,
        });
      } else {
        setMessage({
          type: "error",
          text: data.error || texts.linkExpired,
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: texts.networkError,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(password);

  if (!isInitialized || isValidToken === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        {/* Seletor de idioma no canto superior direito */}
        {isInitialized && (
          <div className="absolute top-4 right-4 z-10">
            <LanguageSelector
              mode="local"
              initialLanguage={currentLanguage}
              onLanguageChange={handleLanguageChange}
              texts={{
                updating:
                  currentLanguage === "PORTUGUESE"
                    ? "Atualizando..."
                    : "Updating...",
                loading:
                  currentLanguage === "PORTUGUESE"
                    ? "Carregando..."
                    : "Loading...",
                portuguese: "Português (PT)",
                english: "English (EN)",
                selectLanguage:
                  currentLanguage === "PORTUGUESE"
                    ? "Selecionar idioma"
                    : "Select language",
              }}
              showLoading={false}
              triggerChangeOnInit={false}
            />
          </div>
        )}

        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">{texts.validatingToken}</p>
        </div>
      </div>
    );
  }

  if (!isValidToken) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        {/* Seletor de idioma no canto superior direito */}
        <div className="absolute top-4 right-4 z-10">
          <LanguageSelector
            mode="local"
            initialLanguage={currentLanguage}
            onLanguageChange={handleLanguageChange}
            texts={{
              updating:
                currentLanguage === "PORTUGUESE"
                  ? "Atualizando..."
                  : "Updating...",
              loading:
                currentLanguage === "PORTUGUESE"
                  ? "Carregando..."
                  : "Loading...",
              portuguese: "Português (PT)",
              english: "English (EN)",
              selectLanguage:
                currentLanguage === "PORTUGUESE"
                  ? "Selecionar idioma"
                  : "Select language",
            }}
            showLoading={false}
            triggerChangeOnInit={false}
          />
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {texts.invalidLinkTitle}
            </h2>
            <p className="text-gray-600 mb-6">{texts.invalidLinkMessage}</p>
            <Link
              href="/forgot-password"
              className="w-full flex justify-center px-3 py-3 rounded-md bg-primary-900 !text-white font-medium hover:bg-primary-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {texts.requestNewLink}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Tela de sucesso após redefinição
  if (resetSuccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        {/* Seletor de idioma no canto superior direito */}
        <div className="absolute top-4 right-4 z-10">
          <LanguageSelector
            mode="local"
            initialLanguage={currentLanguage}
            onLanguageChange={handleLanguageChange}
            texts={{
              updating:
                currentLanguage === "PORTUGUESE"
                  ? "Atualizando..."
                  : "Updating...",
              loading:
                currentLanguage === "PORTUGUESE"
                  ? "Carregando..."
                  : "Loading...",
              portuguese: "Português (PT)",
              english: "English (EN)",
              selectLanguage:
                currentLanguage === "PORTUGUESE"
                  ? "Selecionar idioma"
                  : "Select language",
            }}
            showLoading={false}
            triggerChangeOnInit={false}
          />
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 text-center">
            <div className="mb-6">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg
                  className="h-6 w-6 text-green-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {texts.resetSuccessTitle}
              </h2>
              <p className="text-gray-600 mb-6">{texts.resetSuccessMessage}</p>
            </div>

            <div className="space-y-4">
              <Link
                href="/login"
                className="w-full flex justify-center px-4 py-3 rounded-md bg-primary-900 !text-white font-medium hover:bg-primary-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {texts.goToLogin}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Formulário normal de redefinição de senha
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Seletor de idioma no canto superior direito */}
      <div className="absolute top-4 right-4 z-10">
        <LanguageSelector
          mode="local"
          initialLanguage={currentLanguage}
          onLanguageChange={handleLanguageChange}
          texts={{
            updating:
              currentLanguage === "PORTUGUESE"
                ? "Atualizando..."
                : "Updating...",
            loading:
              currentLanguage === "PORTUGUESE" ? "Carregando..." : "Loading...",
            portuguese: "Português (PT)",
            english: "English (EN)",
            selectLanguage:
              currentLanguage === "PORTUGUESE"
                ? "Selecionar idioma"
                : "Select language",
          }}
          showLoading={false}
          triggerChangeOnInit={false}
        />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900">
              {texts.pageTitle}
            </h2>
            <p className="mt-2 text-sm text-gray-600">{texts.pageSubtitle}</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                {texts.newPasswordLabel}
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={handlePasswordChange}
                  className={`appearance-none block w-full px-3 py-2 border rounded-md placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 sm:text-sm ${
                    passwordErrors.length > 0 && password.length > 0
                      ? "border-red-300 focus:border-red-500"
                      : "border-gray-300 focus:border-primary-500"
                  } pr-10`}
                  placeholder={texts.newPasswordPlaceholder}
                  minLength={8}
                  aria-label={texts.newPasswordLabel}
                  aria-required="true"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={
                    showPassword ? texts.hidePassword : texts.showPassword
                  }
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20C5 20 1 12 1 12a18.45 18.45 0 015.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-3.16 4.19" />
                      <path d="M1 1l22 22" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {password.length > 0 && (
                <div className="mt-2">
                  <div className="flex justify-between items-center text-xs">
                    <span>{texts.passwordStrength}</span>
                    <span className={`font-medium ${passwordStrength.color}`}>
                      {passwordStrength.strength}
                    </span>
                  </div>
                </div>
              )}

              {/* Password Requirements */}
              <div className="mt-3 space-y-1">
                <p className="text-xs text-gray-500 font-medium">
                  {texts.passwordRequirements}
                </p>
                <ul className="text-xs text-gray-500 space-y-1">
                  {texts.requirementsList.map((requirement: any, index: any) => {
                    let isMet = false;
                    switch (index) {
                      case 0:
                        isMet = password.length >= 8;
                        break;
                      case 1:
                        isMet = /(?=.*[a-z])/.test(password);
                        break;
                      case 2:
                        isMet = /(?=.*[A-Z])/.test(password);
                        break;
                      case 3:
                        isMet = /(?=.*\d)/.test(password);
                        break;
                      case 4:
                        isMet = /(?=.*[@$!%*?&])/.test(password);
                        break;
                    }
                    return (
                      <li
                        key={index}
                        className={`flex items-center ${
                          isMet ? "text-green-600" : ""
                        }`}
                      >
                        <span className="mr-1">•</span>
                        {requirement}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Password Error Messages */}
              {passwordErrors.length > 0 && password.length > 0 && (
                <div className="mt-2">
                  {passwordErrors.map((error: any, index: any) => (
                    <p key={index} className="text-xs text-red-600">
                      • {error}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-700"
              >
                {texts.confirmPasswordLabel}
              </label>
              <div className="mt-1 relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`appearance-none block w-full px-3 py-2 border rounded-md placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 sm:text-sm ${
                    confirmPassword.length > 0 && password !== confirmPassword
                      ? "border-red-300 focus:border-red-500"
                      : "border-gray-300 focus:border-primary-500"
                  } pr-10`}
                  placeholder={texts.confirmPasswordPlaceholder}
                  minLength={8}
                  aria-label={texts.confirmPasswordLabel}
                  aria-required="true"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  tabIndex={-1}
                  aria-label={
                    showConfirmPassword
                      ? texts.hideConfirmPassword
                      : texts.showConfirmPassword
                  }
                >
                  {showConfirmPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20C5 20 1 12 1 12a18.45 18.45 0 015.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-3.16 4.19" />
                      <path d="M1 1l22 22" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {confirmPassword.length > 0 && password !== confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {texts.passwordsDontMatch}
                </p>
              )}
              {confirmPassword.length > 0 &&
                password === confirmPassword &&
                password.length >= 8 && (
                  <p className="mt-1 text-xs text-green-600">
                    {texts.passwordsMatch}
                  </p>
                )}
            </div>

            {message && message.type === "error" && (
              <div
                className={`rounded-md p-4 ${"bg-red-50 border border-red-200"}`}
              >
                <p className={`text-sm ${"text-red-800"}`}>{message.text}</p>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={
                  isLoading ||
                  passwordErrors.length > 0 ||
                  password !== confirmPassword ||
                  password.length < 8
                }
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label={isLoading ? texts.resetting : texts.resetButton}
              >
                {isLoading ? texts.resetting : texts.resetButton}
              </button>
            </div>

            <div className="text-center">
              <Link
                href="/login"
                className="text-sm text-primary-600 hover:text-primary-500 transition-colors"
              >
                {texts.backToLogin}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Componente principal que envolve tudo em Suspense
export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Carregando...</p>
          </div>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
