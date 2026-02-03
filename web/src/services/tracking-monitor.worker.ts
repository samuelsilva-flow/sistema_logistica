import { runTrackingMonitorWorker } from "./tracking-monitor.service";
import { isTrackingMonitorEnabled, getTrackingMonitorInterval } from "@/lib/configuration";

async function mainLoop() {
  while (true) {
    try {
      const enabled = await isTrackingMonitorEnabled();
      const intervalMinutes = await getTrackingMonitorInterval();

      if (!enabled || intervalMinutes === 0) {
        console.log(
          `[TrackingMonitorWorker] Disabled or interval=0 (enabled=${enabled}, interval=${intervalMinutes}). Skipping cycle.`
        );
      } else {
        console.log(
          `[TrackingMonitorWorker] Starting cycle (interval=${intervalMinutes} minutes)...`
        );
        const result = await runTrackingMonitorWorker();
        console.log("[TrackingMonitorWorker] Finished cycle:", result);
      }

      const sleepMs = Math.max(intervalMinutes || 5, 1) * 60 * 1000;
      await new Promise((resolve) => setTimeout(resolve, sleepMs));
    } catch (err) {
      console.error("[TrackingMonitorWorker] Fatal error in loop:", err);
      await new Promise((resolve) => setTimeout(resolve, 5 * 60 * 1000));
    }
  }
}

mainLoop().catch((err) => {
  console.error("[TrackingMonitorWorker] Unhandled error:", err);
  process.exit(1);
});
