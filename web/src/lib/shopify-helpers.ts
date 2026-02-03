import { shopify } from "@/lib/shopify";

/**
 * Normalize and validate Shopify shop domain
 */
export function normalizeShopDomain(shop: string): string {
  let normalized = shop.trim().toLowerCase();

  // Remove trailing slash
  if (normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }

  // Remove protocol
  if (normalized.startsWith("https://")) {
    normalized = normalized.slice("https://".length);
  } else if (normalized.startsWith("http://")) {
    normalized = normalized.slice("http://".length);
  }

  return normalized;
}

/**
 * Validate if shop domain is valid Shopify domain
 */
export function isValidShopDomain(shop: string): boolean {
  return shop.endsWith(".myshopify.com");
}

/**
 * Create Shopify session object from stored data
 */
export function createShopifySession(
  shopDomain: string,
  accessToken: string,
  scope?: string
): any {
  return {
    id: `offline_${shopDomain}`,
    shop: shopDomain,
    state: "offline",
    isOnline: false,
    accessToken,
    scope: scope || process.env.SHOPIFY_API_SCOPES || "",
  };
}

/**
 * Test if Shopify session/token is valid
 */
export async function testShopifySession(session: any): Promise<boolean> {
  try {
    const client = new shopify.clients.Rest({ session });
    await client.get({ path: "shop" });
    return true;
  } catch (error: any) {
    console.error(
      `[Shopify] Session test failed for ${session.shop}:`,
      error.message
    );
    return false;
  }
}

/**
 * Create mock request/response objects for Shopify library
 */
export function createMockRequestResponse(request: Request, url: URL) {
  const headersObj = Object.fromEntries(request.headers.entries());

  const rawRequest: any = {
    method: request.method,
    url: url.pathname + url.search,
    headers: headersObj,
  };

  const setCookies: string[] = [];
  let redirectLocation: string | null = null;
  let statusCode = 200;
  const headersOut: Record<string, string | string[]> = {};

  const rawResponse: any = {
    statusCode,
    setHeader: (name: string, value: string | string[]) => {
      const lower = name.toLowerCase();

      if (lower === "set-cookie") {
        if (Array.isArray(value)) setCookies.push(...value);
        else setCookies.push(value);
      } else if (lower === "location") {
        redirectLocation = Array.isArray(value) ? value[0] : value;
        headersOut["location"] = redirectLocation;
      } else {
        headersOut[lower] = value;
      }
    },
    getHeader: (name: string) => {
      const lower = name.toLowerCase();
      if (lower === "set-cookie") return setCookies;
      if (lower === "location") return redirectLocation;
      return headersOut[lower];
    },
    getHeaders: () => {
      const headers: Record<string, any> = { ...headersOut };
      if (setCookies.length) headers["set-cookie"] = setCookies;
      if (redirectLocation) headers["location"] = redirectLocation;
      return headers;
    },
    writeHead: (code: number, headers?: Record<string, any>) => {
      statusCode = code;
      rawResponse.statusCode = code;
      if (headers) {
        Object.entries(headers).forEach(([key, value]) =>
          rawResponse.setHeader(key, value as any)
        );
      }
    },
    end: () => {},
  };

  return {
    rawRequest,
    rawResponse,
    setCookies,
    getRedirectLocation: () =>
      redirectLocation ||
      rawResponse.getHeader?.("Location") ||
      rawResponse.getHeaders?.().location,
  };
}
