"use client";
import Image from "next/image";
import Link from "next/link";
import { useSettings } from "@/components/providers/settings-provider";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  const s = useSettings();
  return (
    <Link href="/" aria-label={`${s.name} — home`} className={cn("inline-flex items-center", className)}>
      {s.logoImage ? (
        <Image src={s.logoImage} alt={s.name} width={140} height={36} className="h-7 w-auto" unoptimized priority />
      ) : (
        <span className="font-display text-[1.65rem] leading-none tracking-[0.18em]">{s.logoText}</span>
      )}
    </Link>
  );
}
