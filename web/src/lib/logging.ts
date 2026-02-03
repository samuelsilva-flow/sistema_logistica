import { prisma } from "@/lib/prisma";
import { LogLevel, LogSource } from "@prisma/client";

type JsonLike = Record<string, any>;

interface LogOptions {
  userId?: string;
  orderId?: string;
  trackingId?: string;
  context?: JsonLike;
}

/**
 * Grava um registro em SystemLog sem quebrar o fluxo em caso de erro.
 */
export async function logSystemEvent(params: {
  level: LogLevel;
  source: LogSource;
  message: string;
} & LogOptions) {
  const { level, source, message, userId, orderId, trackingId, context } =
    params;

  try {
    await prisma.systemLog.create({
      data: {
        level,
        source,
        message,
        user_id: userId || null,
        order_id: orderId || null,
        tracking_id: trackingId || null,
        context: context ?? undefined,
      },
    });
  } catch (error) {
    // Último fallback: não deixar log derrubar request/worker
    console.error("[SystemLog] Failed to write log:", error, {
      level,
      source,
      message,
    });
  }
}

/**
 * Atalhos opcionais para níveis comuns.
 */

export async function logInfo(
  source: LogSource,
  message: string,
  options: LogOptions = {}
) {
  return logSystemEvent({
    level: "INFO",
    source,
    message,
    ...options,
  });
}

export async function logWarn(
  source: LogSource,
  message: string,
  options: LogOptions = {}
) {
  return logSystemEvent({
    level: "WARN",
    source,
    message,
    ...options,
  });
}

export async function logError(
  source: LogSource,
  message: string,
  options: LogOptions = {}
) {
  return logSystemEvent({
    level: "ERROR",
    source,
    message,
    ...options,
  });
}
