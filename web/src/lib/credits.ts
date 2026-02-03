// import { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// const prisma = new PrismaClient();

/**
 * Verifica quantos créditos disponíveis o seller tem
 */
export async function getAvailableCredits(sellerId: string): Promise<number> {
  return await prisma.trackingCredit.count({
    where: {
      seller_id: sellerId,
      consumed_at: null,
    },
  });
}

/**
 * Consome um crédito (FIFO)
 * Retorna o crédito consumido ou null se não houver créditos
 */
export async function consumeCredit(sellerId: string) {
  const credit = await prisma.trackingCredit.findFirst({
    where: {
      seller_id: sellerId,
      consumed_at: null,
    },
    orderBy: {
      purchased_at: "asc",
    },
  });

  if (!credit) {
    return null;
  }

  return await prisma.trackingCredit.update({
    where: { id: credit.id },
    data: {
      consumed_at: new Date(),
    },
  });
}

/**
 * Adiciona créditos para um seller após pagamento
 */
export async function addCredits(
  sellerId: string,
  paymentId: string,
  quantity: number,
  unitPrice: number
) {
  const now = new Date();
  const credits = Array.from({ length: quantity }, () => ({
    seller_id: sellerId,
    payment_id: paymentId,
    unit_price: unitPrice,
    purchased_at: now,
  }));

  return await prisma.trackingCredit.createMany({
    data: credits,
  });
}

/**
 * Obtém estatísticas de créditos do seller
 */
export async function getCreditStats(sellerId: string) {
  const [available, consumed, total] = await Promise.all([
    prisma.trackingCredit.count({
      where: { seller_id: sellerId, consumed_at: null },
    }),
    prisma.trackingCredit.count({
      where: { seller_id: sellerId, consumed_at: { not: null } },
    }),
    prisma.trackingCredit.count({
      where: { seller_id: sellerId },
    }),
  ]);

  return { available, consumed, total };
}

