import { PrismaClient, TrackingStatus, OrderStatus } from "@prisma/client";
import { Session } from "@shopify/shopify-api";
import { shopify } from "@/lib/shopify";
import { generateTrackingCode } from "@/utils/tracking";

const prisma = new PrismaClient();

export interface GenerateTrackingResult {
  tracking: {
    id: string;
    code: string;
    carrier: string;
    status: TrackingStatus;
    estimated_delivery_date: Date | null;
    last_event_at: Date | null;
    country: string;
    region: string | null;
    order_id: string;
    created_at: Date;
    updated_at: Date;
  };
  trackingEvent: {
    id: string;
    status: TrackingStatus;
    description: string;
    event_time: Date;
    location: string | null;
    tracking_id: string;
    created_at: Date;
    updated_at: Date;
  };
}

export interface GenerateTrackingOptions {
  orderId: string;
  sellerId: string;
  userEmail?: string;
  estimatedDeliveryDays?: number;
  sendToShopify?: boolean;
  // Opcional: especificar qual shopDomain usar
  shopifyStoreDomain?: string;
}

/**
 * ✅ FUNÇÃO PRINCIPAL: Gera tracking + Shopify (opcional)
 */
export async function generateTrackingForOrder(
  options: GenerateTrackingOptions
): Promise<GenerateTrackingResult> {
  const {
    orderId,
    sellerId,
    userEmail,
    estimatedDeliveryDays = 5,
    sendToShopify = false,
    shopifyStoreDomain, // Nova opção: shopDomain específico
  } = options;

  // 1. Validações
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      Tracking: true,
      OrderEvents: {
        orderBy: { event_time: "desc" },
        take: 1,
      },
      customer: {
        select: { name: true, email: true, phone: true },
      },
    },
  });

  if (!order) {
    throw new Error("Order not found");
  }

  if (order.seller_id !== sellerId) {
    throw new Error("Unauthorized: Order does not belong to seller");
  }

  if (order.Tracking) {
    throw new Error("Tracking already exists for this order");
  }

  // 2. Verifica crédito disponível
  const availableCredit = await prisma.trackingCredit.findFirst({
    where: {
      seller_id: sellerId,
      consumed_at: null,
    },
    orderBy: { purchased_at: "asc" },
  });

  if (!availableCredit) {
    throw new Error("Insufficient tracking credits");
  }

  // 3. Determina país e seleciona carrier
  const now = new Date();
  const shippingCountry = order.shipping_country || "US";
  const shippingRegion =
    order.shipping_state || (order.shipping_address as any)?.province || null;
  const selectedCarrier = await selectRandomCarrier(shippingCountry);
  const estimatedDelivery = addBusinessDays(now, estimatedDeliveryDays);

  // 4. Transação completa
  const result = await prisma.$transaction(async (tx) => {
    const tracking = await tx.tracking.create({
      data: {
        code: generateTrackingCode(),
        carrier: selectedCarrier,
        status: TrackingStatus.CREATED,
        estimated_delivery_date: estimatedDelivery,
        last_event_at: now,
        order_id: orderId,
        country: shippingCountry,
        region: shippingRegion,
      },
    });

    const trackingEvent = await tx.trackingEvent.create({
      data: {
        status: TrackingStatus.CREATED,
        description: `Tracking number generated - ${selectedCarrier}`,
        event_time: now,
        location: "Distribution Center",
        tracking_id: tracking.id,
      },
    });

    // Atualiza last_event_at (mantém nullable)
    await tx.tracking.update({
      where: { id: tracking.id },
      data: { last_event_at: now },
    });

    const currentOrderStatus = order.status;
    if (currentOrderStatus !== OrderStatus.SHIPPED) {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.SHIPPED,
          shipped_at: now,
        },
      });
    }

    await tx.orderEvent.create({
      data: {
        order_id: orderId,
        status: OrderStatus.SHIPPED,
        note: `Tracking created: ${tracking.code} (${selectedCarrier})`,
        event_time: now,
      },
    });

    await tx.trackingCredit.update({
      where: { id: availableCredit.id },
      data: { consumed_at: now },
    });

    return {
      tracking,
      trackingEvent,
    };
  });

  // 5. Shopify sync (se solicitado)
  if (sendToShopify) {
    try {
      await sendTrackingToShopifyForOrder({
        orderId,
        sellerId,
        trackingCode: result.tracking.code,
        trackingCompany: result.tracking.carrier,
        trackingUrl: `${process.env.DOMAIN_URL}/tracking/${result.tracking.code}`,
        shopifyStoreDomain, // Passar o shopDomain opcional
      });
    } catch (shopifyError) {
      console.error("Shopify sync failed:", shopifyError);
      // Registrar erro no log do sistema
      await prisma.systemLog.create({
        data: {
          level: "ERROR",
          source: "SHOPIFY_SYNC",
          message: `Failed to send tracking to Shopify for order ${orderId}`,
          context: {
            error: String(shopifyError),
            orderId,
            sellerId,
            trackingCode: result.tracking.code,
          },
          user_id: sellerId,
          order_id: orderId,
          tracking_id: result.tracking.id,
        },
      });
      // Não falha a geração do tracking
    }
  }

  return result;
}

