// lib/seed-fill-trackings-by-config.ts (VERSÃO FINAL CORRIGIDA)
import { PrismaClient, TrackingStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function fillTrackingsByConfig(): Promise<void> {
  console.log('🔧 Filling trackings using TrackingScriptConfig by COUNTRY...');

  try {
    // ✅ CORRIGIDO: order_id: { not: null }
    const trackingsToProcess = await prisma.tracking.findMany({
      where: {
        status: { 
          in: ['CREATED', 'PROCESSING', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'] 
        },
        order_id: { not: '' }
      },
      include: {
        Events: {
          orderBy: { event_time: 'desc' },
          take: 10
        },
        order: {
          select: {
            shipping_country: true,
            shipping_state: true
          }
        }
      },
      orderBy: { updated_at: 'asc' }
    });

    console.log(`📊 ${trackingsToProcess.length} trackings to process`);

    if (trackingsToProcess.length === 0) {
      console.log('✅ All trackings up to date');
      return;
    }

    let totalEventsCreated = 0;
    let totalTrackingsUpdated = 0;
    const stats: Record<string, number> = {};

    for (const tracking of trackingsToProcess) {
      try {
        const eventsCreated = await processSingleTracking(tracking, stats);
        totalEventsCreated += eventsCreated;
        if (eventsCreated > 0) totalTrackingsUpdated++;
      } catch (error: unknown) {
        console.error(`❌ Error ${tracking.code}:`, error);
      }
    }

    console.log('\n🎉 SUMMARY:');
    console.log(`📈 ${totalTrackingsUpdated}/${trackingsToProcess.length} trackings processed`);
    console.log(`✨ ${totalEventsCreated} events created`);
    
    console.log('\n📊 Stats by Config:');
    Object.entries(stats)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .forEach(([config, count]) => console.log(`  ${config}: ${count}`));

  } catch (error: unknown) {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function processSingleTracking(
  tracking: any, 
  stats: Record<string, number>
): Promise<number> {
  console.log(`\n🌍 ${tracking.code} (${tracking.status}) | Tracking: ${tracking.country} | Order: ${tracking.order?.shipping_country}`);

  // ✅ PAÍS FLEXÍVEL: tracking > order > 'US'
  const country = (tracking.country || tracking.order?.shipping_country || 'US').trim().toUpperCase();
  const carrier = (tracking.carrier || 'Standard').trim();

  console.log(`  🗺️  Final: ${country} | 🚚 ${carrier}`);

  // ✅ BUSCA CONFIG FLEXÍVEL
  const config = await findBestConfig(country, carrier);

  if (!config || config.steps.length === 0) {
    console.log(`  ⚠️  No config found for ${country}/${carrier}`);
    return 0;
  }

  console.log(`  📋 Config: ${config.country}-${config.carrier}-${config.serviceType}`);

  const currentStepIndex = getCurrentStepIndex(tracking.Events, config.steps);
  const nextStepIndex = currentStepIndex + 1;
  
  console.log(`  📍 Current: step ${currentStepIndex + 1}/${config.steps.length}`);

  if (nextStepIndex > config.steps.length) {
    console.log(`  ✅ Already completed all steps`);
    return 0;
  }

  const eventsCreated = await createNextEvents(tracking, config.steps, currentStepIndex, config.carrier);

  if (eventsCreated > 0) {
    const finalStep = config.steps[Math.min(
      currentStepIndex + eventsCreated, 
      config.steps.length - 1
    )];
    
    await prisma.tracking.update({
      where: { id: tracking.id },
      data: {
        status: finalStep.status as TrackingStatus,
        last_event_at: new Date(Date.now() - Math.floor(Math.random() * 24 * 60 * 60 * 1000)),
        carrier: config.carrier,
        country: config.country,
      }
    });

    stats[`${config.country}-${config.carrier}-${config.serviceType}`] = 
      (stats[`${config.country}-${config.carrier}-${config.serviceType}`] || 0) + 1;
    
    console.log(`  🎉 → ${finalStep.status} | +${eventsCreated} events`);
  }

  return eventsCreated;
}

// ✅ NOVA FUNÇÃO: Busca config com fallbacks
async function findBestConfig(country: string, carrier: string) {
  // 1. Config exata (case insensitive)
  let config = await prisma.trackingScriptConfig.findFirst({
    where: {
      country,
      carrier: {
        equals: carrier,
        mode: 'insensitive'
      }
    },
    include: {
      steps: {
        orderBy: { order: 'asc' }
      }
    }
  });

  // 2. Qualquer carrier do país (se não achar exata)
  if (!config) {
    config = await prisma.trackingScriptConfig.findFirst({
      where: { 
        country 
      },
      include: {
        steps: { orderBy: { order: 'asc' } }
      },
      orderBy: {
        steps: {
          _count: 'desc' // Config com mais steps primeiro
        }
      }
    });
  }

  // 3. Standard do país (fallback final)
  if (!config) {
    config = await prisma.trackingScriptConfig.findFirst({
      where: { 
        country, 
        carrier: 'Standard' 
      },
      include: {
        steps: { orderBy: { order: 'asc' } }
      }
    });
  }

  return config;
}

function getCurrentStepIndex(events: any[], steps: any[]): number {
  if (events.length === 0) return -1;
  
  const lastEventStatus = events[0].status;
  const stepIndex = steps.findIndex(step => step.status === lastEventStatus);
  
  return Math.max(0, stepIndex);
}

async function createNextEvents(
  tracking: any, 
  steps: any[], 
  currentStepIndex: number,
  carrierName: string
): Promise<number> {
  const now = new Date();
  let previousEventTime = tracking.Events[0]?.event_time || tracking.created_at!;
  let eventsCreated = 0;

  const stepsToCreate = Math.min(3, steps.length - currentStepIndex - 1);

  for (let i = 0; i < stepsToCreate; i++) {
    const stepIndex = currentStepIndex + 1 + i;
    const step = steps[stepIndex];
    
    if (!step) break;

    const delayMinutes = Math.max(step.minutesFromPrevious || 30, 15 + Math.floor(Math.random() * 45));
    const stepTime = new Date(previousEventTime.getTime() + delayMinutes * 60 * 1000);

    const isPast = Math.random() < 0.8;
    const finalTime = isPast ? 
      new Date(Math.min(stepTime.getTime(), now.getTime() - 5 * 60 * 1000)) :
      new Date(stepTime.getTime() + Math.random() * 60 * 60 * 1000);

    const duplicate = await prisma.trackingEvent.count({
      where: {
        tracking_id: tracking.id,
        event_time: {
          gte: new Date(finalTime.getTime() - 5 * 60 * 1000),
          lte: new Date(finalTime.getTime() + 5 * 60 * 1000)
        }
      }
    });

    if (duplicate === 0) {
      await prisma.trackingEvent.create({
        data: {
          tracking_id: tracking.id,
          status: step.status,
          description: `${step.description} (${carrierName})`,  // ✅ Carrier na descrição
          event_time: finalTime,
          location: step.location || 'Distribution Center',
        }
      });
      
      eventsCreated++;
      console.log(`  ✅ ${step.order}. ${step.status}: ${finalTime.toLocaleString('en-US')}`);
      previousEventTime = finalTime;
    }
  }

  return eventsCreated;
}

// ✅ EXECUTA
fillTrackingsByConfig().catch(console.error);
