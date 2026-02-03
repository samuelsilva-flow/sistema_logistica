"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import Image from "next/image";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Box,
  Button,
  Container,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
  Paper,
  Alert,
  InputAdornment,
  IconButton,
  CircularProgress,
} from "@mui/material";
import Link from "next/link";
import { getLogoImagePath } from "@/utils/image-utils";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";

const COLORS = {
  primary: "#113a5b",
  primaryHover: "#0f314d",
} as const;

const FORM_CONFIG = {
  minPasswordLength: 8,
  maxWidth: 420,
  imageMaxWidth: 520,
} as const;

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z
    .string()
    .min(FORM_CONFIG.minPasswordLength, "Minimum of 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LoginResponse {
  message: string;
  user?: {
    id: string;
    email: string;
    role: string;
    name: string;
  };
}

const authService = {
  login: async (credentials: LoginFormValues): Promise<LoginResponse> => {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Authentication failed");
    }

    return await response.json();
  },
};

// Componente interno que usa useSearchParams
function Login() {
  const theme = useTheme();
  const downMd = useMediaQuery(theme.breakpoints.down("md"));
  const router = useRouter();
  const searchParams = useSearchParams();

  const { currentLanguage, setCurrentLanguage, isInitialized } =
    useLanguageDetection({
      searchParams,
    });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const redirectUrl = searchParams?.get("redirect");
  const errorParam = searchParams?.get("error");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  // Textos baseados no idioma atual usando useCallback
  const getText = useCallback(() => {
    if (currentLanguage === "PORTUGUESE") {
      return {
        welcomeTitle: "BEM-VINDO DE VOLTA",
        welcomeSubtitle: "Bem-vindo de volta! Por favor, insira seus dados.",
        emailLabel: "Email",
        emailPlaceholder: "Digite seu email",
        passwordLabel: "Senha",
        forgotPassword: "Esqueceu a senha?",
        passwordPlaceholder: "********",
        loginButton: "Login",
        signingIn: "Entrando...",
        goToIntegration: "Ir para página de integração",
        loadingMessage: "Carregando...",
        loadingSubtitle:
          "Por favor, aguarde enquanto preparamos sua experiência",
        logoNotAvailable: "Imagem do logo não disponível",
        checkImageConfig: "Por favor, verifique sua configuração de imagem",
        showPassword: "Mostrar senha",
        hidePassword: "Ocultar senha",
        emailRequired: "Por favor, insira um email válido",
        passwordRequired: "Mínimo de 8 caracteres",
        sessionExpired: "Sua sessão expirou. Por favor, faça login novamente.",
        authError: "Erro de autenticação. Tente novamente.",
        genericAuthError: "Erro de autenticação.",
        loginError: "Ocorreu um erro ao fazer login",
        loginSuccess: "Login bem-sucedido! Redirecionando...",
      };
    } else {
      return {
        welcomeTitle: "WELCOME BACK",
        welcomeSubtitle: "Welcome back! Please enter your details.",
        emailLabel: "Email",
        emailPlaceholder: "Enter your email",
        passwordLabel: "Password",
        forgotPassword: "Forgot password?",
        passwordPlaceholder: "********",
        loginButton: "Login",
        signingIn: "Signing in...",
        goToIntegration: "Go to integration page",
        loadingMessage: "Loading...",
        loadingSubtitle: "Please wait while we prepare your experience",
        logoNotAvailable: "Logo image not available",
        checkImageConfig: "Please check your image configuration",
        showPassword: "Show password",
        hidePassword: "Hide password",
        emailRequired: "Please enter a valid email",
        passwordRequired: "Minimum of 8 characters",
        sessionExpired: "Your session has expired. Please login again.",
        authError: "Authentication error. Please try again.",
        genericAuthError: "Authentication error.",
        loginError: "An error occurred while logging in",
        loginSuccess: "Login successful! Redirecting...",
      };
    }
  }, [currentLanguage]);

  const texts = getText();

  // Função para quando o idioma é alterado no modo local
  const handleLanguageChange = (newLanguage: Language) => {
    console.log("LoginPage: Idioma alterado para:", newLanguage);
    setCurrentLanguage(newLanguage);
    setError(null);
  };

  // Corrigir: usar useEffect em vez de useMemo para processar errorParam
  useEffect(() => {
    if (errorParam && isInitialized) {
      if (currentLanguage === "PORTUGUESE") {
        switch (errorParam) {
          case "invalid_token":
            setError("Sua sessão expirou. Por favor, faça login novamente.");
            break;
          case "auth_error":
            setError("Erro de autenticação. Tente novamente.");
            break;
          default:
            setError("Erro de autenticação.");
        }
      } else {
        switch (errorParam) {
          case "invalid_token":
            setError("Your session has expired. Please login again.");
            break;
          case "auth_error":
            setError("Authentication error. Please try again.");
            break;
          default:
            setError("Authentication error.");
        }
      }
    }
  }, [errorParam, isInitialized, currentLanguage]);

  useEffect(() => {
    async function fetchImage() {
      try {
        setIsLoading(true);
        const path = await getLogoImagePath();
        console.log("path=", path);
        setImagePath(path);
      } catch (err) {
        setError(texts.loginError);
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    if (isInitialized) {
      fetchImage();
    }
  }, [isInitialized, texts.loginError]);

  const textFieldStyles = useMemo(
    () => ({
      mt: 0.5,
      "& .MuiOutlinedInput-root": {
        borderRadius: 2,
      },
    }),
    [],
  );

  const buttonStyles = useMemo(
    () => ({
      mt: 1,
      textTransform: "none",
      borderRadius: 1.8,
      height: 44,
      bgcolor: COLORS.primary,
      ":hover": { bgcolor: COLORS.primaryHover },
    }),
    [],
  );

  const typographyStyles = useMemo(
    () => ({
      fontFamily: "Poppins, sans-serif",
    }),
    [],
  );

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setError(null);
      setSuccess(null);

      const response = await authService.login(data);

      if (response.message === "Login successful" && response.user) {
        setSuccess(texts.loginSuccess);

        setTimeout(() => {
          const targetUrl =
            redirectUrl ||
            (response.user!.role == "ADMIN"
              ? "/dashboard?page=settings"
              : "/dashboard");
          router.push(targetUrl);
        }, 1000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : texts.loginError);
    }
  };

  const handleTogglePassword = () => {
    setShowPassword((prev) => !prev);
  };

  // Loading state
  if (!isInitialized || isLoading) {
    return (
      <>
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

        <div
          className="
        mx-auto
        max-w-7xl
        min-h-[100dvh]
        flex
        items-center
        justify-center
        bg-[#FDFDFD]
        px-4
        sm:px-6
        lg:px-8
        w-full
      "
        >
          <Paper
            elevation={0}
            sx={{
              width: "100%",
              maxWidth: 800,
              p: { xs: 2, sm: 4 },
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 500,
              bgcolor: "#FDFDFD",
            }}
          >
            <CircularProgress
              size={60}
              thickness={4}
              sx={{ color: COLORS.primary, mb: 3 }}
            />
            <Typography
              variant="h6"
              component="p"
              sx={{
                color: COLORS.primary,
                fontWeight: 600,
                textAlign: "center",
                ...typographyStyles,
              }}
            >
              {texts.loadingMessage}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                textAlign: "center",
                mt: 1,
                maxWidth: 300,
                ...typographyStyles,
              }}
            >
              {texts.loadingSubtitle}
            </Typography>
          </Paper>
        </div>
      </>
    );
  }

  return (
    <>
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

      <Container
        maxWidth="lg"
        sx={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          bgcolor: "#FDFDFD",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            p: { xs: 2, sm: 4 },
            borderRadius: 3,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            alignItems: "center",
            gap: { xs: 3, md: 6 },
            bgcolor: "#FDFDFD",
          }}
        >
          <Box
            sx={{ px: { md: 4 } }}
            component="section"
            aria-label="Login form"
          >
            <Stack spacing={3} sx={{ maxWidth: FORM_CONFIG.maxWidth }}>
              <Box>
                <Typography
                  variant="h4"
                  component="h1"
                  sx={{
                    letterSpacing: 3,
                    fontWeight: 700,
                    mb: 0.5,
                    ...typographyStyles,
                  }}
                >
                  {texts.welcomeTitle}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ letterSpacing: 1.5, ...typographyStyles }}
                >
                  {texts.welcomeSubtitle}
                </Typography>
              </Box>

              {error && (
                <Alert severity="error" onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}

              {success && <Alert severity="success">{success}</Alert>}

              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography
                      variant="caption"
                      component="label"
                      htmlFor="email-input"
                      sx={{ fontWeight: 600, color: "text.secondary" }}
                    >
                      {texts.emailLabel}
                    </Typography>
                    <TextField
                      id="email-input"
                      size="small"
                      fullWidth
                      type="email"
                      placeholder={texts.emailPlaceholder}
                      autoComplete="email"
                      {...register("email")}
                      error={!!errors.email}
                      helperText={errors.email?.message || texts.emailRequired}
                      sx={textFieldStyles}
                      inputProps={{
                        "aria-label": "Email address",
                        "aria-required": "true",
                      }}
                    />
                  </Box>

                  <Box>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography
                        variant="caption"
                        component="label"
                        htmlFor="password-input"
                        sx={{ fontWeight: 600, color: "text.secondary" }}
                      >
                        {texts.passwordLabel}
                      </Typography>
                      <Link
                        href="/forgot-password"
                        style={{
                          textDecoration: "none",
                          color: COLORS.primary,
                          cursor: "pointer",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{
                            color: COLORS.primary,
                            textDecoration: "none",
                            fontWeight: 500,
                            "&:hover": {
                              textDecoration: "underline",
                              color: COLORS.primaryHover,
                            },
                          }}
                        >
                          {texts.forgotPassword}
                        </Typography>
                      </Link>
                    </Stack>
                    <TextField
                      id="password-input"
                      size="small"
                      fullWidth
                      type={showPassword ? "text" : "password"}
                      placeholder={texts.passwordPlaceholder}
                      autoComplete="current-password"
                      {...register("password")}
                      error={!!errors.password}
                      helperText={
                        errors.password?.message || texts.passwordRequired
                      }
                      sx={textFieldStyles}
                      inputProps={{
                        "aria-label": "Password",
                        "aria-required": "true",
                      }}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={handleTogglePassword}
                              edge="end"
                              aria-label={
                                showPassword
                                  ? texts.hidePassword
                                  : texts.showPassword
                              }
                            >
                              {showPassword ? (
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="20"
                                  height="20"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 4.22-5.56" />
                                  <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.37 3.94" />
                                  <path d="M1 1l22 22" />
                                </svg>
                              ) : (
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="20"
                                  height="20"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M1 12s3-8 11-8 11 8 11 8-3 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Box>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={isSubmitting}
                    sx={buttonStyles}
                    fullWidth
                    aria-label="Login button"
                  >
                    {isSubmitting ? texts.signingIn : texts.loginButton}
                  </Button>
                </Stack>
              </form>

              <div className="pt-4 border-t border-gray-200 mt-4">
                <button
                  type="button"
                  onClick={() => router.push("/integration")}
                  className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                >
                  {texts.goToIntegration}
                </button>
              </div>
            </Stack>
          </Box>

          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              py: { xs: 2, md: 6 },
            }}
            component="aside"
            aria-label="Company logo"
          >
            <Box
              sx={{
                width: { xs: "70%", sm: "60%", md: "75%" },
                maxWidth: FORM_CONFIG.imageMaxWidth,
                aspectRatio: "1.1 / 1",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 300,
              }}
            >
              {imagePath ? (
                <Image
                  src={imagePath}
                  alt={process.env.NEXT_PUBLIC_TITLE || ""}
                  fill
                  sizes="(max-width: 900px) 70vw, 520px"
                  style={{ objectFit: "contain" }}
                  priority={!downMd}
                />
              ) : (
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "100%",
                    height: "100%",
                    border: "2px dashed",
                    borderColor: "divider",
                    borderRadius: 2,
                    p: 4,
                  }}
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ textAlign: "center", ...typographyStyles }}
                  >
                    {texts.logoNotAvailable}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.disabled"
                    sx={{ textAlign: "center", mt: 1, ...typographyStyles }}
                  >
                    {texts.checkImageConfig}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Paper>
      </Container>
    </>
  );
}

// Componente principal que envolve tudo em Suspense
export default function LoginContent() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#FDFDFD",
          }}
        >
          <CircularProgress size={60} thickness={4} sx={{ color: "#113a5b" }} />
        </div>
      }
    >
      <Login />
    </Suspense>
  );
}
