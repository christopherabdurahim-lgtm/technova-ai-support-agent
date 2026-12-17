"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

export function AdminSearch({ placeholder, param = "q" }: { placeholder: string; param?: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get(param) ?? "");
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get(param) ?? "") === value) return;
      const p = new URLSearchParams(params.toString());
      value ? p.set(param, value) : p.delete(param);
      p.delete("page");
      router.replace(`${path}?${p}`);
    }, 300);
    return () => clearTimeout(t);
  }, [value, params, param, path, router]);
  return (
    <label className="relative block w-full max-w-xs">
      <span className="sr-only">{placeholder}</span>
      <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mist" />
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className="field !h-10 !rounded-full !pl-10 !text-sm" data-testid="admin-search" />
    </label>
  );
}
