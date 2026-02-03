"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// Componente interno que usa useSearchParams
function ShopifyDoneContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const l = searchParams.get("l") || "";
  const s = searchParams.get("s") || "";

  useEffect(() => {
    const page = localStorage.getItem("shopify_redirect_page");

    if (page === "SYNC") {
      // Fluxo de sincronização individual tradicional
      router.replace("/dashboard?page=integrations");
    } else {
      // Fluxo de conexão padrão (CONN)
      const query = [];
      if (l) query.push(`l=${encodeURIComponent(l)}`);
      if (s) query.push(`s=${encodeURIComponent(s)}`);
      const qs = query.length ? `?${query.join("&")}` : "";
      router.replace(`/integration${qs}`);
    }

    // Limpa localStorage
    localStorage.removeItem("shopify_redirect_page");
  }, [router, l, s]);

  return (
    <div className="flex h-screen items-center justify-center">
      <p className="text-gray-600 text-sm">
        Finalizing Shopify connection, please wait...
      </p>
    </div>
  );
}

// Componente principal com Suspense
export default function ShopifyDonePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      }
    >
      <ShopifyDoneContent />
    </Suspense>
  );
}
