import { PrismaClient } from "@prisma/client";
import { fetchShopifyOrders, fetchShopifyProducts } from "@/lib/shopify-sync";
import { upsertOrderFromShopify } from "@/lib/upsert-order";

const prisma = new PrismaClient();

export interface SyncOptions {
  shopDomain: string;
  sellerId: string;
  onlyOrders?: boolean;
  onlyProducts?: boolean;
}

export interface SyncResult {
  success: boolean;
  importedOrders: number;
  importedProducts: number;
  errors: string[];
}

/**
 * Função principal para sincronizar dados do Shopify
 */
export async function syncShopifyData(
  options: SyncOptions
): Promise<SyncResult> {
  const {
    shopDomain,
    sellerId,
    onlyOrders = false,
    onlyProducts = false,
  } = options;
  const errors: string[] = [];
  let importedOrders = 0;
  let importedProducts = 0;

  try {
    // Sincronizar produtos (se não for apenas pedidos)
    if (!onlyOrders) {
      try {
        const productsResult = await syncShopifyProducts(shopDomain);
        importedProducts = productsResult.importedProducts;
      } catch (error: any) {
        errors.push(`Products sync error: ${error.message}`);
        console.error("Error syncing products:", error);
      }
    }

    // Sincronizar pedidos (se não for apenas produtos)
    if (!onlyProducts) {
      try {
        const ordersResult = await syncShopifyOrders(shopDomain, sellerId);
        importedOrders = ordersResult.importedOrders;
      } catch (error: any) {
        errors.push(`Orders sync error: ${error.message}`);
        console.error("Error syncing orders:", error);
      }
    }

    // Atualizar último horário de sincronização
    try {
      await updateLastSyncTime(shopDomain);
    } catch (error: any) {
      errors.push(`Failed to update sync time: ${error.message}`);
    }

    return {
      success: errors.length === 0,
      importedOrders,
      importedProducts,
      errors,
    };
  } catch (error: any) {
    console.error("Unexpected error in syncShopifyData:", error);
    return {
      success: false,
      importedOrders: 0,
      importedProducts: 0,
      errors: [`Unexpected error: ${error.message}`],
    };
  }
}

/**
 * Sincroniza apenas produtos do Shopify
 */
export async function syncShopifyProducts(shopDomain: string) {
  const shopifyProducts = await fetchShopifyProducts(shopDomain);
  let importedProducts = 0;

  for (const p of shopifyProducts) {
    // Cada produto tem variantes; vamos usar a primeira variante p/ preço e SKU
    const variant = (p.variants && p.variants[0]) || null;
    const sku = variant?.sku || String(p.id);
    const price = variant?.price ? Number(variant.price) : 0;

    await prisma.product.upsert({
      where: { sku },
      update: {
        name: p.title,
        price,
        updated_at: new Date(),
      },
      create: {
        sku,
        name: p.title,
        price,
        created_at: new Date(),
        updated_at: new Date(),
      },
    });

    importedProducts++;
  }

  return { importedProducts, totalProducts: shopifyProducts.length };
}

/**
 * Sincroniza apenas pedidos do Shopify
 */
export async function syncShopifyOrders(shopDomain: string, sellerId: string) {
  // ✅ BUSCAR O ID DA LOJA DO BANCO DE DADOS
  const shopifyStore = await prisma.shopifyStore.findUnique({
    where: { shopDomain },
    select: { id: true },
  });

  if (!shopifyStore) {
    throw new Error(`Shopify store not found for domain: ${shopDomain}`);
  }

  const shopifyOrders = await fetchShopifyOrders(shopDomain);
  let importedOrders = 0;

  for (const order of shopifyOrders) {
    // ✅ PASSA O ID DA LOJA COMO TERCEIRO PARÂMETRO
    await upsertOrderFromShopify(order, sellerId, shopifyStore.id);
    importedOrders++;
  }

  return { importedOrders, totalOrders: shopifyOrders.length };
}

/**
 * Atualiza o horário da última sincronização
 */
export async function updateLastSyncTime(shopDomain: string) {
  await prisma.shopifyStore.update({
    where: { shopDomain },
    data: {
      lastSyncAt: new Date(),
      lastSyncError: null,
    },
  });
}

/**
 * Registra um erro de sincronização
 */
export async function logSyncError(shopDomain: string, error: string) {
  await prisma.shopifyStore.update({
    where: { shopDomain },
    data: {
      lastSyncAt: new Date(),
      lastSyncError: error.substring(0, 500), // Limita o tamanho do erro
    },
  });
}

/**
 * Obtém todas as lojas Shopify ativas de um vendedor
 */
export async function getActiveShopifyStores(sellerId: string) {
  return await prisma.shopifyStore.findMany({
    where: {
      userId: sellerId,
      is_active: true,
    },
  });
}

/**
 * Valida se uma loja Shopify existe e está ativa
 */
export async function validateShopifyStore(
  shopDomain: string,
  sellerId: string
) {
  const store = await prisma.shopifyStore.findFirst({
    where: {
      shopDomain,
      userId: sellerId,
      is_active: true,
    },
  });

  if (!store) {
    throw new Error(`Store ${shopDomain} not found or inactive`);
  }

  return store;
}
