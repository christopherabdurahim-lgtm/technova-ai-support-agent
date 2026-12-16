import "server-only";
import { cookies, headers } from "next/headers";
import { defaultLocale, locales } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/types";

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get("luxe_locale")?.value as Locale | undefined;
  if (c && locales.includes(c)) return c;
  const al = ((await headers()).get("accept-language") ?? "").toLowerCase();
  if (al.startsWith("uz")) return "uz";
  if (al.startsWith("en")) return "en";
  return defaultLocale;
}
