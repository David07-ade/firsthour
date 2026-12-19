"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// The mark: a first-aid cross inside the first hour of a clock face.
export const Logo = ({ size = 32, dark }: { size?: number; dark?: boolean }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
    <circle cx="32" cy="32" r="30" fill="#16181d" stroke={dark ? "#ffc21a" : "none"} strokeWidth={dark ? 3 : 0} />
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
  speaker: "M4 9v6h4l5 4V5L8 9H4zM16 9a3 3 0 010 6M18.5 6.5a7 7 0 010 11",
  search: "M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM21 21l-5.2-5.2",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  home: "M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2",
};
export const Icon = ({ n, s = 22 }: { n: keyof typeof P | string; s?: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
);

const NAV = [["/", "Home"], ["/check", "Check alert"], ["/request", "Get paid"], ["/account", "Check account"], ["/wrong", "Wrong transfer"], ["/scam", "Scammed"], ["/cases", "My cases"]] as const;
const TABS = [["/", "Home", "home"], ["/check", "Check alert", "check"], ["/account", "Check account", "search"], ["/recover", "Money back", "wrong"], ["/cases", "My cases", "cases"]] as const;
const warmCases = () => { warm("/api/cases").catch(() => {}); warm("/api/request").catch(() => {}); };
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const on = (h: string) => (h === "/" ? path === "/" : h === "/check" ? path.startsWith("/check") : h === "/cases" ? path === "/cases" || (path.startsWith("/case/") && false) : h === "/recover" ? ["/recover", "/wrong", "/scam"].some((x) => path.startsWith(x)) || path.startsWith("/case/") : path.startsWith(h));
  return <>
    <Ambient />
    <a href="#main" className="sr">Skip to the page</a>
    <header className={"top" + (path === "/" ? " dark" : "")}><div className="top-in">
      <Link href="/" className="brand" aria-label="FirstHour home"><Logo dark={path === "/"} />FirstHour</Link>
      <nav aria-label="Main">{NAV.map(([h, t]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined} onPointerEnter={() => h === "/cases" && warmCases()}>{t}</Link>)}<Link href="/judges" aria-current={path === "/judges" ? "page" : undefined}>Judges</Link><Link href="/proof" aria-current={path === "/proof" ? "page" : undefined}>Proof</Link></nav>
      <div className="more"><Link href="/judges">Judges</Link><Link href="/proof">Proof</Link></div>
    </div></header>
    <main id="main">{children}</main>
    <nav className="tabs" aria-label="Tools">{TABS.map(([h, t, i]) => <Link key={h} href={h} onPointerDown={() => h === "/cases" && warmCases()} aria-current={on(h) || (h === "/check" && path.startsWith("/request")) ? "page" : undefined}><Icon n={i} />{t}</Link>)}</nav>
  </>;
}

export function Foot() {
  return <footer className="foot"><div className="wrap foot-grid">
    <div><Link href="/" className="brand" style={{ color: "#fff" }}><Logo dark />FirstHour</Link><p style={{ marginTop: 12, maxWidth: "34ch" }}>First aid when money goes wrong. Built for Nigerian shops, traders and families.</p></div>
    <div className="foot-col"><b>Tools</b><Link href="/check">Check an alert</Link><Link href="/request">Get paid safely</Link><Link href="/account">Check an account</Link><Link href="/wrong">Wrong transfer</Link><Link href="/scam">I've been scammed</Link><Link href="/cases">My cases</Link></div>
    <div className="foot-col"><b>For judges</b><Link href="/judges">Try it in two minutes</Link><Link href="/proof">Proof and sources</Link><a href="https://github.com/David07-ade/firsthour">Code on GitHub</a></div>
    <p className="foot-note">Guidance, not legal advice. FirstHour can't see bank accounts: the owner always confirms. Sample alerts are made up.</p>
  </div></footer>;
}

// The sign at the top of every tool page: yellow, condensed, with hazard tape underneath.
export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return <header className="phead"><div className="wrap phead-in"><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}{children}</div><div className="stripes" aria-hidden /></header>;
}

// A slow glow that drifts behind everything and leans toward the pointer on a computer.
export function Ambient() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(pointer: coarse)").matches) return;
    let raf = 0, x = 50, y = 30;
    const move = (e: PointerEvent) => { x = (e.clientX / innerWidth) * 100; y = (e.clientY / innerHeight) * 100; if (!raf) raf = requestAnimationFrame(() => { document.documentElement.style.setProperty("--gx", x + "%"); document.documentElement.style.setProperty("--gy", y + "%"); raf = 0; }); };
    addEventListener("pointermove", move, { passive: true }); return () => removeEventListener("pointermove", move);
  }, []);
  return <div className="ambient" aria-hidden><i className="blob a" /><i className="blob b" /></div>;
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

// Answers kept for a short while, so a page someone is about to open (or has just made) draws without waiting.
const memo = new Map<string, { at: number; p: Promise<unknown>; v?: unknown }>();
export function prime(url: string, v: unknown) { memo.set(url, { at: Date.now(), p: Promise.resolve(v), v }); }
export function peek<T>(url: string): T | undefined { const m = memo.get(url); return m && Date.now() - m.at < 60000 ? (m.v as T | undefined) : undefined; }
export function warm<T>(url: string): Promise<T> {
  const m = memo.get(url); if (m && Date.now() - m.at < 8000) return m.p as Promise<T>;
  const p = api<T>(url).then((v) => { const e = memo.get(url); if (e) e.v = v; return v; }); memo.set(url, { at: Date.now(), p, v: m?.v }); p.catch(() => memo.delete(url)); return p;
}
export const forget = (url: string) => memo.delete(url);
export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) }, body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body, cache: "no-store" });
  const j = await r.json().catch(() => ({ error: "The server didn't answer properly. Try again." }));
  if (!r.ok) throw new Error(j.error ?? "Something went wrong. Try again.");
  return j as T;
}

export const naira = (n?: number | null) => (n === undefined || n === null || isNaN(n) ? "" : "₦" + n.toLocaleString("en-NG", { maximumFractionDigits: 2 }));
export const parseNaira = (s: string) => { const v = Number(s.replace(/[₦,\s]|ngn|n(?=\d)/gi, "")); return s.trim() && isFinite(v) && v > 0 ? v : undefined; };
