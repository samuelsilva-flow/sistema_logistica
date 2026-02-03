import { getShopifyRestClient } from "./shopify-client";

// Buscar pedidos
export async function fetchShopifyOrders(shopDomain: string) {
  const client = await getShopifyRestClient(shopDomain);

  const response = await client.get({
    path: "orders",
    query: {
      status: "any",
      limit: 50,           // ajusta conforme necessário
      order: "created_at desc",
    },
  });

  // @ts-ignore
  const orders = response.body.orders as any[];
  return orders;
}

// Buscar produtos
export async function fetchShopifyProducts(shopDomain: string) {
  const client = await getShopifyRestClient(shopDomain);

  const response = await client.get({
    path: "products",
    query: {
      limit: 50,
      order: "created_at desc",
    },
  });

  // @ts-ignore
  const products = response.body.products as any[];
  return products;
}
