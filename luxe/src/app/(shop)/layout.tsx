import { Header } from "@/components/header";
import { CartDrawer } from "@/components/cart-drawer";
import { SearchOverlay } from "@/components/search-overlay";
import { DemoBanner, FloatingContact, Footer } from "@/components/footer";
import { SmoothScroll } from "@/components/smooth-scroll";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main id="main" className="min-h-dvh">{children}</main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <FloatingContact />
      <DemoBanner />
    </>
  );
}
