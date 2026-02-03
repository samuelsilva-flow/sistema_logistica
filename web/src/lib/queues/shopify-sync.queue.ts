import { Queue } from 'bullmq';

/**
 * Redis Configuration
 * * It's crucial to configure the Redis connection using environment variables.
 * BullMQ uses the connection defined here to persist the jobs.
 */
const connection = {
  // BullMQ connects to Redis using these configurations
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD, // Optional, if Redis requires authentication
};

/**
 * Shopify Synchronization Queue Instance
 * * The queue name ('shopify-sync-queue') must be the same as the one used by the Worker.
 * The 'defaultJobOptions' define the default behavior for all jobs.
 */
export const shopifySyncQueue = new Queue('shopify-sync-queue', {
  connection,
  defaultJobOptions: {
    // Example: Configures the job to attempt running 3 times in case of failure.
    attempts: 3, 
    backoff: {
      type: 'exponential',
      delay: 5000, // 5 second initial delay
    },
    // Completed jobs will be removed from the queue after 7 days (in seconds)
    removeOnComplete: 7 * 24 * 3600, 
    // Failed jobs will be kept for 30 days for analysis.
    removeOnFail: 30 * 24 * 3600,
  },
});
