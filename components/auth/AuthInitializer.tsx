"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/store/useAuthStore";
import { useFavouritesStore } from "@/store/useFavouritesStore";
import { useCartStore } from "@/store/useCartStore";
import { useProductsStore } from "@/store/useProductsStore";

export function AuthInitializer() {
  const setUser = useAuthStore((s) => s.setUser);
  const loadFavourites = useFavouritesStore((s) => s.loadFavouritesForUser);
  const loadCart = useCartStore((s) => s.loadCartForUser);
  const welcomedRef = useRef(false);

  useEffect(() => {
    // 0. Fetch live catalog from Supabase
    useProductsStore.getState().fetchProducts();

    const supabase = createClient();
    if (!supabase) return;

    // Helper to sync user state
    const syncUser = (user: any, showToast = false) => {
      if (!user) {
        setUser(null);
        return;
      }
      const u = {
        id: user.id,
        email: user.email,
        user_metadata: user.user_metadata,
      };
      setUser(u);
      loadFavourites(u);
      loadCart(u);

      if (showToast && !welcomedRef.current) {
        welcomedRef.current = true;
        const displayName =
          u.user_metadata?.name ||
          u.user_metadata?.full_name?.split(" ")[0] ||
          u.email?.split("@")[0] ||
          "there";
        toast.success(`Welcome back, ${displayName}! Your Google account is connected.`);
      }
    };

    // 1. Immediately check active local session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        syncUser(session.user, false);
      }
    });

    // 2. Handle errors, URL hash, or PKCE code params
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const authError =
        searchParams.get("auth_error") ||
        searchParams.get("error_description") ||
        searchParams.get("error");

      if (authError) {
        toast.error(`Sign in problem: ${authError}`, { duration: 6000 });
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete("auth_error");
          url.searchParams.delete("error_description");
          url.searchParams.delete("error");
          window.history.replaceState(
            null,
            "",
            url.pathname + (url.search && url.search !== "?" ? url.search : "")
          );
        } catch {}
      }

      if (window.location.hash.includes("access_token")) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.user) {
            syncUser(session.user, true);
            try {
              window.history.replaceState(null, "", window.location.pathname);
            } catch {}
          }
        });
      }

      const authCode = searchParams.get("auth_code") || searchParams.get("code");
      if (authCode) {
        supabase.auth.exchangeCodeForSession(authCode).then(({ data, error }) => {
          if (data?.session?.user) {
            syncUser(data.session.user, true);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete("auth_code");
              url.searchParams.delete("code");
              window.history.replaceState(
                null,
                "",
                url.pathname + (url.search && url.search !== "?" ? url.search : "")
              );
            } catch {}
          } else if (error) {
            console.error("Client code exchange error:", error);
            toast.error(`Authentication error: ${error.message}`, { duration: 6000 });
          }
        });
      }
    }

    // 3. Listen to auth state transitions
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        syncUser(session.user, event === "SIGNED_IN");
      } else if (event === "SIGNED_OUT") {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setUser, loadFavourites, loadCart]);

  return null;
}
