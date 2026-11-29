"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Lock, Heart, ShoppingBag } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { BRAND_NAME, BRAND_RED } from "@/lib/brand";

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authModalAction, signInWithGoogle, demoSignIn, isLoading } =
    useAuthStore();

  if (!isAuthModalOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeAuthModal}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md bg-white border border-hair rounded-lg shadow-2xl p-6 sm:p-8 z-10 select-none overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={closeAuthModal}
            className="absolute top-4 right-4 p-2 text-muted hover:text-ink rounded-full hover:bg-paper transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Top Brand Header */}
          <div className="text-center space-y-2 mb-6">
            <span
              className="font-display italic font-black text-2xl uppercase tracking-tight block"
              style={{ color: BRAND_RED }}
            >
              {BRAND_NAME}
            </span>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-paper rounded-full text-xs font-mono text-muted">
              <Lock className="w-3.5 h-3.5 text-red" />
              <span>Google Authentication Required</span>
            </div>
          </div>

          {/* Action Context Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-14 h-14 rounded-full bg-paper flex items-center justify-center text-ink border border-hair">
              {authModalAction === "bag" ? (
                <ShoppingBag className="w-6 h-6 text-red" />
              ) : (
                <Heart className="w-6 h-6 text-red fill-red" />
              )}
            </div>
          </div>

          {/* Title & Description */}
          <div className="text-center space-y-2 mb-6">
            <h3 className="font-display font-bold text-lg sm:text-xl uppercase text-ink tracking-tight">
              {authModalAction === "bag"
                ? "Sign in to Add to Bag"
                : authModalAction === "favourite"
                ? "Sign in to Save Favourites"
                : "Sign in with Google"}
            </h3>
            <p className="text-xs text-muted font-body leading-relaxed max-w-xs mx-auto">
              Please sign in with your Google account to sync and manage your shopping bag and saved wishlist.
            </p>
          </div>

          {/* Google Sign In Button */}
          <div className="space-y-3">
            <button
              onClick={() => signInWithGoogle()}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border-2 border-hair hover:border-ink rounded-md font-mono text-xs font-bold text-ink shadow-sm hover:shadow transition-all active:scale-[0.99] disabled:opacity-50"
            >
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isLoading ? "CONNECTING TO GOOGLE..." : "CONTINUE WITH GOOGLE"}</span>
            </button>

            <button
              onClick={() => demoSignIn("Google User", "shopper@gmail.com")}
              className="w-full text-center py-2 text-[11px] font-mono text-muted hover:text-ink hover:underline transition-colors"
            >
              (Test with Demo Google Account)
            </button>
          </div>

          {/* Privacy Note */}
          <div className="mt-6 pt-4 border-t border-hair text-center">
            <span className="text-[10px] font-mono text-muted">
              Secured by Supabase Auth · No password needed
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
