import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100svh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="display mt-4 text-7xl">Page not found</h1>
        <Link href="/" className="btn btn-primary mt-10">Back home</Link>
      </div>
    </div>
  );
}
