import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product } from "@/types";
import { safeVibrate } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { MOCK_PRODUCTS } from "@/lib/mock-data";

interface FavouritesState {
  items: Product[];
  toggleFavourite: (product: Product, userId?: string) => Promise<void>;
  isFavourite: (productId: string) => boolean;
  clearFavourites: () => void;
  loadFavouritesForUser: (user: any) => Promise<void>;
}

export const useFavouritesStore = create<FavouritesState>()(
  persist(
    (set, get) => ({
      items: [],

      toggleFavourite: async (product, userId) => {
        safeVibrate([8, 30, 12]);
        const exists = get().items.some((p) => p.id === product.id);
        const newItems = exists
          ? get().items.filter((p) => p.id !== product.id)
          : [product, ...get().items];

        set({ items: newItems });

        // Sync with Supabase if available
        try {
          const supabase = createClient();
          if (supabase && userId) {
            const productIds = newItems.map((p) => p.id);
            // 1. Sync to user_metadata (works on all Supabase projects automatically)
            await supabase.auth.updateUser({
              data: { favourites: productIds },
            });

            // 2. Also sync to DB table if configured
            if (!exists) {
              await supabase.from("favourites").upsert({
                user_id: userId,
                product_id: product.id,
              });
            } else {
              await supabase
                .from("favourites")
                .delete()
                .match({ user_id: userId, product_id: product.id });
            }
          }
        } catch {
          // Fallback to local storage silently
        }
      },

      isFavourite: (productId) => {
        return get().items.some((p) => p.id === productId);
      },

      clearFavourites: () => set({ items: [] }),

      loadFavouritesForUser: async (user) => {
        if (!user) return;
        try {
          const supabase = createClient();
          const savedIds: string[] = user.user_metadata?.favourites || [];

          if (savedIds.length > 0) {
            const matchedProducts = MOCK_PRODUCTS.filter((p) =>
              savedIds.includes(p.id)
            );
            if (matchedProducts.length > 0) {
              set({ items: matchedProducts });
              return;
            }
          }

          if (supabase) {
            const { data } = await supabase
              .from("favourites")
              .select("product_id")
              .eq("user_id", user.id);
            if (data && data.length > 0) {
              const dbIds = data.map((d: any) => d.product_id);
              const matchedProducts = MOCK_PRODUCTS.filter((p) =>
                dbIds.includes(p.id)
              );
              set({ items: matchedProducts });
            }
          }
        } catch {
          // Keep local storage items
        }
      },
    }),
    {
      name: "exit-favourites-store",
    }
  )
);
