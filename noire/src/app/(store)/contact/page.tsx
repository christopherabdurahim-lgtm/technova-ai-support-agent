import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/account/contact-form";
import { SplitReveal } from "@/components/motion/reveal";

export const metadata: Metadata = { title: "Contact", description: "Contact the NOIRÉ concierge — orders, sizing, repairs and private appointments.", alternates: { canonical: "/contact" } };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const [s, { subject }] = await Promise.all([getSettings(), searchParams]);
  return (
    <div className="container-x pt-32 md:pt-44">
      <div className="grid gap-16 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Concierge</p>
          <SplitReveal as="h1" immediate text={"Let's talk."} className="display mt-4 text-6xl md:text-9xl" />
          <p className="mt-8 max-w-md text-smoke">Sizing advice, order questions, repairs or a private appointment at the atelier — our concierge replies within one business day.</p>
          <dl className="mt-12 grid gap-8 sm:grid-cols-2">
            <div><dt className="eyebrow">Email</dt><dd className="mt-2"><a href={`mailto:${s.email}`} className="link-underline">{s.email}</a></dd></div>
            <div><dt className="eyebrow">Phone</dt><dd className="mt-2"><a href={`tel:${s.phone.replace(/\s+/g, "")}`} className="link-underline">{s.phone}</a></dd></div>
            <div className="sm:col-span-2"><dt className="eyebrow">Atelier</dt><dd className="mt-2">{s.address}</dd></div>
            <div className="sm:col-span-2"><dt className="eyebrow">Hours</dt><dd className="mt-2 text-smoke">Tuesday – Saturday, 11:00 – 20:00 · Late appointments on request</dd></div>
          </dl>
        </div>
        <ContactForm defaultSubject={subject} />
      </div>
    </div>
  );
}
