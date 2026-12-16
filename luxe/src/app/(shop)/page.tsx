import { Hero } from "@/components/home/hero";
import { Story } from "@/components/home/story";
import { BrandMarquee, Categories, Featured, FinderTeaser, GiftAndStores, NewArrivals, Newsletter, PromoStrip } from "@/components/home/sections";
import { db } from "@/lib/server/db";
import { campaignApplies } from "@/lib/server/orders";

export default async function HomePage() {
  const campaign = (await db.list("campaigns")).find((c) => campaignApplies(c, Number.MAX_SAFE_INTEGER));
  return (
    <>
      <Hero />
      <BrandMarquee />
      <Categories />
      <Featured />
      <Story />
      <FinderTeaser />
      <NewArrivals />
      <PromoStrip campaign={campaign ? { code: campaign.code, title: campaign.title } : null} />
      <GiftAndStores />
      <Newsletter />
    </>
  );
}
