"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useMemo, useState } from "react";
import { ics, letter, plan, SCAM_TYPES, type CaseKind, type Details, type LetterId, type Step } from "@/lib/recover";
import { SOURCES } from "@/lib/sources";
import { api, copy, Icon, naira, peek, useToast, warm } from "@/components/ui";
import Timeline from "@/components/Timeline";

type Row = { id: string; created: string; kind: CaseKind; details: Details; done: Record<string, string>; resolved: string | null };

function left(ms: number) {
  const a = Math.abs(ms), d = Math.floor(a / 864e5), h = Math.floor((a % 864e5) / 36e5), m = Math.floor((a % 36e5) / 6e4), s = Math.floor((a % 6e4) / 1e3);
  return d >= 1 ? `${d}d ${h}h` : h >= 1 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(s).padStart(2, "0")}s`;
}

export default function Case({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<Row | null>(null), [err, setErr] = useState<string | null>(null), [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState<LetterId | null>(null), [srcOpen, setSrcOpen] = useState<string | null>(null);
  const [toast, say] = useToast(); const router = useRouter(); const [arm, setArm] = useState(false);
  const [rep, setRep] = useState<{ people: number; mine: boolean } | null>(null), [repBusy, setRepBusy] = useState(false);
  useEffect(() => { const a = row?.details.toAccount; if (row?.kind === "scam" && a && /^\d{10}$/.test(a)) api<{ people: number; mine: boolean }>(`/api/lookup?account=${a}`).then(setRep).catch(() => {}); }, [row?.kind, row?.details.toAccount]);
  const report = async (on: boolean) => { setRepBusy(true); try { await api("/api/report", { method: on ? "POST" : "DELETE", json: { caseId: id } }); const a = row!.details.toAccount!; setRep(await api(`/api/lookup?account=${a}`)); say(on ? "Thank you. Others will see the warning" : "Your warning was withdrawn"); } catch (e) { say((e as Error).message); } setRepBusy(false); };
  useEffect(() => { if (!arm) return; const t = setTimeout(() => setArm(false), 3500); return () => clearTimeout(t); }, [arm]);
  useEffect(() => { const known = peek<Row>(`/api/case/${id}`); if (known) setRow(known); warm<Row>(`/api/case/${id}`).then(setRow).catch((e) => !known && setErr(e.message)); }, [id]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const steps = useMemo(() => (row ? plan(row.kind, row.details, row.created) : []), [row]);

  if (err) return <div className="wrap page"><h2>{err}</h2><p className="lead" style={{ marginTop: 12 }}>Cases are private to the phone or computer that made them.</p><Link className="btn" style={{ marginTop: 20 }} href="/cases">My cases</Link></div>;
  if (!row) return <div className="wrap page"><div className="skel" style={{ height: 70, width: "70%" }} /><div className="skel" style={{ height: 500, marginTop: 24 }} /></div>;

  const d = row.details, doneN = steps.filter((s) => row.done[s.id]).length;
  const next = steps.find((s) => !row.done[s.id] && s.due);
  const toggle = async (s: Step) => {
    const was = !!row.done[s.id];
    setRow({ ...row, done: was ? Object.fromEntries(Object.entries(row.done).filter(([k]) => k !== s.id)) : { ...row.done, [s.id]: new Date().toISOString() } });
    try { setRow(await api<Row>(`/api/case/${id}`, { method: "PATCH", json: { step: s.id, done: !was } })); } catch (e) { say((e as Error).message); setRow(row); }
  };
  const cal = () => { const b = new Blob([ics(steps.filter((s) => !row.done[s.id]), row.kind === "wrong" ? "Wrong transfer" : "Scam")], { type: "text/calendar" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "firsthour-deadlines.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const title = row.kind === "wrong" ? `Recovering ${naira(d.amount)} sent to the wrong account` : `Scam: ${naira(d.amount)}`;

  return <div className="wrap page" style={{ maxWidth: 900 }}>
    {toast}
    <Link href="/cases" className="small" style={{ fontWeight: 600 }}>My cases</Link>
    <h1 style={{ fontSize: "clamp(36px,5.4vw,64px)", marginTop: 8 }}>{title}</h1>
    <p className="lead" style={{ marginTop: 10 }}>{row.kind === "wrong" ? `To ${d.toAccount ?? "an account"}${d.toBank ? ` at ${d.toBank}` : ""}` : d.scamType ? SCAM_TYPES[d.scamType] : "Scam report"}{d.at ? `, ${new Date(d.at).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })}` : ""}.</p>

    <Timeline row={row} steps={steps} onChange={setRow} say={say} />
    <div className="card" style={{ marginTop: 22, display: "grid", gap: 12, background: next && new Date(next.due!).getTime() < now ? "var(--red-bg)" : "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "baseline" }}>
        <b>{doneN} of {steps.length} steps done</b>
        {next ? <span className="num" style={{ fontWeight: 700 }} aria-live="off">Next: {next.title.toLowerCase()}, {new Date(next.due!).getTime() > now ? `${left(new Date(next.due!).getTime() - now)} left` : `${left(now - new Date(next.due!).getTime())} overdue`}</span> : <span style={{ fontWeight: 700 }}>All dated steps are done</span>}
      </div>
      <div className="meter" aria-hidden><i style={{ width: `${(doneN / steps.length) * 100}%` }} /></div>
      <div className="acts"><button className="btn ghost small" onClick={cal}><Icon n="cal" />Add the deadlines to my calendar</button><a className="btn ghost small" href={`/case-report/${id}?print`} target="_blank" rel="noopener"><Icon n="print" />Download the case report</a></div>
    </div>

    <ol className="plan" style={{ marginTop: 28 }}>
      {steps.map((s, i) => {
        const done = !!row.done[s.id], due = s.due ? new Date(s.due).getTime() - now : null;
        const cls = done ? "ok" : due === null ? "" : due < 0 ? "late" : due < 6 * 36e5 ? "soon" : "";
        const L = s.letter ? letter(s.letter, row.kind, d, row.created) : null;
        return <li key={s.id}>
          <button className="tick" aria-pressed={done} aria-label={done ? `Mark "${s.title}" as not done` : `Mark "${s.title}" as done`} onClick={() => toggle(s)}>{done ? <Icon n="tick" s={20} /> : i + 1}</button>
          <div className={"step" + (done ? " done" : "")}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {s.dueLabel && <span className={"due num " + cls}>{done ? "Done" : due !== null && due < 0 ? `Overdue: ${s.dueLabel}` : `${s.dueLabel[0].toUpperCase() + s.dueLabel.slice(1)}${due !== null && due < 3 * 864e5 ? `, ${left(due)} left` : ""}`}</span>}
              {s.optional && <span className="due">If it applies</span>}
            </div>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
            {s.script && <div><p className="script">“{s.script}”</p><button className="link small" style={{ marginTop: 6 }} onClick={async () => say((await copy(s.script!)) ? "Copied" : "Couldn't copy")}>Copy what to say</button></div>}
            {L && <div>
              <button className="btn small" onClick={() => setOpen(open === s.letter ? null : s.letter!)} aria-expanded={open === s.letter}><Icon n="mail" />{open === s.letter ? "Hide the letter" : "Show the letter"}</button>
              {open === s.letter && <div className="fade-in" style={{ marginTop: 12, display: "grid", gap: 10 }}>
                <p className="small"><b>To:</b> {L.to}<br /><b>Subject:</b> {L.subject}</p>
                <div className="letter">{L.body}</div>
                <p className="hint">Fill in anything in [square brackets] before you send it.</p>
                <div className="acts">
                  <button className="btn ghost small" onClick={async () => say((await copy(`${L.subject}\n\n${L.body}`)) ? "Letter copied" : "Couldn't copy")}><Icon n="copy" />Copy</button>
                  <a className="btn ghost small" href={`mailto:${s.letter === "cbn" ? "cpd@cbn.gov.ng" : ""}?subject=${encodeURIComponent(L.subject)}&body=${encodeURIComponent(L.body)}`}><Icon n="mail" />Email</a>
                  <a className="btn ghost small" href={`https://wa.me/?text=${encodeURIComponent(`${L.subject}\n\n${L.body}`)}`} target="_blank" rel="noopener noreferrer"><Icon n="wa" />WhatsApp</a>
                </div>
              </div>}
            </div>}
            {s.source && <p className="src">From: {s.source.map((k, j) => <span key={k}>{j ? "; " : ""}<button className="link" onClick={() => setSrcOpen(srcOpen === s.id + k ? null : s.id + k)}>{SOURCES[k].who}</button></span>)}
              {s.source.map((k) => srcOpen === s.id + k && <span key={k} className="fade-in" style={{ display: "block", marginTop: 8, color: "var(--ink-2)" }}>{SOURCES[k].quotes.map((q, j) => <span key={j} style={{ display: "block", marginBottom: 4 }}>{q.exact ? `“${q.q}”` : q.q}</span>)}<a href={SOURCES[k].url} target="_blank" rel="noopener noreferrer">{SOURCES[k].title} ({SOURCES[k].when})</a></span>)}</p>}
          </div>
        </li>;
      })}
    </ol>
    {row.kind === "scam" && rep && <div className="card warn-card" style={{ display: "grid", gap: 10, marginBottom: 20 }}>
      <b>{rep.mine ? `You've warned others about ${d.toAccount}.` : `Warn others about ${d.toAccount}?`}</b>
      <p className="small">{rep.people > 0 ? `${rep.people} ${rep.people === 1 ? "person has" : "people have"} reported this account so far.` : "No one else has reported it yet."} {rep.mine ? "You can withdraw your warning anytime." : "It's anonymous: only the account number is listed."}</p>
      <div className="acts"><button className={"btn small " + (rep.mine ? "ghost" : "red")} disabled={repBusy} onClick={() => report(!rep.mine)}><Icon n={rep.mine ? "x" : "shield"} s={16} />{rep.mine ? "Withdraw my warning" : "Warn others"}</button><Link className="btn ghost small" href={`/account`}>Check another account</Link></div>
    </div>}
    <div className="card" style={{ display: "grid", gap: 12, marginBottom: 20 }}>
      <b>{row.resolved ? "This case is marked as resolved." : "Got your money back, or done with this?"}</b>
      <div className="acts">
        <button className="btn small green" onClick={async () => { try { setRow(await api<Row>(`/api/case/${id}`, { method: "PATCH", json: { resolved: !row.resolved } })); say(row.resolved ? "Moved back to active" : "Marked as resolved"); } catch (e) { say((e as Error).message); } }}><Icon n="tick" s={16} />{row.resolved ? "Reopen the case" : "Mark as resolved"}</button>
        <button className={"btn small " + (arm ? "red" : "ghost")} onClick={async () => { if (!arm) return setArm(true); try { await api(`/api/case/${id}`, { method: "DELETE" }); router.push("/cases"); } catch (e) { say((e as Error).message); } }}><Icon n="x" s={16} />{arm ? "Tap again to delete" : "Delete this case"}</button>
      </div>
    </div>
    <p className="small muted">This is guidance, not legal advice. Rules and timelines can change: if your bank tells you something different, ask them to put it in writing.</p>
  </div>;
}
