import { prisma } from "@/lib/prisma";
import { logSystemEvent } from "@/lib/logging";
import { LogLevel, LogSource, OrderStatus } from "@prisma/client";
import {
  generateTrackingForOrder,
  getRemainingCredits,
} from "@/lib/tracking-generator";
import {
  getBusinessDaysForDelivery,
  isTrackingEmailToCustomerEnabled,
} from "@/lib/configuration";
import { sendTrackingEmailToCustomer } from "@/lib/email-service";

interface AutoTrackingResult {
  success: boolean;
  ordersProcessed: number;
  trackingsCreated: number;
  emailsSent: number;
  creditsConsumed: number;
  errors: string[];
  timestamp: string;
}

interface OrderTrackingResult {
  orderId: string;
  externalId: string;
  trackingId?: string;
  creditsUsed: number;
  success: boolean;
  error?: string;
}

/**
 * Serviço principal que verifica configurações e executa geração automática de trackings.
 */
export async function runAutoTrackingService(): Promise<AutoTrackingResult> {
  const result: AutoTrackingResult = {
    success: true,
    ordersProcessed: 0,
    trackingsCreated: 0,
    emailsSent: 0, // ✅ Inicializa o contador
    creditsConsumed: 0,
    errors: [],
    timestamp: new Date().toISOString(),
  };

  try {
    // 1. Verificar configuração global
    const autoTicketConfig = await prisma.configuration.findUnique({
      where: { key: "auto_ticket_generation_enabled" },
    });

    if (!autoTicketConfig || autoTicketConfig.value !== "true") {
      await logSystemEvent({
        level: "INFO",
        source: LogSource.CRON,
        message: "Auto-tracking service disabled by global configuration.",
        context: { timestamp: result.timestamp },
      });
      return result;
    }

    // 2. Buscar orders elegíveis
    const eligibleOrders = await prisma.order.findMany({
      where: {
        status: { in: [OrderStatus.PAID, OrderStatus.FULFILLED] },
        Tracking: null, // Sem tracking ainda
      },
      include: {
        seller: {
          select: {
            id: true,
            email: true, // ✅ Necessário para generateTrackingForOrder
            auto_tracking_enabled: true,
          },
        },
      },
      orderBy: { created_at: "asc" },
      take: 50, // Processar em lotes
    });

    if (!eligibleOrders.length) {
      await logSystemEvent({
        level: "INFO",
        source: LogSource.CRON,
        message: "No eligible orders for auto-tracking.",
        context: { timestamp: result.timestamp },
      });
      return result;
    }

    console.log(
      `[AutoTracking] Processing ${eligibleOrders.length} eligible orders...`
    );

    // 3. ✅ PROCESSA COM LIB (COM Shopify)
    for (const order of eligibleOrders) {
      if (!order.seller.auto_tracking_enabled) {
        result.ordersProcessed++;
        continue; // Seller não tem auto-tracking habilitado
      }

      const orderResult = await processOrderForTracking(order);

      result.ordersProcessed++;

      if (orderResult.success) {
        if (orderResult.trackingId) {
          result.trackingsCreated++;

          // Verifica se email foi enviado (você pode precisar modificar OrderTrackingResult para incluir isso)
          // Ou pode contar baseado na configuração global
          const shouldSendEmail = await isTrackingEmailToCustomerEnabled();
          if (shouldSendEmail) {
            result.emailsSent++;
          }
        }
        result.creditsConsumed += orderResult.creditsUsed;
      } else {
        result.success = false;
        result.errors.push(
          `${order.external_id}: ${orderResult.error || "Unknown error"}`
        );
      }
    }

    // 4. Log final
    if (result.errors.length) {
      console.error("[AutoTracking] Errors:", result.errors);
      await logSystemEvent({
        level: "WARN",
        source: LogSource.CRON,
        message: "Auto-tracking service finished with errors.",
        context: {
          errors: result.errors,
          timestamp: result.timestamp,
        },
      });
    } else {
      await logSystemEvent({
        level: "INFO",
        source: LogSource.CRON,
        message: "Auto-tracking service finished successfully.",
        context: {
          ordersProcessed: result.ordersProcessed,
          trackingsCreated: result.trackingsCreated,
          creditsConsumed: result.creditsConsumed,
          timestamp: result.timestamp,
        },
      });
    }
  } catch (error: any) {
    console.error("[AutoTracking] Fatal error:", error);
    result.success = false;
    result.errors.push(`Fatal: ${error.message || "Unknown error"}`);

    await logSystemEvent({
      level: "ERROR",
      source: LogSource.CRON,
      message: "Fatal error in auto-tracking service.",
      context: {
        error: error.message || String(error),
        stack: error.stack,
        timestamp: result.timestamp,
      },
    });
  }

  return result;
}

