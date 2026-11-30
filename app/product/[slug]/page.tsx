import { Metadata } from "next";
import { getMockProductBySlug, MOCK_PRODUCTS } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";
import { ProductPageClient } from "@/components/product/ProductPageClient";
import { BRAND_NAME } from "@/lib/brand";
import { Product } from "@/types";

export const dynamicParams = true;
export const revalidate = 0;

interface ProductPageProps {
  params: { slug: string };
}

export function generateStaticParams() {
  return MOCK_PRODUCTS.map((p) => ({
    slug: p.slug,
  }));
}

async function fetchProduct(slug: string): Promise<Product | null> {
  // 1. Try static mock data
  const mock = getMockProductBySlug(slug);
  if (mock) return mock;

  // 2. Try Supabase
  try {
    const supabase = createClient();
    if (supabase) {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (data) {
        return {
          id: data.id,
          name: data.name,
          slug: data.slug,
          description: data.description || "",
          fabric: data.fabric || "",
          care: data.care || "",
          category_id: data.category_id || "cat-5-sleeve",
          price: Number(data.price) || 0,
          compare_at_price: data.compare_at_price ? Number(data.compare_at_price) : null,
          discount_percent: data.discount_percent || 0,
          tags: Array.isArray(data.tags) ? data.tags : [],
          is_featured: Boolean(data.is_featured),
          is_new: Boolean(data.is_new),
          is_bestseller: Boolean(data.is_bestseller),
          is_active: data.is_active !== false,
          created_at: data.created_at || new Date().toISOString(),
          images: Array.isArray(data.images) ? data.images : [],
          variants: Array.isArray(data.variants) ? data.variants : [],
        };
      }
    }
  } catch (err) {
    console.warn("Supabase fetch note for product page:", err);
  }

  return null;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await fetchProduct(params.slug);
  if (!product) {
    return { title: `Product | ${BRAND_NAME}` };
  }
  return {
    title: `${product.name} | ${BRAND_NAME}`,
    description: product.description,
    openGraph: {
      title: `${product.name} | ${BRAND_NAME}`,
      description: product.description,
      images: product.images?.map((img) => img.url) || [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const initialProduct = await fetchProduct(params.slug);

  return <ProductPageClient slug={params.slug} initialProduct={initialProduct} />;
}
