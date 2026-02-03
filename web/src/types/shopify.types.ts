export interface ShopifyStore {
  id: number;
  shopDomain: string;
  is_active: boolean;
  lastSyncAt: string | null;
  lastSyncError: string | null;
  needsReconnect: boolean;
  createdAt: string;
  currencyCode: string;
}

export interface StoresResponse {
  success: boolean;
  stores: ShopifyStore[];
  count: number;
  error?: string;
}

export interface AddStoreResponse {
  success: boolean;
  store?: ShopifyStore;
  message?: string;
  error?: string;
}