/**
 * ✅ PROCESSA ORDER USANDO LIB tracking-generator (COM Shopify)
 */
async function processOrderForTracking(
  order: any
): Promise<OrderTrackingResult> {
  const result: OrderTrackingResult = {
    orderId: order.id,
    externalId: order.external_id,
    creditsUsed: 0,
    success: false,
  };

  const businessDaysForDelivery = await getBusinessDaysForDelivery();

  try {
    // ✅ 1. VERIFICA CRÉDITOS COM LIB
    const remainingCredits = await getRemainingCredits(order.seller_id);
    if (remainingCredits === 0) {
      throw new Error("No available tracking credits");
    }

    // ✅ 2. GERA TRACKING COM LIB (COM Shopify para auto-tracking)
    const trackingResult = await generateTrackingForOrder({
      orderId: order.id,
      sellerId: order.seller_id,
      userEmail: order.seller.email, // ✅ Email do seller (igual ao /generate)
      estimatedDeliveryDays: businessDaysForDelivery, // Mais tempo para auto-tracking
      sendToShopify: true, // ✅ ENVIA PARA SHOPIFY (igual ao /generate)
    });

    result.trackingId = trackingResult.tracking.id;
    result.creditsUsed = 1;
    result.success = true;

    // ✅ 3. VERIFICA E ENVIA EMAIL PARA O CLIENTE
    const shouldSendEmail = await isTrackingEmailToCustomerEnabled();

    if (shouldSendEmail) {
      const emailResult = await sendTrackingEmailToCustomer(
        order.id,
        trackingResult.tracking.id,
        trackingResult.tracking.code,
        trackingResult.tracking.carrier
      );

      await logSystemEvent({
        level: emailResult.success ? "INFO" : "WARN",
        source: LogSource.CRON,
        message: emailResult.success
          ? "Tracking email sent to customer"
          : "Failed to send tracking email to customer",
        context: {
          orderId: order.id,
          externalId: order.external_id,
          trackingId: trackingResult.tracking.id,
          trackingCode: trackingResult.tracking.code,
          emailSuccess: emailResult.success,
          emailMessage: emailResult.message,
        },
      });
    }

    await logSystemEvent({
      level: "INFO",
      source: LogSource.CRON,
      message: "Auto-tracking created successfully with Shopify integration.",
      context: {
        orderId: order.id,
        externalId: order.external_id,
        trackingId: trackingResult.tracking.id,
        trackingCode: trackingResult.tracking.code,
        carrier: trackingResult.tracking.carrier,
        shopifySent: true, // ✅ Confirma envio para Shopify
        emailSent: shouldSendEmail, // ✅ Informa se email foi enviado
        creditsRemaining: remainingCredits - 1,
      },
    });
  } catch (error: any) {
    console.error(
      `[AutoTracking] Error processing order ${order.external_id}:`,
      error
    );
    result.error = error.message || "Unknown error";
    result.success = false;

    await logSystemEvent({
      level: "ERROR",
      source: LogSource.CRON,
      message: "Error processing order for auto-tracking.",
      context: {
        orderId: order.id,
        externalId: order.external_id,
        error: error.message || String(error),
      },
    });
  }

  return result;
}

/**
 * Função para executar o worker (usada no cron job)
 */
export async function runAutoTrackingWorker(): Promise<{
  success: boolean;
  result?: AutoTrackingResult;
}> {
  await logSystemEvent({
    level: "INFO",
    source: LogSource.CRON,
    message: "Auto-tracking worker starting (with Shopify integration).",
  });

  const serviceResult = await runAutoTrackingService();

  await logSystemEvent({
    level: serviceResult.success ? "INFO" : "WARN",
    source: LogSource.CRON,
    message: "Auto-tracking worker finished.",
    context: {
      success: serviceResult.success,
      ordersProcessed: serviceResult.ordersProcessed,
      trackingsCreated: serviceResult.trackingsCreated,
      creditsConsumed: serviceResult.creditsConsumed,
      errors: serviceResult.errors,
      timestamp: serviceResult.timestamp,
    },
  });

  return {
    success: serviceResult.success,
    result: serviceResult,
  };
}
