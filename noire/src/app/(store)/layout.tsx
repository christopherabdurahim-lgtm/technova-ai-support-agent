import { getSettings, toPublicSettings } from "@/lib/settings";
import { getCategories, getCollections } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { SettingsProvider } from "@/components/providers/settings-provider";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { Cursor } from "@/components/motion/cursor";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/layout/cart-drawer";
import { SearchOverlay } from "@/components/layout/search-overlay";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { Toaster } from "@/components/ui/toaster";
import { WishlistSync } from "@/components/layout/wishlist-sync";
import { StoreHydration } from "@/components/providers/store-hydration";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories, collections, user] = await Promise.all([
    getSettings(), getCategories(), getCollections(), getCurrentUser(),
  ]);
  const pub = toPublicSettings(settings);
  const nav = {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, image: c.image })),
    collections: collections.map((c) => ({ slug: c.slug, name: c.name, tagline: c.tagline, image: c.image })),
  };
  const account = user ? { name: user.name, isAdmin: user.role === "admin" } : null;
  return (
    <SettingsProvider value={pub}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-bone focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <div className="grain" aria-hidden />
      <SmoothScroll />
      <Cursor />
      <Header nav={nav} account={account} />
      <MobileMenu nav={nav} account={account} />
      <SearchOverlay />
      <CartDrawer />
      <StoreHydration />
      <WishlistSync signedIn={Boolean(user)} />
      <main id="main" className="relative min-h-[70vh]">{children}</main>
      <Footer nav={nav} />
      <Toaster />
    </SettingsProvider>
  );
}
