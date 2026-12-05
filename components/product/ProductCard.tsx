"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useFavouritesStore } from "@/store/useFavouritesStore";
import { useCartStore } from "@/store/useCartStore";
import { useUIStore } from "@/store/useUIStore";
import { useAuthStore } from "@/store/useAuthStore";
import { Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({
  product,
  priority = false,
}: ProductCardProps) {
  const { isFavourite, toggleFavourite } = useFavouritesStore();
  const { addItem } = useCartStore();
  const { openCart } = useUIStore();
  const { user, openAuthModal } = useAuthStore();
  const favorited = isFavourite(product.id);

  const primaryImage =
    product.images[0]?.url || "/images/5-sleeve/1.jpeg";
  const hoverImage = product.images[1]?.url || primaryImage;

  const isOutOfStock =
    product.variants.length > 0 &&
    product.variants.every((v) => v.stock <= 0);

  const handleToggleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      openAuthModal("favourite");
      return;
    }
    toggleFavourite(product);
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) {
      toast.error("This product is currently out of stock");
      return;
    }
    if (!user) {
      openAuthModal("bag");
      return;
    }
    const defaultVariant = product.variants.find((v) => v.stock > 0) || product.variants[0];
    if (defaultVariant && defaultVariant.stock > 0) {
      addItem(product, defaultVariant, 1);
      toast.success(`Added ${product.name} (${defaultVariant.size}) to bag`);
      openCart();
    }
  };

  const discountPercent = product.discount_percent || 
    (product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)
      : null);

  const productSubtitle = product.tags[0] || `${product.category?.name || "Oversized Fit"} • Carbon`;

  return (
    <article className="group flex flex-col bg-white select-none">
      {/* 4:5 Aspect Ratio Container with rounded-lg (Stitch design) */}
      <div className="relative w-full aspect-[4/5] rounded-lg overflow-hidden bg-tile border border-hair group-hover:border-ink/20 transition-colors">
        <Link href={`/product/${product.slug}`} className="absolute inset-0 block">
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
            className={`w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-0 ${
              isOutOfStock ? "opacity-60" : ""
            }`}
          />

          {product.images.length > 1 && (
            <Image
              src={hoverImage}
              alt={`${product.name} angle`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
              className="w-full h-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Top-Left Tag: OUT OF STOCK, Red NEW, or Black HOT */}
        <div className="absolute top-2 left-2 z-10">
          {isOutOfStock ? (
            <span className="px-1.5 py-0.5 rounded bg-ink/90 text-white font-mono text-[10px] uppercase font-bold tracking-wider">
              OUT OF STOCK
            </span>
          ) : product.is_new ? (
            <span className="px-1.5 py-0.5 rounded bg-red text-white font-mono text-[10px] uppercase font-bold tracking-wider">
              NEW
            </span>
          ) : discountPercent && discountPercent >= 40 ? (
            <span className="px-1.5 py-0.5 rounded bg-ink text-white font-mono text-[10px] uppercase font-bold tracking-wider">
              HOT
            </span>
          ) : null}
        </div>

        {/* Top-Right Heart Button: Circle with translucent glass */}
        <button
          onClick={handleToggleFav}
          aria-label={favorited ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center text-ink hover:text-red active:scale-90 transition-transform z-10"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              favorited ? "fill-red text-red" : "text-ink/80 hover:text-red"
            }`}
            strokeWidth={1.5}
          />
        </button>
      </div>

      {/* Caption Content (Exact Stitch spec) */}
      <div className="flex flex-col gap-0.5 pt-2">
        <Link
          href={`/product/${product.slug}`}
          className="font-body font-bold text-xs sm:text-sm text-ink truncate hover:text-red transition-colors"
        >
          {product.name}
        </Link>

        <p className="font-body text-[11px] sm:text-xs text-muted truncate">
          {productSubtitle}
        </p>

        <div className="flex items-center gap-1.5 pt-0.5">
          <span className="font-display font-bold text-sm sm:text-base text-ink">
            {formatPrice(product.price)}
          </span>
          {product.compare_at_price && product.compare_at_price > product.price && (
            <span className="font-mono text-xs text-muted line-through">
              {formatPrice(product.compare_at_price)}
            </span>
          )}
          {discountPercent && discountPercent > 0 && (
            <span className="font-mono text-[11px] sm:text-xs text-red font-bold">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Size Availability Strip (Exact Stitch design: S • M • L • XL) */}
        <div className="flex flex-wrap items-center gap-1 pt-0.5 text-muted font-mono text-[10px]">
          {product.variants.map((v, i) => (
            <span key={v.id || v.size} className="flex items-center gap-1">
              <span className={v.stock > 0 ? "text-muted" : "line-through opacity-30"}>
                {v.size}
              </span>
              {i < product.variants.length - 1 && <span>•</span>}
            </span>
          ))}
        </div>

        {/* Enhanced Add to Bag / Out of Stock Button in the Card */}
        {isOutOfStock ? (
          <button
            type="button"
            disabled
            className="mt-3 w-full h-10 px-4 rounded-md bg-tile text-muted border border-hair font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center cursor-not-allowed"
          >
            <span>Out of Stock</span>
          </button>
        ) : (
          <button
            onClick={handleQuickAdd}
            className="mt-3 w-full h-10 px-4 rounded-md bg-ink hover:bg-black text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-sm hover:shadow-md"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Add to Bag</span>
          </button>
        )}
      </div>
    </article>
  );
}