// ========== SHOPIFY FUNCTIONS ATUALIZADAS ==========
export async function sendTrackingToShopifyForOrder(params: {
  orderId: string;
  sellerId: string;
  trackingCode: string;
  trackingCompany: string;
  trackingUrl?: string;
  shopifyStoreDomain?: string; // Nova opção
}): Promise<void> {
  // Obter cliente Shopify com suporte a múltiplas lojas
  const { client, shopDomain, store } = await getShopifyRestClientForSeller(
    params.sellerId,
    params.shopifyStoreDomain // Passar shopDomain específico se fornecido
  );

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    select: { external_id: true },
  });

  if (!order) throw new Error("Order not found");

  const fulfillmentOrderId = await getFirstFulfillmentOrderId({
    client,
    shopifyOrderId: order.external_id,
  });

  if (fulfillmentOrderId) {
    await sendTrackingToShopify({
      client,
      fulfillmentOrderId,
      trackingCode: params.trackingCode,
      trackingCompany: params.trackingCompany,
      trackingUrl: params.trackingUrl,
      notifyCustomer: true,
    });

    // Registrar sucesso no log
    await prisma.systemLog.create({
      data: {
        level: "INFO",
        source: "SHOPIFY_SYNC",
        message: `Successfully sent tracking to Shopify for order ${params.orderId}`,
        context: {
          shopDomain,
          trackingCode: params.trackingCode,
          fulfillmentOrderId,
        },
        user_id: params.sellerId,
        order_id: params.orderId,
      },
    });
  } else {
    console.warn(
      `No fulfillment order found for Shopify order ${order.external_id}`
    );
  }
}

// Função atualizada para lidar com múltiplas lojas
interface ShopifyClientResult {
  client: InstanceType<typeof shopify.clients.Rest>;
  shopDomain: string;
  store: {
    id: number;
    shopDomain: string;
    accessToken: string;
    scope: string;
  };
}

