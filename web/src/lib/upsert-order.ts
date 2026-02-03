import { PrismaClient, OrderStatus, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

export async function upsertOrderFromShopify(
  shopifyOrder: any,
  sellerId: string,
  shopifyStoreId: number // ✅ NOVO PARÂMETRO
) {
  // 1. Customer (por email) - MANTIDO
  const customerEmail =
    shopifyOrder.email ||
    shopifyOrder.customer?.email ||
    "no-email@example.com";

  const customerName = shopifyOrder.customer
    ? `${shopifyOrder.customer.first_name ?? ""} ${
        shopifyOrder.customer.last_name ?? ""
      }`.trim() || "Cliente Shopify"
    : "Cliente Shopify";

  const customer = await prisma.customer.upsert({
    where: { email: customerEmail },
    update: {
      name: customerName,
      phone: shopifyOrder.customer?.phone ?? shopifyOrder.phone ?? null,
    },
    create: {
      name: customerName,
      email: customerEmail,
      phone: shopifyOrder.customer?.phone ?? shopifyOrder.phone ?? null,
    },
  });

  // 2. Address - MANTIDO (endereço separado do customer)
  const ship = shopifyOrder.shipping_address;
  if (ship) {
    const existingAddress = await prisma.address.findFirst({
      where: {
        customer_id: customer.id,
        line1: [ship.address1, ship.address2].filter(Boolean).join(" - "),
        city: ship.city ?? "",
        zip: ship.zip ?? "",
      },
    });

    if (!existingAddress) {
      await prisma.address.create({
        data: {
          customer_id: customer.id,
          line1: [ship.address1, ship.address2].filter(Boolean).join(" - "),
          line2: ship.company ?? undefined,
          city: ship.city ?? "",
          state: ship.province ?? "",
          zip: ship.zip ?? "",
          country: ship.country ?? "",
        },
      });
    }
  }

  // ✅ 3. EXTRAI E NORMALIZA ENDEREÇO para campos indexados do Order
  const extractAddressFields = (address: any) => {
    if (!address) return {};

    let country =
      address.country_code?.toUpperCase() ||
      address.country?.toUpperCase() ||
      "US";
    if (country === "UNITED STATES") country = "US";

    return {
      shipping_address: address, // ✅ JSON completo
      billing_address: shopifyOrder.billing_address || null,
      shipping_country: country,
      shipping_state: address.province || address.state,
      shipping_zip: address.zip,
      shipping_city: address.city,
    };
  };

  const addressFields = extractAddressFields(ship);

  console.log(
    `[UPSERT ORDER] ${shopifyOrder.name}: ${addressFields.shipping_country}/${addressFields.shipping_state}`
  );

  // 4. Status e Data de Envio - MANTIDO
  const fulfillmentStatus = shopifyOrder.fulfillment_status;
  const newStatusFromShopify: OrderStatus =
    shopifyOrder.financial_status === "paid"
      ? "PAID"
      : shopifyOrder.financial_status === "refunded"
      ? "CANCELLED"
      : "PENDING";

  let shippedAt: Date | null = null;
  if (
    fulfillmentStatus === "fulfilled" &&
    shopifyOrder.fulfillments?.length > 0
  ) {
    shippedAt = new Date(shopifyOrder.fulfillments[0].created_at);
  }

  // 5. Busca order existente - MANTIDO
  const existingOrder = await prisma.order.findUnique({
    where: { external_id: String(shopifyOrder.id) },
    select: {
      id: true,
      status: true,
      shipped_at: true,
    },
  });

  const oldStatus = existingOrder?.status ?? null;
  const oldShippedAt = existingOrder?.shipped_at ?? null;

  // 6. Determinar o status final considerando a hierarquia
  let finalStatus: OrderStatus = newStatusFromShopify;

  // Se já existe um pedido, respeitar a hierarquia
  if (oldStatus && oldStatus !== "CANCELLED") {
    const statusHierarchy: OrderStatus[] = [
      "PENDING",
      "PAID",
      "FULFILLED",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    const oldIndex = statusHierarchy.indexOf(oldStatus);
    const newIndex = statusHierarchy.indexOf(newStatusFromShopify);

    // Se o pedido foi enviado, considerar SHIPPED
    if (!oldShippedAt && shippedAt) {
      finalStatus = "SHIPPED";
    }
    // Se for CANCELLED do Shopify, sempre atualizar
    else if (newStatusFromShopify === "CANCELLED") {
      finalStatus = "CANCELLED";
    }
    // Se o novo status é mais avançado na hierarquia, atualizar
    else if (newIndex > oldIndex) {
      finalStatus = newStatusFromShopify;
    }
    // Se for o mesmo status ou mais atrás, manter o atual
    else {
      finalStatus = oldStatus;
    }
  }

  // 7. Order – ✅ COM ENDEREÇO COMPLETO E SHOPIFY STORE ID
  const updateData: any = {
    total_amount: new Prisma.Decimal(shopifyOrder.total_price || 0),
    shipped_at: shippedAt,
    customer_id: customer.id,
    shopify_store_id: shopifyStoreId, // ✅ ADICIONAR STORE ID
    ...addressFields,
  };

  // ✅ SÓ ATUALIZA O STATUS SE FOR DIFERENTE DO ATUAL
  if (oldStatus === null || oldStatus !== finalStatus) {
    updateData.status = finalStatus;
  }

  const order = await prisma.order.upsert({
    where: { external_id: String(shopifyOrder.id) },
    update: updateData,
    create: {
      external_id: String(shopifyOrder.id),
      total_amount: new Prisma.Decimal(shopifyOrder.total_price || 0),
      status: finalStatus, // Usa o status final calculado
      shipped_at: shippedAt,
      seller_id: sellerId,
      customer_id: customer.id,
      shopify_store_id: shopifyStoreId, // ✅ ADICIONAR STORE ID NA CRIAÇÃO
      ...addressFields,
    },
  });

  console.log(
    `[UPSERT ORDER] Synced ${shopifyOrder.name} - Status: ${
      oldStatus || "NEW"
    } → ${finalStatus}`
  );

  // 8. OrderEvent - MANTIDO (com verificação de mudança de status)
  const isNewOrder = oldStatus === null;
  const statusChanged = oldStatus !== null && oldStatus !== finalStatus;

  if (isNewOrder) {
    await prisma.orderEvent.create({
      data: {
        order_id: order.id,
        status: finalStatus,
        note: `Order created from Shopify (ID: ${shopifyOrder.id})`,
        event_time: new Date(shopifyOrder.created_at ?? Date.now()),
      },
    });
  } else if (statusChanged) {
    await prisma.orderEvent.create({
      data: {
        order_id: order.id,
        status: finalStatus,
        note: `Status changed from ${oldStatus} to ${finalStatus} (Shopify sync)`,
      },
    });
  }

  // 9. Shipped event - MANTIDO (só cria se houve mudança)
  if (!oldShippedAt && shippedAt) {
    await prisma.orderEvent.create({
      data: {
        order_id: order.id,
        status: "SHIPPED",
        note: `Order has been shipped (fulfillment_status: ${fulfillmentStatus})`,
        event_time: shippedAt,
      },
    });
  }

  // 10. Items - MANTIDO
  await prisma.orderItem.deleteMany({ where: { order_id: order.id } });

  for (const item of shopifyOrder.line_items ?? []) {
    const sku = item.sku || String(item.product_id);
    const unitPrice = Number(item.price);

    const product = await prisma.product.upsert({
      where: { sku },
      update: {
        name: item.name || item.title,
        price: unitPrice,
      },
      create: {
        sku,
        name: item.name || item.title,
        price: unitPrice,
      },
    });

    await prisma.orderItem.create({
      data: {
        order_id: order.id,
        product_id: product.id,
        quantity: item.quantity,
        unit_price: unitPrice,
      },
    });
  }

  return order;
}

// ✅ Função auxiliar mantida (para uso futuro no frontend)
export function getUSRegion(
  state?: string,
  zipDigit?: string
): string | undefined {
  if (!state && !zipDigit) return undefined;

  const stateRegions: Record<string, string> = {
    // Northeast
    ME: "northeast",
    NH: "northeast",
    VT: "northeast",
    MA: "northeast",
    RI: "northeast",
    CT: "northeast",
    NY: "northeast",
    NJ: "northeast",
    PA: "northeast",
    // South
    DE: "south",
    MD: "south",
    VA: "south",
    WV: "south",
    NC: "south",
    SC: "south",
    GA: "south",
    FL: "south",
    KY: "south",
    TN: "south",
    AL: "south",
    MS: "south",
    AR: "south",
    LA: "south",
    OK: "south",
    TX: "south",
    // Midwest
    OH: "midwest",
    MI: "midwest",
    IN: "midwest",
    IL: "midwest",
    WI: "midwest",
    MN: "midwest",
    IA: "midwest",
    MO: "midwest",
    ND: "midwest",
    SD: "midwest",
    NE: "midwest",
    KS: "midwest",
    // West
    MT: "west",
    ID: "west",
    WY: "west",
    CO: "west",
    NM: "west",
    AZ: "west",
    UT: "west",
    NV: "west",
    CA: "west",
    OR: "west",
    WA: "west",
    AK: "west",
    HI: "west",
  };

  if (state && stateRegions[state.toUpperCase()]) {
    return stateRegions[state.toUpperCase()];
  }

  return undefined;
}
