import { PrismaClient, OrderStatus, TrackingStatus } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Gera um conjunto de TrackingEvent iniciais para um Tracking recém-criado,
 * baseado no estado atual da Order.
 *
 * Pode ser chamada logo após criar o Tracking.
 */
export async function seedTrackingEventsFromOrder(orderId: string) {
  // 1. Carrega order + tracking atual
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      Tracking: true,
    },
  });

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  const tracking = order.Tracking;
  if (!tracking) {
    // Regra de negócio: se não existe tracking, não faz nada.
    return;
  }

  // 2. Verifica se já existem eventos para esse tracking
  const existingEventsCount = await prisma.trackingEvent.count({
    where: { tracking_id: tracking.id },
  });

  if (existingEventsCount > 0) {
    // Já tem histórico, não vamos duplicar.
    return;
  }

  const now = new Date();
  const eventsToCreate: {
    status: TrackingStatus;
    description: string;
    event_time: Date;
    location?: string | null;
  }[] = [];

  // 3. Sempre cria um evento base de criação do tracking
  eventsToCreate.push({
    status: TrackingStatus.CREATED,
    description: "Tracking has been created.",
    event_time: order.created_at, // ou tracking.created_at
  });

  // 4. Se a order já estiver ao menos paga
  if (
    order.status === OrderStatus.PAID ||
    order.status === OrderStatus.FULFILLED ||
    order.status === OrderStatus.SHIPPED ||
    order.status === OrderStatus.DELIVERED
  ) {
    eventsToCreate.push({
      status: TrackingStatus.CREATED,
      description: "Order payment has been confirmed.",
      event_time: order.created_at, // sem histórico, usamos created_at como aproximação
    });
  }

  // 5. Se a order estiver enviada ou além disso
  if (
    order.status === OrderStatus.SHIPPED ||
    order.status === OrderStatus.DELIVERED ||
    order.status === OrderStatus.FULFILLED
  ) {
    eventsToCreate.push({
      status: TrackingStatus.IN_TRANSIT,
      description: "Order has been shipped and is in transit.",
      event_time: order.shipped_at ?? now,
    });
  }

  // 6. Se a order estiver marcada como entregue
  if (order.status === OrderStatus.DELIVERED) {
    eventsToCreate.push({
      status: TrackingStatus.DELIVERED,
      description: "Order has been delivered to the recipient.",
      event_time: now, // sem data exata de entrega → aproxima
    });
  }

  if (eventsToCreate.length === 0) {
    return;
  }

  // 7. Cria todos os TrackingEvent em batch
  await prisma.trackingEvent.createMany({
    data: eventsToCreate.map((ev: any) => ({
      tracking_id: tracking.id,
      status: ev.status,
      description: ev.description,
      event_time: ev.event_time,
      location: ev.location ?? null,
    })),
  });

  // 8. Atualiza last_event_at no Tracking com o mais recente event_time
  const lastEventTime = eventsToCreate
    .map((e: any) => e.event_time)
    .sort((a, b) => b.getTime() - a.getTime())[0];

  await prisma.tracking.update({
    where: { id: tracking.id },
    data: {
      last_event_at: lastEventTime,
    },
  });
}
