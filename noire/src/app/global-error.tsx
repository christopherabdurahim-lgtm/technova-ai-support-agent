"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#07060a", color: "#f3efe9", fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100vh" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 40, fontFamily: "serif" }}>Something went wrong.</h1>
          <button onClick={reset} style={{ marginTop: 24, padding: "12px 24px", borderRadius: 999, border: "1px solid #f3efe9", background: "transparent", color: "inherit" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
