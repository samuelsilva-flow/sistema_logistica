// prisma/seed-trackings.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Atualizando trackings com dados das orders...');

  // Busca TODOS os trackings que não têm country/region preenchidos
  const trackingsToUpdate = await prisma.tracking.findMany({
    where: {
      OR: [
        { country: '' },
        { region: null },
        { region: '' },
      ],
    },
    include: {
      order: {
        select: {
          id: true,
          shipping_country: true,
          shipping_state: true,
          shipping_city: true,
          shipping_address: true,
        },
      },
    },
  });

  console.log(`📊 ${trackingsToUpdate.length} trackings encontrados para atualizar`);

  let updatedCount = 0;

  for (const tracking of trackingsToUpdate) {
    if (!tracking.order) {
      console.log(`⚠️  Skip: Tracking ${tracking.code} sem order associada`);
      continue;
    }

    const order = tracking.order;

    // ✅ Extrai dados do endereço
    const shippingCountry = order.shipping_country || 'US';
    const shippingRegion = order.shipping_state || 
                          (order.shipping_address as any)?.province || 
                          order.shipping_city || 
                          'Unknown';

    try {
      // ✅ Atualiza o tracking
      await prisma.tracking.update({
        where: { id: tracking.id },
        data: {
          country: shippingCountry,
          region: shippingRegion,
        },
      });

      updatedCount++;
      console.log(`✅ ${tracking.code}: ${shippingCountry}/${shippingRegion}`);
      
    } catch (error) {
      console.error(`❌ Erro ao atualizar ${tracking.code}:`, error);
    }
  }

  console.log(`\n🎉 FINALIZADO: ${updatedCount}/${trackingsToUpdate.length} trackings atualizados!`);
}

// Executa com tratamento de erro
main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
