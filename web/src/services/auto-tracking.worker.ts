import { runAutoTrackingWorker } from "./auto-tracking.service";
import { isAutoTicketGenerationMonitorEnabled, getAutoTicketGenerationMonitorInterval } from "@/lib/configuration";

async function mainLoop() {
  while (true) {
    try {
        const enabled = await isAutoTicketGenerationMonitorEnabled();
        const intervalMinutes = await getAutoTicketGenerationMonitorInterval();

        if (!enabled || intervalMinutes === 0) {
          console.log(
            `[AutoTrackingWorker] Disabled or interval=0 (enabled=${enabled}, interval=${intervalMinutes}). Skipping cycle.`
          );
        } else {
          console.log(
            `[AutoTrackingWorker] Starting cycle (interval=${intervalMinutes} minutes)...`
          );
          const result = await runAutoTrackingWorker();
          console.log("[AutoTrackingWorker] Finished cycle:", result);
        }
        const sleepMs = Math.max(intervalMinutes || 5, 1) * 60 * 1000;
        await new Promise((resolve) => setTimeout(resolve, sleepMs));
    } catch (err) {
      console.error("[AutoTrackingWorker] Fatal error in loop:", err);
      await new Promise((resolve) => setTimeout(resolve, 5 * 60 * 1000)); // 5 min
    }
  }
}

mainLoop().catch((err) => {
  console.error("[AutoTrackingWorker] Unhandled error:", err);
  process.exit(1);
});
