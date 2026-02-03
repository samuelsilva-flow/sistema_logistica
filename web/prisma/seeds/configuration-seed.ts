import { PrismaClient, ConfigurationValueType, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

// Dados de exemplo
// const users = [
//   {
//     email: "exemplo1@email.com",
//     role: "ADMIN",
//     password: "123456",
//   },
//   {
//     email: "exemplo2@email.com",
//     role: "SELLER",
//     password: "123456",
//   },
// ];

const configurations = [
  {
    key: "tracking_credit_unit_price",
    value: "25.00",
    type: "NUMBER",
    description: "Price per tracking credit",
  },
  {
    key: "min_credits_purchase",
    value: "100",
    type: "NUMBER",
    description: "Minimum credits purchase amount",
  },
  {
    key: "image_logo_main",
    value:
      "/uploads/images/image_logo_main_70f0c959-0251-4612-a8e3-0743dfed58cc.png",
    type: "IMAGE",
    description: "Main application logo",
  },
  {
    key: "image_sidebar",
    value:
      "/uploads/images/image_sidebar_5119339f-8ecf-47f7-a44c-3621ddfd84ae.png",
    type: "IMAGE",
    description: "Main application sidebar",
  },
  {
    key: "tracking_monitor_enabled",
    value: "true",
    type: "BOOLEAN",
    description: "Tracking monitor synchronization enabled",
  },
  {
    key: "tracking_monitor_interval_minutes",
    value: "10",
    type: "NUMBER",
    description: "Tracking monitor interval (minutes)",
  },
  {
    key: "auto_ticket_generation_enabled",
    value: "true",
    type: "BOOLEAN",
    description: "Automatic ticket generation enabled",
  },
  {
    key: "auto_ticket_generation_interval_minutes",
    value: "5",
    type: "NUMBER",
    description: "Automatic ticket generation interval (minutes)",
  },
  {
    key: "business_days_for_delivery",
    value: "5",
    type: "NUMBER",
    description: "Number of business days expected for delivery completion",
  },
  {
    key: "tracking_email_notification",
    value: "false",
    type: "BOOLEAN",
    description: "Tracking email notification to customer",
  },
  {
    key: "max_credit_purchase_limit",
    value: "5000.00",
    type: "NUMBER",
    description:
      "Maximum payment limit for purchasing credits in a single transaction",
  },
];

// Criar usuários
// for (const user of users) {
//   const hashedPassword = await hash(user.password, 10);
//   await prisma.user.create({
//     data: {
//       email: user.email,
//       role: user.role as UserRole,
//       password_hash: hashedPassword,
//       name: user.email.split("@")[0],
//     },
//   });
// }

// Criar configurações
async function seedTrackingConfigs() {
  console.log("⚙️ Seeding Tracking Monitor Configurations...");

  let totalConfigs = 0;

  for (const config of configurations) {
    try {
      await prisma.configuration.upsert({
        where: { key: config.key },
        update: {
          value: config.value,
          type: config.type as ConfigurationValueType,
          description: config.description,
        },
        create: {
          key: config.key,
          value: config.value,
          type: config.type as ConfigurationValueType,
          description: config.description,
        },
      });

      totalConfigs++;
      console.log(`✅ ${config.key} = ${config.value} (${config.type})`);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error(`❌ Error seeding ${config.key}:`, errorMessage);
    }
  }

  console.log(
    `\n🎉 SEED COMPLETED! ${totalConfigs} configurations created/updated`,
  );
}

seedTrackingConfigs()
  .catch((e: unknown) => {
    const errorMessage = e instanceof Error ? e.message : "Unknown error";
    console.error("Seed failed:", errorMessage);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
