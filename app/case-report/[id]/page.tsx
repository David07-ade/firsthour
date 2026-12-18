"use client";
// A case report to keep, print or hand to a bank officer or the police: the facts, the timeline, every step and letter, and the sources.
import { use, useEffect, useMemo, useState } from "react";
import { letter, plan, SCAM_TYPES, type CaseKind, type Details } from "@/lib/recover";
import { SOURCES } from "@/lib/sources";
import { milestones } from "@/components/Timeline";
import { api, Logo, naira } from "@/components/ui";

type Row = { id: string; created: string; kind: CaseKind; details: Details; done: Record<string, string>; resolved: string | null };
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "long", timeStyle: "short" }) : "—");

export default function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<Row | null>(null), [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<Row>(`/api/case/${id}`).then(setRow).catch((e) => setErr(e.message)); }, [id]);
  const steps = useMemo(() => (row ? plan(row.kind, row.details, row.created) : []), [row]);
  useEffect(() => { if (row && new URLSearchParams(location.search).has("print")) setTimeout(() => print(), 600); }, [row]);
  if (err) return <main className="report"><h1>{err}</h1></main>;
  if (!row) return <main className="report"><p>Loading the report…</p></main>;
  const d = row.details, used = [...new Set(steps.flatMap((s) => s.source ?? []))];
  const letters = [...new Set(steps.map((s) => s.letter).filter(Boolean))] as ("bank" | "recipient" | "cbn" | "police")[];
  const facts: [string, string][] = [["Case", row.kind === "wrong" ? "Money sent to the wrong account" : `Scam${d.scamType ? `: ${SCAM_TYPES[d.scamType]}` : ""}`], ["Amount", naira(d.amount)], ["When it happened", fmt(d.at)], ["From", [d.name, d.account, d.bank].filter(Boolean).join(", ") || "—"], ["To", [d.toName, d.toAccount, d.toBank].filter(Boolean).join(", ") || "—"], ["Session ID", d.session ?? "—"], ["Bank reference", d.bankRef ?? "—"], ["Status", row.resolved ? `Resolved on ${fmt(row.resolved)}` : "Open"]];

  return <main className="report">
    <div className="no-print report-bar"><button className="btn" onClick={() => print()}>Save as PDF or print</button><a className="btn ghost" href={`/case/${id}`}>Back to the case</a></div>
    <header className="report-head"><div className="brand"><Logo />FirstHour</div><div><h1>Case report</h1><p className="muted">Reference {row.id.toUpperCase()}. Made {fmt(new Date().toISOString())}.</p></div></header>
    <section><h2>The facts</h2><table className="report-t"><tbody>{facts.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>
      {d.story && <p style={{ marginTop: 10 }}><b>What happened:</b> {d.story}</p>}</section>
    <section><h2>Timeline</h2><table className="report-t"><tbody>{milestones(row, steps).map((m) => <tr key={m.id}><th>{m.label}</th><td>{m.text ? m.when ?? "Not yet" : m.done ? fmt(m.when) : m.when ? `Due ${fmt(m.when)}` : "Not yet"}</td></tr>)}</tbody></table></section>
    <section><h2>Steps</h2><ol className="report-steps">{steps.map((s) => <li key={s.id}><b>{s.title}</b> {row.done[s.id] ? `(done ${fmt(row.done[s.id])})` : s.due ? `(due ${fmt(s.due)})` : s.optional ? "(if it applies)" : ""}<p>{s.body}</p></li>)}</ol></section>
    {letters.map((l) => { const L = letter(l, row.kind, d, row.created); return <section key={l} className="report-letter"><h2>Letter: {L.subject}</h2><p className="muted">To: {L.to}</p><pre>{L.body}</pre></section>; })}
    <section><h2>Sources</h2><ul>{used.map((k) => <li key={k}>{SOURCES[k].who}, {SOURCES[k].title} ({SOURCES[k].when}). {SOURCES[k].url}</li>)}</ul>
      <p className="muted small">Made with FirstHour. This is guidance, not legal advice.</p></section>
  </main>;
}
