"use client";
// The case at a glance: six milestones, from the incident to resolved, filled in as the person works through the plan.
import { useState } from "react";
import type { CaseKind, Details, Step } from "@/lib/recover";
import { api, Icon } from "./ui";

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }) : "");
type Row = { id: string; created: string; kind: CaseKind; details: Details; done: Record<string, string>; resolved: string | null };

export function milestones(row: Row, steps: Step[]) {
  const d = row.details, contact = row.done.call ?? row.done.stop, complained = d.complainedAt ?? row.done.write;
  const next = steps.find((s) => !row.done[s.id] && s.due);
  return [
    { id: "incident", label: "Incident reported", when: d.at ?? row.created, done: true },
    { id: "contact", label: "Bank contacted", when: contact, done: !!contact },
    { id: "complaint", label: "Complaint submitted", when: complained, done: !!complained },
    { id: "ref", label: "Reference number recorded", when: d.bankRef ? d.bankRef : null, done: !!d.bankRef, text: true },
    { id: "follow", label: row.resolved ? "Follow-ups finished" : "Follow-up due", when: row.resolved ? null : next?.due, done: !!row.resolved, due: !row.resolved && !!next },
    { id: "resolved", label: "Case resolved", when: row.resolved, done: !!row.resolved },
  ];
}

export default function Timeline({ row, steps, onChange, say }: { row: Row; steps: Step[]; onChange: (r: Row) => void; say: (s: string) => void }) {
  const [ref, setRef] = useState(row.details.bankRef ?? ""), [day, setDay] = useState(row.details.complainedAt ? row.details.complainedAt.slice(0, 10) : ""), [busy, setBusy] = useState(false);
  const ms = milestones(row, steps), now = ms.findIndex((m) => !m.done);
  const save = async () => {
    setBusy(true);
    try { onChange(await api<Row>(`/api/case/${row.id}`, { method: "PATCH", json: { bankRef: ref, complainedAt: day ? new Date(day + "T12:00:00+01:00").toISOString() : "" } })); say("Saved to your case"); } catch (e) { say((e as Error).message); }
    setBusy(false);
  };
  return <section className="card tl-card" aria-label="Case timeline">
    <ol className="tl">{ms.map((m, i) => <li key={m.id} className={(m.done ? "done" : "") + (i === now ? " now" : "") + (m.due ? " due" : "")}>
      <span className="tl-dot" aria-hidden>{m.done ? <Icon n="tick" s={14} /> : i + 1}</span>
      <span className="tl-t"><b>{m.label}</b><span className="small muted">{m.text ? m.when ?? "Not yet" : m.when ? fmt(m.when) : m.done ? "" : "Not yet"}</span></span>
    </li>)}</ol>
    <div className="tl-form">
      <div className="field"><label className="f" htmlFor="bref">Bank's reference or tracking number</label><input id="bref" className="in" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} placeholder="From the bank's reply" /></div>
      <div className="field"><label className="f" htmlFor="cday">Day you sent the complaint</label><input id="cday" className="in" type="date" value={day} onChange={(e) => setDay(e.target.value)} max={new Date(Date.now() + 3600e3).toISOString().slice(0, 10)} /></div>
      <button className="btn small" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </div>
    <p className="hint">These go into your CBN letter automatically.</p>
  </section>;
}
