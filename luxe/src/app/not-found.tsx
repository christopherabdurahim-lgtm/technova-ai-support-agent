import Link from "next/link";
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(50%_50%_at_50%_50%,#2a1d14,#0a0908)] px-6 text-center">
      <div>
        <p className="eyebrow mb-6">404</p>
        <h1 className="font-display text-6xl md:text-8xl">This scent has faded.</h1>
        <p className="mt-6 text-ivory/60">The page you are looking for does not exist.</p>
        <Link href="/" className="btn btn-gold mt-10">LUXÉ</Link>
      </div>
    </main>
  );
}
