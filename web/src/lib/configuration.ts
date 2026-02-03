import { prisma } from "@/lib/prisma";

/**
 * Get configuration value by key
 * @param key - Configuration key
 * @param defaultValue - Default value if key doesn't exist
 * @returns Configuration value or default
 */
export async function getConfig(
  key: string,
  defaultValue: string = ""
): Promise<string> {
  try {
    const config = await prisma.configuration.findUnique({
      where: { key },
    });
    return config?.value || defaultValue;
  } catch (error) {
    console.error(`Error fetching config key "${key}":`, error);
    return defaultValue;
  }
}

/**
 * Set configuration value
 * @param key - Configuration key
 * @param value - Configuration value
 */
export async function setConfig(key: string, value: string): Promise<void> {
  try {
    await prisma.configuration.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  } catch (error) {
    console.error(`Error setting config key "${key}":`, error);
    throw error;
  }
}

/**
 * Check if Tracking Monitor is enabled
 * @returns true if tracking monitor is enabled
 */
export async function isTrackingMonitorEnabled(): Promise<boolean> {
  const enabled = await getConfig("tracking_monitor_enabled", "true");
  return enabled.toLowerCase() === "true";
}

/**
 * Get Tracking Monitor interval in minutes
 * @returns Interval in minutes (0 = disabled)
 */
export async function getTrackingMonitorInterval(): Promise<number> {
  const interval = await getConfig("tracking_monitor_interval_minutes", "0");
  return parseInt(interval, 10) || 30;
}

/**
 * Check if Auto Ticket Generation Monitor is enabled
 * @returns true if tracking monitor is enabled
 */
export async function isAutoTicketGenerationMonitorEnabled(): Promise<boolean> {
  const enabled = await getConfig("auto_ticket_generation_enabled", "true");
  return enabled.toLowerCase() === "true";
}

/**
 * Get Auto Ticket Generation Monitor interval in minutes
 * @returns Interval in minutes (0 = disabled)
 */
export async function getAutoTicketGenerationMonitorInterval(): Promise<number> {
  const interval = await getConfig(
    "auto_ticket_generation_interval_minutes",
    "0"
  );
  return parseInt(interval, 10) || 30;
}
/**
 * Get business days for delivery
 * @returns Number of business days for delivery
 */
export async function getBusinessDaysForDelivery(): Promise<number> {
  const days = await getConfig("business_days_for_delivery", "0");
  return parseInt(days, 10) || 5;
}
/**
 * Check if tracking email notification to customer is enabled
 * @returns true if tracking email should be sent to customer
 */
export async function isTrackingEmailToCustomerEnabled(): Promise<boolean> {
  const enabled = await getConfig("send_tracking_email_to_customer", "true");
  return enabled.toLowerCase() === "true";
}
