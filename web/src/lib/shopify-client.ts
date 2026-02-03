import { shopify } from "@/lib/shopify";
// import { PrismaClient } from "@prisma/client";
import { Session } from "@shopify/shopify-api";
import { prisma } from "@/lib/prisma";

// const prisma = new PrismaClient();

export async function getShopifyRestClient(shopDomain: string) {
  const store = await prisma.shopifyStore.findFirst({
    where: { shopDomain },
  });

  if (!store) {
    throw new Error(`No ShopifyStore configured for ${shopDomain}`);
  }

  // Cria uma Session válida para o tipo que o RestClient espera
  const session = new Session({
    id: `offline_${shopDomain}`,
    shop: shopDomain,
    state: "offline",
    isOnline: false,
    scope: store.scope,
    accessToken: store.accessToken,
  });

  const client = new shopify.clients.Rest({
    session,
  });

  return client;
}
