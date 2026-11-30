"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useProductsStore } from "@/store/useProductsStore";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { Product } from "@/types";

interface ProductPageClientProps {
  slug: string;
  initialProduct?: Product | null;
}

export function ProductPageClient({ slug, initialProduct }: ProductPageClientProps) {
  const { products, fetchProducts, isSyncing } = useProductsStore();
  const [hasAttemptedFetch, setHasAttemptedFetch] = useState(false);

  // Check store first, then fallback to initialProduct
  const storeProduct = products.find(
    (p) => p.slug === slug || p.id === slug || p.slug.toLowerCase() === slug.toLowerCase()
  );

  const product = storeProduct || initialProduct;

  useEffect(() => {
    // If not found in store or initial, try fetching live from Supabase
    if (!product && !hasAttemptedFetch) {
      setHasAttemptedFetch(true);
      fetchProducts(true);
    }
  }, [product, hasAttemptedFetch, fetchProducts]);

  // If still loading and product not found yet
  if (!product && isSyncing) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center bg-white text-ink">
        <Loader2 className="w-6 h-6 animate-spin text-ink mb-3" />
        <span className="font-mono text-xs text-muted uppercase tracking-mono">
          Loading garment details...
        </span>
      </div>
    );
  }

  // Not found after check
  if (!product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 bg-white text-ink text-center">
        <span className="font-mono text-xs text-muted uppercase tracking-mono mb-2">
          (Archive / Catalog Search)
        </span>
        <h1 className="font-display font-extrabold text-2xl uppercase tracking-tight text-ink mb-2">
          Garment Not Found
        </h1>
        <p className="text-sm text-muted font-body max-w-sm mb-6">
          The requested style may have been archived or removed from the catalog.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink text-white font-mono text-xs uppercase tracking-mono hover:bg-ink/90 transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Shop
        </Link>
      </div>
    );
  }

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.is_active)
    .slice(0, 4);

  return <ProductDetailView product={product} relatedProducts={relatedProducts} />;
}
