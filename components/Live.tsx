"use client";
// Runs the real rules in the browser, instantly, so judges can try to fool them and see every sample tested live.
import { useEffect, useMemo, useState } from "react";
import { check, VERDICT_SAY } from "@/lib/alert";
import { SAMPLES } from "@/lib/samples";
import { Sms } from "./Sms";
import { parseNaira } from "./ui";

export function FoolIt() {
  const [text, setText] = useState("Acct:22****7812 Amt:NGN60,000.00 CR Desc:TRF FROM KEMI ADE Avail Bal:NGN61,200.00 Date:18-12-2026 15:02");
  const [sender, setSender] = useState("AccessBank"), [before, setBefore] = useState("1200"), [lit, setLit] = useState<number | null>(null);
  const r = useMemo(() => check(text, { sender: sender || undefined, before: parseNaira(before) }), [text, sender, before]);
  return <div className="grid2" style={{ alignItems: "start" }}>
    <div className="card" style={{ display: "grid", gap: 12 }}>
      <div><label className="f" htmlFor="fool">Write or edit an alert</label><textarea id="fool" className="in" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} /></div>
      <div className="row"><div><label className="f" htmlFor="fs">Sender</label><input id="fs" className="in" value={sender} onChange={(e) => setSender(e.target.value)} /></div><div><label className="f" htmlFor="fb">Balance before</label><input id="fb" className="in" inputMode="decimal" value={before} onChange={(e) => setBefore(e.target.value)} /></div></div>
      <div className={"verdict " + r.verdict} aria-live="polite"><h3>{VERDICT_SAY[r.verdict].title}</h3><p className="small">{r.findings.filter((f) => f.level !== "info").map((f) => f.title).join(". ") || VERDICT_SAY[r.verdict].say}</p></div>
      <p className="hint">Try: change the sender to 08031234567, add "pending", or make the balance not add up. It updates as you type, with the same rules the app uses.</p>
    </div>
    <div style={{ display: "grid", justifyItems: "center" }}><Sms text={text} sender={sender} findings={r.findings} verdict={r.verdict} lit={lit} setLit={setLit} stamped /></div>
  </div>;
}

export function Suite() {
  const [n, setN] = useState(0), [ms, setMs] = useState<number | null>(null);
  const rows = useMemo(() => SAMPLES.map((s) => { const r = check(s.text, s.ctx); return { s, r, pass: r.verdict === s.expect }; }), []);
  useEffect(() => {
    const t0 = performance.now(); for (let i = 0; i < 1000; i++) check(SAMPLES[i % SAMPLES.length].text, SAMPLES[i % SAMPLES.length].ctx); setMs(performance.now() - t0);
    let i = 0; const t = setInterval(() => { i++; setN(i); if (i >= rows.length) clearInterval(t); }, 70); return () => clearInterval(t);
  }, [rows.length]);
  const shown = rows.slice(0, n), passed = shown.filter((x) => x.pass).length;
  return <div style={{ display: "grid", gap: 14 }}>
    <div className="card" style={{ display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "space-between", alignItems: "center" }}>
      <p style={{ fontSize: 20 }}><b className="num">{passed} of {rows.length}</b> samples got the right verdict, run just now in your browser.</p>
      {ms !== null && <p className="small muted num">1,000 checks took {ms.toFixed(0)} ms on this device.</p>}
      <div className="meter" style={{ width: "100%" }}><i style={{ width: `${(n / rows.length) * 100}%` }} /></div>
    </div>
    <div className="scroll-x"><table className="tbl stack">
      <thead><tr><th>Sample</th><th>Should be</th><th>FirstHour said</th><th>Why</th></tr></thead>
      <tbody>{shown.map(({ s, r, pass }) => <tr key={s.id} className="fade-in"><td><b>{s.title}</b></td><td><span className={"chip " + s.expect}>{VERDICT_SAY[s.expect].title}</span></td><td><span className={"chip " + (pass ? "pass" : "miss")}>{pass ? "Right" : "Wrong"}</span> <span className="small">{r.findings.filter((f) => f.level !== "info").map((f) => f.title).slice(0, 2).join("; ") || "No red flags"}</span></td><td className="small">{s.why}</td></tr>)}</tbody>
    </table></div>
  </div>;
}
