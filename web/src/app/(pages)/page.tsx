"use client";

import { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Box,
  Button,
  Container,
  Stack,
  Typography,
  Paper,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useSearchParams } from "next/navigation";
import {
  LanguageSelector,
  Language,
} from "@/components/language/LanguageSelector";
import { useLanguageDetection } from "@/hooks/useLanguageDetection";
import { getLogoImagePath } from "@/utils/image-utils";

const COLORS = {
  primary: "#113a5b",
  primaryHover: "#0f314d",
} as const;

const FORM_CONFIG = {
  maxWidth: 520,
  imageMaxWidth: 520,
} as const;

// Componente interno que usa useSearchParams
function LandingContent() {
  const theme = useTheme();
  const downMd = useMediaQuery(theme.breakpoints.down("md"));
  const searchParams = useSearchParams();

  const { currentLanguage, setCurrentLanguage, isInitialized } =
    useLanguageDetection({
      searchParams,
    });

  // Adicionar estados para a logo
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [isLoadingLogo, setIsLoadingLogo] = useState(false);

  // Textos baseados no idioma atual
  const getText = () => {
    if (currentLanguage === "PORTUGUESE") {
      return {
        title: "Conecte seus dados de logística em um só lugar",
        subtitle:
          "Uma plataforma segura para centralizar seus dados de frete, automatizar operações diárias e integrar-se perfeitamente com seus sistemas existentes.",
        loginButton: "Ir para login",
        integrationsButton: "Ver integrações",
        companyName: process.env.NEXT_PUBLIC_TITLE,
      };
    } else {
      return {
        title: "Connect your logistics data in one place",
        subtitle:
          "A secure platform to centralize your freight data, automate daily operations, and integrate seamlessly with your existing systems.",
        loginButton: "Go to login",
        integrationsButton: "View integrations",
        companyName: process.env.NEXT_PUBLIC_TITLE,
      };
    }
  };

  // Função para quando o idioma é alterado no modo local
  const handleLanguageChange = (newLanguage: Language) => {
    console.log("LandingPage: Idioma alterado:", newLanguage);
    setCurrentLanguage(newLanguage);
  };

  // Adicionar useEffect para carregar a logo
  useEffect(() => {
    async function loadLogo() {
      if (!isInitialized) return;

      try {
        setIsLoadingLogo(true);
        const path = await getLogoImagePath();
        setLogoPath(path);
      } catch (error) {
        console.error("Erro ao carregar logo:", error);
        setLogoPath(null); // Não mostrar nada em caso de erro
      } finally {
        setIsLoadingLogo(false);
      }
    }

    loadLogo();
  }, [isInitialized]);

  const texts = getText();

  if (!isInitialized) {
    return (
      <Container
        maxWidth="lg"
        sx={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "#FDFDFD",
        }}
      >
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </Container>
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
          triggerChangeOnInit={true}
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
            gridTemplateColumns: { xs: "1fr", md: "1.2fr 1fr" },
            alignItems: "center",
            gap: { xs: 3, md: 6 },
            bgcolor: "#FDFDFD",
          }}
        >
          {/* Left side - content */}
          <Box
            sx={{ px: { md: 4 } }}
            component="section"
            aria-label="Product overview"
          >
            <Stack spacing={4} sx={{ maxWidth: FORM_CONFIG.maxWidth }}>
              <Box>
                <Typography
                  variant="overline"
                  sx={{
                    letterSpacing: 3,
                    fontWeight: 700,
                    color: COLORS.primary,
                  }}
                >
                  {texts.companyName}
                </Typography>

                <Typography
                  variant="h3"
                  component="h1"
                  sx={{
                    mt: 1,
                    fontWeight: 700,
                    letterSpacing: 1,
                  }}
                >
                  {texts.title}
                </Typography>

                <Typography
                  variant="body1"
                  color="text.secondary"
                  sx={{ mt: 1.5, maxWidth: 420 }}
                >
                  {texts.subtitle}
                </Typography>
              </Box>

              {/* Call to actions */}
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ mt: 1 }}
              >
                <Button
                  component={Link}
                  href="/login"
                  variant="contained"
                  size="large"
                  sx={{
                    textTransform: "none",
                    borderRadius: 1.8,
                    height: 46,
                    px: 4,
                    bgcolor: COLORS.primary,
                    ":hover": { bgcolor: COLORS.primaryHover },
                  }}
                >
                  {texts.loginButton}
                </Button>

                <Button
                  component={Link}
                  href="/integration"
                  variant="outlined"
                  size="large"
                  sx={{
                    textTransform: "none",
                    borderRadius: 1.8,
                    height: 46,
                    px: 4,
                    borderColor: COLORS.primary,
                    color: COLORS.primary,
                    ":hover": {
                      borderColor: COLORS.primaryHover,
                      bgcolor: "rgba(17,58,91,0.04)",
                    },
                  }}
                >
                  {texts.integrationsButton}
                </Button>
              </Stack>
            </Stack>
          </Box>

          {/* Right side - logo / visual */}
          {/* Modificado: Renderizar apenas se logoPath existir e não estiver carregando */}
          {!isLoadingLogo && logoPath && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                py: { xs: 2, md: 6 },
              }}
              component="aside"
              aria-label="Company brand"
            >
              <Box
                sx={{
                  width: { xs: "70%", sm: "60%", md: "75%" },
                  maxWidth: FORM_CONFIG.imageMaxWidth,
                  aspectRatio: "1.1 / 1",
                  position: "relative",
                }}
              >
                <Image
                  src={logoPath}
                  alt={process.env.NEXT_PUBLIC_TITLE || ""}
                  fill
                  sizes="(max-width: 900px) 70vw, 520px"
                  style={{ objectFit: "contain" }}
                  priority={!downMd}
                />
              </Box>
            </Box>
          )}
        </Paper>
      </Container>
    </>
  );
}

// Componente principal que envolve tudo em Suspense
export default function LandingPage() {
  return (
    <Suspense
      fallback={
        <Container
          maxWidth="lg"
          sx={{
            minHeight: "100dvh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "#FDFDFD",
          }}
        >
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </Container>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
