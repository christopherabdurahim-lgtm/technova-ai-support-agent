"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-x flex min-h-[80svh] flex-col items-start justify-center pt-28">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display mt-4 text-6xl md:text-8xl">A moment, please.</h1>
      <p className="mt-6 max-w-md text-smoke">We hit an unexpected problem loading this page. Your bag is safe.{error.digest && <span className="mt-2 block font-mono text-xs text-mist">Ref: {error.digest}</span>}</p>
      <div className="mt-10 flex gap-3">
        <button onClick={reset} className="btn btn-primary">Try again</button>
        <Link href="/" className="btn btn-ghost">Home</Link>
      </div>
    </div>
  );
}
