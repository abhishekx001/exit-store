import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product } from "@/types";
import { MOCK_PRODUCTS } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface ProductsState {
  products: Product[];
  isLoading: boolean;
  isSyncing: boolean;
  lastFetchedAt: number | null;

  // Actions
  fetchProducts: (force?: boolean) => Promise<void>;
  addProduct: (productData: Partial<Product>) => Promise<Product | null>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  toggleProductActive: (id: string) => Promise<boolean>;
  toggleProductStock: (id: string) => Promise<boolean>;
  seedMockProductsToSupabase: () => Promise<number>;
  resetToDefault: () => void;
}

export const useProductsStore = create<ProductsState>()(
  persist(
    (set, get) => ({
      products: MOCK_PRODUCTS,
      isLoading: false,
      isSyncing: false,
      lastFetchedAt: null,

      fetchProducts: async (force = false) => {
        const { lastFetchedAt, isSyncing } = get();
        // Throttle fetches within 30 seconds unless forced
        if (!force && lastFetchedAt && Date.now() - lastFetchedAt < 30000) {
          return;
        }

        if (isSyncing) return;

        try {
          set({ isSyncing: true });
          const supabase = createClient();
          if (!supabase) return;

          const { data, error } = await supabase
            .from("products")
            .select("*")
            .order("created_at", { ascending: false });

          if (error) {
            // Table might not exist yet or connection issue
            console.warn("Supabase products fetch note:", error.message);
            return;
          }

          if (data && data.length > 0) {
            // Normalize JSON data from Supabase
            const formatted: Product[] = data.map((item: any) => ({
              id: item.id,
              name: item.name,
              slug: item.slug,
              description: item.description || "",
              fabric: item.fabric || "",
              care: item.care || "",
              category_id: item.category_id || "cat-5-sleeve",
              price: Number(item.price) || 0,
              compare_at_price: item.compare_at_price ? Number(item.compare_at_price) : null,
              discount_percent: item.discount_percent ? Number(item.discount_percent) : 0,
              tags: Array.isArray(item.tags) ? item.tags : [],
              is_featured: Boolean(item.is_featured),
              is_new: Boolean(item.is_new),
              is_bestseller: Boolean(item.is_bestseller),
              is_active: item.is_active !== false,
              created_at: item.created_at || new Date().toISOString(),
              images: Array.isArray(item.images) ? item.images : [],
              variants: Array.isArray(item.variants) ? item.variants : [],
            }));

            set({ products: formatted, lastFetchedAt: Date.now() });
          }
        } catch (err) {
          console.error("Failed to sync products with Supabase:", err);
        } finally {
          set({ isSyncing: false });
        }
      },

      addProduct: async (productData) => {
        const newId = productData.id || `prod-${Date.now()}`;
        const slug =
          productData.slug ||
          (productData.name
            ? productData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") +
              "-" +
              Math.floor(Math.random() * 1000)
            : `item-${Date.now()}`);

        const newProduct: Product = {
          id: newId,
          name: productData.name || "Untitled Garment",
          slug,
          description: productData.description || "",
          fabric: productData.fabric || "100% Premium Cotton",
          care: productData.care || "Machine wash cold inside out",
          category_id: productData.category_id || "cat-5-sleeve",
          price: Number(productData.price) || 799,
          compare_at_price: productData.compare_at_price ? Number(productData.compare_at_price) : null,
          discount_percent: productData.discount_percent || 0,
          tags: productData.tags || ["new-arrival"],
          is_featured: productData.is_featured ?? false,
          is_new: productData.is_new ?? true,
          is_bestseller: productData.is_bestseller ?? false,
          is_active: productData.is_active ?? true,
          created_at: new Date().toISOString(),
          images: productData.images || [],
          variants: productData.variants || [
            { id: `var-${Date.now()}-m`, size: "M", color: "Default", color_hex: "#000000", sku: `${newId}-M`, stock: 15 },
            { id: `var-${Date.now()}-l`, size: "L", color: "Default", color_hex: "#000000", sku: `${newId}-L`, stock: 20 },
            { id: `var-${Date.now()}-xl`, size: "XL", color: "Default", color_hex: "#000000", sku: `${newId}-XL`, stock: 10 },
          ],
        };

        // 1. Optimistic local update
        set((state) => ({ products: [newProduct, ...state.products] }));

        // 2. Persist to Supabase
        try {
          const supabase = createClient();
          if (supabase) {
            const { error } = await supabase.from("products").insert({
              id: newProduct.id,
              name: newProduct.name,
              slug: newProduct.slug,
              description: newProduct.description,
              fabric: newProduct.fabric,
              care: newProduct.care,
              category_id: newProduct.category_id,
              price: newProduct.price,
              compare_at_price: newProduct.compare_at_price,
              discount_percent: newProduct.discount_percent,
              tags: newProduct.tags,
              is_featured: newProduct.is_featured,
              is_new: newProduct.is_new,
              is_bestseller: newProduct.is_bestseller,
              is_active: newProduct.is_active,
              images: newProduct.images,
              variants: newProduct.variants,
              created_at: newProduct.created_at,
            });

            if (error) {
              console.warn("Supabase save note (saved locally):", error.message);
            }
          }
        } catch (err) {
          console.error("Error saving to Supabase:", err);
        }

        toast.success(`"${newProduct.name}" added to catalog`);
        return newProduct;
      },

      updateProduct: async (id, updates) => {
        // 1. Optimistic local update
        set((state) => ({
          products: state.products.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        }));

        // 2. Persist to Supabase
        try {
          const supabase = createClient();
          if (supabase) {
            const { error } = await supabase
              .from("products")
              .update({
                ...updates,
                updated_at: new Date().toISOString(),
              })
              .eq("id", id);

            if (error) {
              console.warn("Supabase update note (updated locally):", error.message);
            }
          }
        } catch (err) {
          console.error("Error updating in Supabase:", err);
        }

        toast.success("Product updated successfully");
        return true;
      },

      deleteProduct: async (id) => {
        const productToDelete = get().products.find((p) => p.id === id);

        // 1. Optimistic local remove
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        }));

        // 2. Persist to Supabase
        try {
          const supabase = createClient();
          if (supabase) {
            const { error } = await supabase.from("products").delete().eq("id", id);
            if (error) {
              console.warn("Supabase delete note:", error.message);
            }
          }
        } catch (err) {
          console.error("Error deleting from Supabase:", err);
        }

        toast.success(`Removed ${productToDelete?.name || "product"} from store`);
        return true;
      },

      toggleProductActive: async (id) => {
        const product = get().products.find((p) => p.id === id);
        if (!product) return false;

        const nextState = !product.is_active;

        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? { ...p, is_active: nextState } : p
          ),
        }));

        try {
          const supabase = createClient();
          if (supabase) {
            await supabase
              .from("products")
              .update({ is_active: nextState })
              .eq("id", id);
          }
        } catch (err) {
          console.error("Error toggling product status:", err);
        }

        toast.success(nextState ? "Product is now LIVE" : "Product ARCHIVED / HIDDEN");
        return true;
      },

      toggleProductStock: async (id) => {
        const product = get().products.find((p) => p.id === id);
        if (!product) return false;

        const currentlyInStock =
          product.variants.length > 0 && product.variants.some((v) => v.stock > 0);
        const targetStock = currentlyInStock ? 0 : 15;

        const nextVariants =
          product.variants.length > 0
            ? product.variants.map((v) => ({ ...v, stock: targetStock }))
            : [
                {
                  id: `var-${Date.now()}-default`,
                  size: "Free Size",
                  color: "Default",
                  color_hex: "#000000",
                  sku: `${product.id}-FS`,
                  stock: targetStock,
                },
              ];

        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? { ...p, variants: nextVariants } : p
          ),
        }));

        try {
          const supabase = createClient();
          if (supabase) {
            await supabase
              .from("products")
              .update({
                variants: nextVariants,
                updated_at: new Date().toISOString(),
              })
              .eq("id", id);
          }
        } catch (err) {
          console.error("Error toggling stock status:", err);
        }

        toast.success(
          currentlyInStock ? "Marked as OUT OF STOCK" : "Marked as IN STOCK"
        );
        return true;
      },

      seedMockProductsToSupabase: async () => {
        const supabase = createClient();
        if (!supabase) {
          toast.error("Supabase client is not available.");
          return 0;
        }

        const itemsToSeed = MOCK_PRODUCTS.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description || "",
          fabric: p.fabric || "",
          care: p.care || "",
          category_id: p.category_id || "cat-5-sleeve",
          price: p.price,
          compare_at_price: p.compare_at_price || null,
          discount_percent: p.discount_percent || 0,
          tags: p.tags || [],
          is_featured: p.is_featured || false,
          is_new: p.is_new || false,
          is_bestseller: p.is_bestseller || false,
          is_active: p.is_active !== false,
          images: p.images || [],
          variants: p.variants || [],
          created_at: p.created_at || new Date().toISOString(),
        }));

        const { error, data } = await supabase
          .from("products")
          .upsert(itemsToSeed, { onConflict: "id" })
          .select("id");

        if (error) {
          console.error("Seeding error:", error);
          toast.error(`Sync error: ${error.message}`);
          return 0;
        }

        const count = data?.length || itemsToSeed.length;
        toast.success(`Successfully synced ${count} products to Supabase cloud!`);
        get().fetchProducts(true);
        return count;
      },

      resetToDefault: () => {
        set({ products: MOCK_PRODUCTS });
        toast.success("Restored local catalog to defaults");
      },
    }),
    {
      name: "exit-store-products-cache",
      partialize: (state) => ({ products: state.products }),
    }
  )
);
