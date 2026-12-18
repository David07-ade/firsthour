"use client";
// The alert as a phone shows it, with every suspicious part underlined and pinned to its finding.
import type { Finding, Verdict } from "@/lib/alert";

type Seg = { text: string; f?: number; level?: string; first?: boolean };
export function segments(text: string, findings: Finding[]): Seg[] {
  const ranges: { a: number; b: number; f: number; level: string }[] = [];
  findings.forEach((f, i) => { if (f.level !== "info") for (const [a, b] of f.marks) ranges.push({ a, b, f: i, level: f.level }); });
  ranges.sort((x, y) => x.a - y.a || y.b - x.b);
  const out: Seg[] = []; let at = 0; const seen = new Set<number>();
  for (const r of ranges) {
    if (r.a < at || r.b > text.length) continue; // overlapping marks: keep the first
    if (r.a > at) out.push({ text: text.slice(at, r.a) });
    out.push({ text: text.slice(r.a, r.b), f: r.f, level: r.level, first: !seen.has(r.f) }); seen.add(r.f); at = r.b;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

export function Sms({ text, sender, findings, verdict, lit, setLit, scanning, stamped, sub = "Text message" }: { sub?: string; text: string; sender?: string; findings: Finding[]; verdict?: Verdict; lit?: number | null; setLit?: (n: number | null) => void; scanning?: boolean; stamped?: boolean }) {
  const segs = segments(text, findings);
  const name = sender || "Alert";
  const stamp = verdict === "fake" ? ["FAKE SIGNS", "don't release"] : verdict === "unsure" ? ["NOT PROVEN", "confirm first"] : verdict === "clear" ? ["NO RED FLAGS", "still confirm"] : null;
  return <div className="phone" aria-label="The alert, as a phone shows it">
    <div className={"phone-screen" + (scanning ? " scanning" : "")}>
      <div className="phone-head"><span className="avatar" aria-hidden>{name.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase() || "?"}</span><b>{name}</b><span className="small muted">{sub}</span></div>
      <div className="bubble">{segs.map((s, i) => s.f === undefined ? <span key={i}>{s.text}</span> :
        <mark key={i} className={(s.level === "warn" ? "warn" : "") + (lit === s.f ? " on" : "")} onMouseEnter={() => setLit?.(s.f!)} onMouseLeave={() => setLit?.(null)}>{s.text}{s.first && stamped && <span className="pin" aria-hidden>{s.f! + 1}</span>}</mark>)}</div>
      <div className="scan" aria-hidden />
      {stamp && stamped && <div className={"stamp hit " + verdict} aria-hidden>{stamp[0]}<small>{stamp[1]}</small></div>}
    </div>
  </div>;
}
