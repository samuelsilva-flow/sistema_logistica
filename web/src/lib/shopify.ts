import '@shopify/shopify-api/adapters/node';
import { shopifyApi, ApiVersion, LogSeverity } from '@shopify/shopify-api';

export const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY || '',
  apiSecretKey: process.env.SHOPIFY_API_SECRET || '',
  scopes: process.env.SHOPIFY_SCOPES?.split(',') || [
    "read_orders",
    "write_orders",
    "read_fulfillments",
    "write_fulfillments",
    "read_merchant_managed_fulfillment_orders",
    "write_merchant_managed_fulfillment_orders"
  ],
  hostName: process.env.SHOPIFY_HOST_NAME || 'conveyable-jasper-budlike.ngrok-free.dev',
  hostScheme: 'https',
  apiVersion: ApiVersion.October23,
  isEmbeddedApp: true,
  logger: {
    level: LogSeverity.Debug,
  },
});
