"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-5xl">Something went wrong.</h1>
        <button onClick={reset} className="btn btn-gold mt-10">Try again</button>
      </div>
    </main>
  );
}
