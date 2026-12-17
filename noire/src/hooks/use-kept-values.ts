"use client";
import { useState } from "react";

/**
 * React resets a <form action> after it runs. Wrap the action with this hook and use
 * `kept.field ?? fallback` as each input's defaultValue so a failed submission keeps
 * what the visitor typed. Password fields are never kept.
 */
export function useKeptValues(action: (fd: FormData) => void) {
  const [kept, setKept] = useState<Record<string, string>>({});
  const wrapped = (fd: FormData) => {
    const next: Record<string, string> = {};
    fd.forEach((v, k) => { if (typeof v === "string" && !/password/i.test(k)) next[k] = v; });
    setKept(next);
    action(fd);
  };
  return [kept, wrapped] as const;
}
