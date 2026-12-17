import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[80svh] flex-col items-start justify-center pt-28">
      <p className="eyebrow">Error 404</p>
      <h1 className="display mt-4 text-7xl md:text-[11rem]">Lost in<br /><em className="text-primary">the dark.</em></h1>
      <p className="mt-8 max-w-md text-smoke">The page you were looking for has moved, sold out or never existed.</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">Back home</Link>
        <Link href="/shop" className="btn btn-ghost">Browse the shop</Link>
      </div>
    </div>
  );
}
