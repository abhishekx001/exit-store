"use client";

import { useProductsStore } from "@/store/useProductsStore";
import { ProductCard } from "@/components/product/ProductCard";
import { MOCK_CATEGORIES } from "@/lib/mock-data";
import { Product } from "@/types";

export function CategoryProductGrid({
  categorySlug,
  initialProducts,
}: {
  categorySlug: string;
  initialProducts: Product[];
}) {
  const storeProducts = useProductsStore((s) => s.products);

  const catObj = MOCK_CATEGORIES.find((c) => c.slug === categorySlug);
  const activeProducts = storeProducts.filter((p) => p.is_active);

  let filtered = activeProducts;
  if (categorySlug === "sale") {
    filtered = activeProducts.filter((p) => (p.discount_percent || 0) > 0);
  } else if (categorySlug === "fresh-arrivals") {
    filtered = activeProducts.filter((p) => p.is_new);
  } else if (catObj) {
    filtered = activeProducts.filter((p) => p.category_id === catObj.id);
  }

  const products = filtered.length > 0 ? filtered : initialProducts;

  if (products.length === 0) {
    return (
      <div className="py-20 text-center font-mono text-xs text-muted">
        No items currently available in this category.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
