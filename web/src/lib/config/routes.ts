// Todas as rotas públicas (web e API)
export const PUBLIC_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/terms",
  "/privacy",

  // Rotas de API públicas
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/validate-reset-token",
  "/api/public",
  "/api/public/",
  "/api/public/tracking",
  "/api/webhooks",
  "/api/webhooks/",
  "/api/webhooks/asaas",
  "/api/health",
  "/api/configuration/image-sidebar",
  "/api/configuration/image-logo-main",
  "/api/shopify/start",
  "/api/shopify/callback",
  "/api/integrations/shopify/reconnect-link",

  "/api/seed",
  "/api/seed/",

  // Rotas web públicas
  "/tracking",
  "/_next",
  "/favicon.ico",
  "/integration",
  "/auth/shopify/done",
  "/tracking/[code]",
];

// Todas as rotas que requerem autenticação
export const PROTECTED_ROUTES = [
  "/api/configuration",
  "/dashboard",
  "/api/shopify/store",
  "/orders",
  "/credits",
  "/settings",
  "/reports",
  "/users",
  "/api/credits/",
  "/api/tracking/",
  "/api/orders/",
  "/api/order-details",
  "/api/auth/me",
  "/api/auth/logout",
  "/api/credits/metrics",
  "/api/tracking/metrics",
  "/api/tracking/search",
  "/api/tracking/generate",
  "/api/payments/asaas/checkout",
  "/api/reports",
  "/api/configuration/image-upload",
  "/api/integrations/shopify/store",
  "/api/orders/cancel",
  "/api/user",
  "/api/user/[id]",
  "/api/users/",
  "/api/users/all",
  "/api/user/language",
];

// Rotas que requerem role ADMIN
export const ADMIN_ROUTES = [
  "/dashboard/admin",
  "/settings",
  "/users",
  "/reports",
  "/dashboard?page=settings",
];

// Rotas que requerem alguma autenticação (mas não necessariamente admin)
export const ALL_AUTH_ROUTES = [
  ...PROTECTED_ROUTES.filter(
    (route) =>
      !ADMIN_ROUTES.some((adminRoute) => {
        const routeWithoutQuery = route.split("?")[0];
        const adminRouteWithoutQuery = adminRoute.split("?")[0];
        return routeWithoutQuery === adminRouteWithoutQuery;
      })
  ),
];

// Configuração adicional para permissões baseadas em query params
export const ROUTE_PERMISSIONS = {
  "/dashboard": {
    queryParams: {
      "page=settings": ["ADMIN"],
      // 'page=users': ['ADMIN'],
      "page=reports": ["SELLER"],
      "page=credits": ["SELLER"], //, 'ADMIN', 'USER'],
      "page=orders": ["SELLER"], //, 'ADMIN', 'USER'],
      "": ["SELLER"], //, 'ADMIN', 'USER'],
    },
  },
};
