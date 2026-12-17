"use client";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useWishlist } from "@/stores/wishlist";
import { useUI } from "@/stores/ui";
import { setWishlisted } from "@/actions/engagement";
import { cn } from "@/lib/utils";

export function WishlistButton({ productId, name, className, size = "md" }: { productId: string; name: string; className?: string; size?: "md" | "lg" }) {
  const saved = useWishlist((s) => s.ids.includes(productId));
  const toggle = useWishlist((s) => s.toggle);
  const toast = useUI((s) => s.toast);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const on = mounted && saved;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = toggle(productId);
        void setWishlisted(productId, next);
        toast({ title: next ? "Saved to wishlist" : "Removed from wishlist", description: name });
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        "grid place-items-center rounded-full transition",
        size === "lg" ? "size-12 border border-line hover:border-bone" : "size-9 bg-ink/40 backdrop-blur-md hover:bg-ink/70",
        className,
      )}
    >
      <motion.span key={String(on)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
        <Heart className={cn(size === "lg" ? "size-5" : "size-4", on ? "fill-accent text-accent" : "")} strokeWidth={1.5} />
      </motion.span>
    </button>
  );
}
