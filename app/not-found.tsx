import Link from "next/link";
export default function NotFound() {
  return <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, background: "var(--yellow)" }}>
    <div style={{ maxWidth: 520 }}><h1 style={{ fontSize: "clamp(44px,9vw,80px)" }}>This page isn't here</h1><p className="lead" style={{ margin: "14px 0 24px" }}>The link may be old or mistyped.</p><Link className="btn" href="/">Go to FirstHour</Link></div>
  </main>;
}
