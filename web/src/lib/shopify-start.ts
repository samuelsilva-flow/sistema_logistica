import { shopify } from "@/lib/shopify";
import { createMockRequestResponse } from "@/lib/shopify-helpers";
import { NextRequest } from "next/server";

export async function startShopifyOAuth(
  request: NextRequest,
  shopDomain: string
) {
  const url = new URL(request.url);
  const { rawRequest, rawResponse, setCookies, getRedirectLocation } =
    createMockRequestResponse(request, url);

  await shopify.auth.begin({
    shop: shopDomain,
    callbackPath: "/api/shopify/callback",
    isOnline: true,
    rawRequest,
    rawResponse,
  });

  const authUrl = getRedirectLocation()!;

  // ✅ FIX: Reescreve cookies com path="/" (funciona em qualquer rota)
  const normalizedCookies = setCookies.map((cookie: any) => {
    const parts = cookie.split(";");
    const nameValue = parts[0];
    const newParts = [nameValue];

    // Remove path restritivo e adiciona path=/
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i].trim().toLowerCase();
      if (
        !part.startsWith("path=") &&
        !part.includes("/api/shopify/callback")
      ) {
        newParts.push(parts[i]);
      }
    }
    newParts.push("path=/");

    return newParts.join(";");
  });

  console.log(
    "Normalized cookies:",
    normalizedCookies.map((c: any) => c.split(";")[0])
  );

  return {
    authUrl,
    setCookies: normalizedCookies, // Cookies com path=/ ✓
  };
}
