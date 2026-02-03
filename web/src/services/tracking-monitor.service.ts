import { prisma } from "@/lib/prisma";
import { logSystemEvent } from "@/lib/logging";
import { LogLevel, LogSource } from "@prisma/client";
import { getBusinessDaysForDelivery } from "@/lib/configuration";

interface MonitorResult {
  success: boolean;
  trackingsProcessed: number;
  eventsCreated: number;
  errors: string[];
  timestamp: string;
}

interface TrackingResult {
  trackingId: string;
  code: string;
  eventsCreated: number;
  success: boolean;
  error?: string;
}

let needs_processing = false;

/**
 * Monitora e gera eventos de tracking para todos os trackings pendentes.
 */
export async function monitorAllTrackings(): Promise<MonitorResult> {
  const result: MonitorResult = {
    success: true,
    trackingsProcessed: 0,
    eventsCreated: 0,
    errors: [],
    timestamp: new Date().toISOString(),
  };

  try {
    const pendingTrackings = await prisma.tracking.findMany({
      where: {
        status: {
          in: ["CREATED", "PROCESSING", "IN_TRANSIT", "OUT_FOR_DELIVERY"],
        },
        OR: [
          { last_event_at: null },
          { last_event_at: { lte: new Date(Date.now() - 1 * 60 * 1000) } },
        ],
      },
      include: {
        Events: {
          orderBy: { event_time: "desc" },
          take: 1,
        },
      },
      orderBy: { last_event_at: "asc" },
      take: 100,
    });

    if (!pendingTrackings.length) {
      await logSystemEvent({
        level: "INFO",
        source: LogSource.WORKER, // ✅ Usando WORKER existente
        message: "No pending trackings to process.",
        context: { timestamp: result.timestamp },
      });
      return result;
    }

    console.log(
      `[Tracking Monitor] Processing ${pendingTrackings.length} trackings...`
    );

    for (const tracking of pendingTrackings) {
      const trackingResult = await processSingleTracking(tracking);

      if (trackingResult.success) {
        result.trackingsProcessed++;
        result.eventsCreated += trackingResult.eventsCreated;
      } else {
        result.success = false;
        result.errors.push(
          `${trackingResult.code}: ${trackingResult.error || "Unknown error"}`
        );
      }
    }

    // ✅ CORRIGIDO: eventsCreated já existe aqui (declarado acima)
    if (result.errors.length) {
      console.error("[Tracking Monitor] Errors:", result.errors);
      await logSystemEvent({
        level: "WARN",
        source: LogSource.WORKER,
        message: "Tracking monitor finished with errors.",
        context: {
          errors: result.errors,
          timestamp: result.timestamp,
        },
      });
    } else {
      await logSystemEvent({
        level: "INFO",
        source: LogSource.WORKER,
        message: "Tracking monitor finished successfully.",
        context: {
          trackingsProcessed: result.trackingsProcessed,
          eventsCreated: result.eventsCreated, // ✅ Agora existe
          timestamp: result.timestamp,
        },
      });
    }
  } catch (error: any) {
    console.error("[Tracking Monitor] Fatal error:", error);
    result.success = false;
    result.errors.push(`Fatal: ${error.message || "Unknown error"}`);

    await logSystemEvent({
      level: "ERROR",
      source: LogSource.WORKER,
      message: "Fatal error in tracking monitor.",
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
 * Processa um tracking específico.
 */
async function processSingleTracking(tracking: any): Promise<TrackingResult> {
  const result: TrackingResult = {
    trackingId: tracking.id,
    code: tracking.code,
    eventsCreated: 0, // ✅ Declarado aqui
    success: false,
  };

  try {
    const config = await getTrackingScriptConfig(
      tracking.carrier,
      tracking.country
    );
    if (!config) {
      throw new Error(
        `No script config for ${tracking.carrier} (${tracking.country})`
      );
    }

    const steps = await prisma.trackingScriptStep.findMany({
      where: { config_id: config.id },
      orderBy: { order: "asc" },
    });

    const lastEventTime =
      tracking.Events.length > 0
        ? tracking.Events[0].event_time
        : tracking.created_at;

    const now = new Date();
    let previousEventTime = lastEventTime;
    let createdEvents = 0; // ✅ Declarado aqui
    const currentEventCount = tracking.Events.length - 1;

    const businessDays = await getBusinessDaysForDelivery();
    const totalDeliveryMinutes = businessDays * 24 * 60; // Exclui fins de semana

    let cumulativePct = 0; // % acumulado desde o início

    for (const step of steps) {
      // if (step.order <= currentEventCount) continue;
      if (step.order <= currentEventCount) {
        cumulativePct += step.deliveryTimeUsagePct; // Acumula para pular steps existentes
        continue;
      }

      // Adiciona % deste step ao cumulativo
      cumulativePct += step.deliveryTimeUsagePct;

      // Minutos desde o início da entrega
      const stepMinutesFromStart = Math.round(
        (cumulativePct / 100) * totalDeliveryMinutes
      );

      const stepTime = new Date(
        lastEventTime.getTime() + stepMinutesFromStart * 60 * 1000
      );

      // const stepTime = new Date(
      //   previousEventTime.getTime() + step.minutesFromPrevious * 60 * 1000
      // );

      if (stepTime <= now) {
        const exists = await prisma.trackingEvent.count({
          where: {
            tracking_id: tracking.id,
            // event_time: stepTime,
            status: step.status,
          },
        });

        if (!exists) {
          await prisma.trackingEvent.create({
            data: {
              tracking_id: tracking.id,
              status: step.status,
              description: step.description,
              event_time: stepTime,
              location: step.location,
            },
          });

          previousEventTime = stepTime;
          createdEvents++;
        }
      } else {
        break;
      }
    }

    if (createdEvents > 0) {
      const latestEvent = await prisma.trackingEvent.findFirst({
        where: { tracking_id: tracking.id },
        orderBy: { created_at: "desc" }, // Último criado
        select: { status: true },
      });

      await prisma.tracking.update({
        where: { id: tracking.id },
        data: {
          last_event_at: previousEventTime,
          status: latestEvent?.status || tracking.status,
        },
      });
    }

    // if (createdEvents > 0) {
    //   const lastCreatedIndex = currentEventCount + createdEvents;
    //   const lastCreatedStep = steps.find(
    //     (step) => step.order === lastCreatedIndex
    //   );

    //   await prisma.tracking.update({
    //     where: { id: tracking.id },
    //     data: {
    //       last_event_at: previousEventTime,
    //       status: lastCreatedStep?.status || tracking.status,
    //       // status: steps[steps.length - 1]?.status || tracking.status,
    //     },
    //   });
    // }

    // ✅ CORRIGIDO: Atribuir ANTES do log
    result.eventsCreated = createdEvents;
    result.success = true;

    await logSystemEvent({
      level: "INFO",
      source: LogSource.WORKER,
      message: "Tracking processed successfully.",
      context: {
        trackingId: tracking.id,
        code: tracking.code,
        eventsCreated: result.eventsCreated, // ✅ Agora existe
      },
    });
  } catch (error: any) {
    console.error(
      `[Tracking Monitor] Error processing ${tracking.code}:`,
      error
    );
    result.error = error.message || "Unknown error";
    result.success = false;

    await logSystemEvent({
      level: "ERROR",
      source: LogSource.WORKER,
      message: "Error processing tracking.",
      context: {
        trackingId: tracking.id,
        code: tracking.code,
        error: error.message || String(error),
      },
    });
  }

  return result;
}

async function getTrackingScriptConfig(carrier: string, country: string) {
  const configs = await prisma.trackingScriptConfig.findMany({
    where: {
      OR: [{ country, carrier }, { country, carrier: "DEFAULT" }, { country }],
    },
    orderBy: { serviceType: "desc" },
    take: 1,
  });

  return configs[0];
}

export async function monitorTrackingById(
  trackingId: string
): Promise<TrackingResult> {
  try {
    const tracking = await prisma.tracking.findUnique({
      where: { id: trackingId },
      include: { Events: true },
    });

    if (!tracking) {
      throw new Error(`Tracking not found: ${trackingId}`);
    }

    return await processSingleTracking(tracking);
  } catch (error: any) {
    await logSystemEvent({
      level: "ERROR",
      source: LogSource.WORKER,
      message: "Error monitoring tracking by ID.",
      context: {
        trackingId,
        error: error.message || String(error),
      },
    });

    return {
      trackingId,
      code: "UNKNOWN",
      eventsCreated: 0,
      success: false,
      error: error.message,
    };
  }
}

export async function runTrackingMonitorWorker(): Promise<{
  success: boolean;
  result?: MonitorResult;
}> {
  await logSystemEvent({
    level: "INFO",
    source: LogSource.WORKER,
    message: "Tracking monitor worker starting.",
  });

  const monitorResult = await monitorAllTrackings();

  await logSystemEvent({
    level: monitorResult.success ? "INFO" : "WARN",
    source: LogSource.WORKER,
    message: "Tracking monitor worker finished.",
    context: {
      success: monitorResult.success,
      trackingsProcessed: monitorResult.trackingsProcessed,
      eventsCreated: monitorResult.eventsCreated,
      errors: monitorResult.errors,
      timestamp: monitorResult.timestamp,
    },
  });

  return {
    success: monitorResult.success,
    result: monitorResult,
  };
}