async function getShopifyRestClientForSeller(
  userId: string,
  preferredShopDomain?: string
): Promise<ShopifyClientResult> {
  // Se um shopDomain específico foi fornecido, usar ele
  if (preferredShopDomain) {
    const store = await prisma.shopifyStore.findFirst({
      where: {
        userId,
        shopDomain: preferredShopDomain,
        is_active: true,
      },
    });

    if (!store) {
      throw new Error(
        `No active Shopify store found for userId=${userId} and shopDomain=${preferredShopDomain}`
      );
    }

    return createShopifyClientFromStore(store);
  }

  // Se não, usar a primeira loja ativa
  const store = await prisma.shopifyStore.findFirst({
    where: {
      userId,
      is_active: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (!store) {
    throw new Error(`No active Shopify stores found for userId=${userId}`);
  }

  return createShopifyClientFromStore(store);
}

// Função auxiliar para criar cliente a partir de uma store
function createShopifyClientFromStore(store: any): ShopifyClientResult {
  const session = new Session({
    id: `offline_${store.shopDomain}`,
    shop: store.shopDomain,
    state: "offline",
    isOnline: false,
    scope: store.scope,
    accessToken: store.accessToken,
  });

  const client = new shopify.clients.Rest({ session });

  return {
    client,
    shopDomain: store.shopDomain,
    store: {
      id: store.id,
      shopDomain: store.shopDomain,
      accessToken: store.accessToken,
      scope: store.scope,
    },
  };
}

// Função para obter todas as lojas ativas de um seller
async function getAllShopifyStoresForSeller(userId: string) {
  return prisma.shopifyStore.findMany({
    where: {
      userId,
      is_active: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

// Versão alternativa: tentar enviar para todas as lojas (se aplicável)
async function sendTrackingToAllShopifyStores(params: {
  sellerId: string;
  orderExternalId: string;
  trackingCode: string;
  trackingCompany: string;
  trackingUrl?: string;
}): Promise<void> {
  const stores = await getAllShopifyStoresForSeller(params.sellerId);

  for (const store of stores) {
    try {
      const { client } = createShopifyClientFromStore(store);

      const fulfillmentOrderId = await getFirstFulfillmentOrderId({
        client,
        shopifyOrderId: params.orderExternalId,
      });

      if (fulfillmentOrderId) {
        await sendTrackingToShopify({
          client,
          fulfillmentOrderId,
          trackingCode: params.trackingCode,
          trackingCompany: params.trackingCompany,
          trackingUrl: params.trackingUrl,
          notifyCustomer: true,
        });

        console.log(`Tracking sent successfully to ${store.shopDomain}`);
        break; // Para após sucesso na primeira loja que encontrar o pedido
      }
    } catch (error) {
      console.error(`Failed to send tracking to ${store.shopDomain}:`, error);
      // Continuar tentando com as próximas lojas
    }
  }
}

async function getFirstFulfillmentOrderId(params: {
  client: InstanceType<typeof shopify.clients.Rest>;
  shopifyOrderId: string;
}): Promise<string | null> {
  const { client, shopifyOrderId } = params;
  const response = await client.get({
    path: `orders/${shopifyOrderId}/fulfillment_orders`,
  });
  const fulfillmentOrders = (response.body as any).fulfillment_orders as
    | Array<{ id: number }>
    | undefined;
  return fulfillmentOrders?.[0]?.id ? String(fulfillmentOrders[0].id) : null;
}

async function sendTrackingToShopify(params: {
  client: InstanceType<typeof shopify.clients.Rest>;
  fulfillmentOrderId: string;
  trackingCode: string;
  trackingCompany?: string;
  trackingUrl?: string | null;
  notifyCustomer?: boolean;
}) {
  const {
    client,
    fulfillmentOrderId,
    trackingCode,
    trackingCompany = "Correios",
    trackingUrl = null,
    notifyCustomer = true,
  } = params;

  await client.post({
    path: "fulfillments",
    data: {
      fulfillment: {
        notify_customer: notifyCustomer,
        tracking_info: {
          number: trackingCode,
          company: trackingCompany,
          url: trackingUrl ?? undefined,
        },
        line_items_by_fulfillment_order: [
          { fulfillment_order_id: Number(fulfillmentOrderId) },
        ],
      },
    },
  });
}

// ========== UTILITÁRIOS ==========
function addBusinessDays(start: Date, days: number): Date {
  const d = new Date(start);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      added++;
    }
  }
  return d;
}

async function getAvailableCarriersByCountry(
  country: string
): Promise<string[]> {
  try {
    const configs = await prisma.trackingScriptConfig.findMany({
      where: { country: country.toUpperCase() },
      select: { carrier: true },
      distinct: ["carrier"],
    });
    const carriers = configs.map((config: any) => config.carrier);
    return carriers.length > 0 ? carriers : ["Standard", "Economy", "Express"];
  } catch (error) {
    console.error(`Error fetching carriers for ${country}:`, error);
    return ["Standard", "Economy", "Express"];
  }
}

async function selectRandomCarrier(country: string): Promise<string> {
  const carriers = await getAvailableCarriersByCountry(country);
  const randomIndex = Math.floor(Math.random() * carriers.length);
  return carriers[randomIndex];
}

export async function getRemainingCredits(sellerId: string): Promise<number> {
  return prisma.trackingCredit.count({
    where: {
      seller_id: sellerId,
      consumed_at: null,
    },
  });
}

// Exportar novas funções
export {
  getAllShopifyStoresForSeller,
  sendTrackingToAllShopifyStores,
  getShopifyRestClientForSeller,
};
