"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// The mark: a first-aid cross inside the first hour of a clock face.
export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
    <circle cx="32" cy="32" r="30" fill="#10201a" />
    <path d="M32 32 L32 6 A26 26 0 0 1 54.5 19 Z" fill="#ffc21a" />
    <rect x="26" y="18" width="12" height="28" rx="3" fill="#fff" /><rect x="18" y="26" width="28" height="12" rx="3" fill="#fff" />
  </svg>
);

const P: Record<string, string> = {
  check: "M9 12l2 2 4-4M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  wrong: "M4 7h13l-3-3M20 17H7l3 3M17 4l3 3-3 3M7 14l-3 3 3 3",
  scam: "M12 9v4m0 4h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  cases: "M4 5h16v14H4zM4 9h16M9 13h6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  copy: "M8 8h11v11H8zM5 16V5h11",
  wa: "M20.5 3.5A11 11 0 003.4 17.3L2 22l4.8-1.3A11 11 0 0020.5 3.5zM8.5 7.5c.3-.6.6-.6 1-.6h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.6.8c-.1.2-.2.3 0 .6.6 1 1.7 2.2 3.1 2.8.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.8.9c.3.1.4.3.4.5 0 .5-.2 1.2-.6 1.6-.5.5-1.5 1-2.6.8-2.6-.5-5.6-3.2-6.4-5.6-.4-1-.3-1.9 0-2.4z",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  print: "M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z",
  cal: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",
  up: "M12 19V5M6 11l6-6 6 6",
  tick: "M5 13l4 4L19 7",
  x: "M6 6l12 12M18 6L6 18",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2",
};
export const Icon = ({ n, s = 22 }: { n: keyof typeof P | string; s?: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
);

const TOOLS = [["/check", "Check alert", "check"], ["/wrong", "Wrong transfer", "wrong"], ["/scam", "Scammed", "scam"], ["/cases", "My cases", "cases"]] as const;
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const on = (h: string) => (h === "/check" ? path.startsWith("/check") : h === "/cases" ? path === "/cases" || path.startsWith("/case/") : path.startsWith(h));
  return <>
    <a href="#main" className="sr">Skip to the page</a>
    <header className="top"><div className="top-in">
      <Link href="/" className="brand" aria-label="FirstHour home"><Logo />FirstHour</Link>
      <nav aria-label="Main">{TOOLS.map(([h, t]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined}>{t}</Link>)}<Link href="/judges" aria-current={path === "/judges" ? "page" : undefined}>Judges</Link><Link href="/proof" aria-current={path === "/proof" ? "page" : undefined}>Proof</Link></nav>
      <div className="more"><Link href="/judges">Judges</Link><Link href="/proof">Proof</Link></div>
    </div></header>
    <main id="main">{children}</main>
    <nav className="tabs" aria-label="Tools">{TOOLS.map(([h, t, i]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined}><Icon n={i} />{t}</Link>)}</nav>
  </>;
}

export function Foot() {
  return <footer className="foot"><div className="wrap foot-in">
    <span><b>FirstHour</b>, first aid when money goes wrong.</span>
    <Link href="/judges">For judges</Link><Link href="/proof">Proof and sources</Link><a href="https://github.com/David07-ade/firsthour">Code</a>
    <span>Guidance, not legal advice. FirstHour can't see bank accounts: the owner always confirms.</span>
  </div></footer>;
}

export function useToast() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => { if (!t) return; const x = setTimeout(() => setT(null), 2400); return () => clearTimeout(x); }, [t]);
  return [t ? <div className="toast" role="status">{t}</div> : null, setT] as const;
}

export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const a = document.createElement("textarea"); a.value = text; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select();
    const ok = document.execCommand("copy"); a.remove(); return ok;
  }
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) }, body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body, cache: "no-store" });
  const j = await r.json().catch(() => ({ error: "The server didn't answer properly. Try again." }));
  if (!r.ok) throw new Error(j.error ?? "Something went wrong. Try again.");
  return j as T;
}

export const naira = (n?: number | null) => (n === undefined || n === null || isNaN(n) ? "" : "₦" + n.toLocaleString("en-NG", { maximumFractionDigits: 2 }));
export const parseNaira = (s: string) => { const v = Number(s.replace(/[₦,\s]|ngn|n(?=\d)/gi, "")); return s.trim() && isFinite(v) && v > 0 ? v : undefined; };
