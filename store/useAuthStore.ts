import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  };
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalAction: "bag" | "favourite" | null;

  // Actions
  setUser: (user: AuthUser | null) => void;
  openAuthModal: (action?: "bag" | "favourite" | null) => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  demoSignIn: (name?: string, email?: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isAuthModalOpen: false,
      authModalAction: null,

      setUser: (user) =>
        set({ user, isAuthModalOpen: false, authModalAction: null }),

      openAuthModal: (action = null) => {
        set({ isAuthModalOpen: true, authModalAction: action ?? null });
      },

      closeAuthModal: () => {
        set({ isAuthModalOpen: false, authModalAction: null });
      },

      signInWithGoogle: async () => {
        try {
          set({ isLoading: true });
          const supabase = createClient();
          if (!supabase) {
            toast.error(
              "Supabase project not connected yet! Please check your .env.local file.",
              { duration: 5000 }
            );
            return;
          }

          const currentPath =
            typeof window !== "undefined"
              ? window.location.pathname + window.location.search
              : "/";
          const redirectTo =
            typeof window !== "undefined"
              ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(currentPath)}`
              : undefined;

          const { data, error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo,
              queryParams: {
                access_type: "offline",
                prompt: "consent",
              },
            },
          });

          if (error) {
            toast.error(error.message);
          } else if (data?.url) {
            window.location.href = data.url;
          }
        } catch (err: any) {
          toast.error(err?.message || "Failed to initiate Google sign in");
        } finally {
          set({ isLoading: false });
        }
      },

      signOut: async () => {
        try {
          const supabase = createClient();
          if (supabase) {
            await supabase.auth.signOut();
          }
        } catch {
          // Ignore
        }
        set({ user: null });
        toast.success("Signed out successfully");
      },

      demoSignIn: (name = "Google User", email = "user@gmail.com") => {
        const demoUser: AuthUser = {
          id: "google-usr-" + Date.now(),
          email,
          user_metadata: {
            full_name: name,
            name,
            avatar_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=face",
          },
        };
        set({ user: demoUser, isAuthModalOpen: false, authModalAction: null });
        toast.success(`Signed in as ${name}`);
      },
    }),
    {
      name: "exit-auth-session",
      partialize: (state) => ({ user: state.user }),
    }
  )
);
