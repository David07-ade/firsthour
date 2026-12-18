"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Icon, naira, PageHead, useToast } from "@/components/ui";

type Check = { id: string; created: string; source: string; verdict: "fake" | "unsure" | "clear"; amount: number | null; owner_answer: string | null };
type Case = { id: string; created: string; kind: "wrong" | "scam"; amount: number | null; to_bank: string | null; done: Record<string, string>; resolved: string | null };
const ago = (iso: string) => new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });
const V = { fake: "Fake signs", unsure: "Not proven", clear: "No red flags" };

// Delete needs a second tap within a few seconds, so nothing goes by accident.
function Del({ onYes, label }: { onYes: () => void; label: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t); }, [armed]);
  return <button className={"btn small " + (armed ? "red" : "ghost")} onClick={() => (armed ? onYes() : setArmed(true))} aria-label={armed ? `Tap again to delete ${label}` : `Delete ${label}`}><Icon n="x" s={16} />{armed ? "Tap again to delete" : "Delete"}</button>;
}

export default function Cases() {
  const [l, setL] = useState<{ checks: Check[]; cases: Case[] } | null>(null), [err, setErr] = useState<string | null>(null);
  const [toast, say] = useToast();
  const load = () => api<{ checks: Check[]; cases: Case[] }>("/api/cases").then(setL).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const resolve = async (c: Case, v: boolean) => { try { await api(`/api/case/${c.id}`, { method: "PATCH", json: { resolved: v } }); say(v ? "Marked as resolved" : "Moved back to active"); load(); } catch (e) { say((e as Error).message); } };
  const drop = async (kind: "case" | "check", id: string) => { try { await api(`/api/${kind}/${id}`, { method: "DELETE" }); say("Deleted"); setL((x) => x && (kind === "case" ? { ...x, cases: x.cases.filter((c) => c.id !== id) } : { ...x, checks: x.checks.filter((c) => c.id !== id) })); } catch (e) { say((e as Error).message); } };

  const active = l?.cases.filter((c) => !c.resolved) ?? [], done = l?.cases.filter((c) => c.resolved) ?? [];
  const caseRow = (c: Case) => <div key={c.id} className={"item" + (c.resolved ? " resolved" : "")}>
    <Link href={`/case/${c.id}`} className="item-main"><span className={"item-ic " + c.kind}><Icon n={c.kind === "wrong" ? "wrong" : "scam"} /></span>
      <span><b>{c.kind === "wrong" ? "Wrong transfer" : "Scam"}: {naira(c.amount)}</b><span className="small muted" style={{ display: "block" }}>{ago(c.created)}{c.to_bank ? `, to ${c.to_bank}` : ""}. {c.resolved ? `Resolved ${ago(c.resolved)}.` : `${Object.keys(c.done).length} steps done.`}</span></span></Link>
    <div className="item-acts">{c.resolved ? <button className="btn ghost small" onClick={() => resolve(c, false)}>Reopen</button> : <button className="btn green small" onClick={() => resolve(c, true)}><Icon n="tick" s={16} />Resolved</button>}<Del label="this case" onYes={() => drop("case", c.id)} /></div>
  </div>;

  return <>
    {toast}
    <PageHead title="My cases" lead="Everything you've checked or started on this phone or computer. No account needed: it stays private to this browser." />
    <div className="wrap page" style={{ maxWidth: 980 }}>
      {err && <p className="err">{err}</p>}
      {!l && !err && <div className="skel" style={{ height: 260 }} />}
      {l && <>
        <section className="sect"><h2>Active recovery plans</h2>
          {active.length === 0 ? <div className="empty"><p>No active recovery plans.</p><div className="acts"><Link className="btn small" href="/wrong">Wrong transfer</Link><Link className="btn ghost small" href="/scam">I've been scammed</Link></div></div> : <div className="list">{active.map(caseRow)}</div>}
        </section>
        {done.length > 0 && <section className="sect"><h2>Resolved</h2><div className="list">{done.map(caseRow)}</div></section>}
        <section className="sect"><h2>Alert checks</h2>
          {l.checks.length === 0 ? <div className="empty"><p>No alerts checked yet.</p><Link className="btn small" href="/check">Check an alert</Link></div> :
            <div className="list">{l.checks.map((c) => <div key={c.id} className="item">
              <Link href={`/check/${c.id}`} className="item-main"><span className={"item-ic v-" + c.verdict}><Icon n="check" /></span><span><span className={"chip " + c.verdict}>{V[c.verdict]}</span> <b style={{ marginLeft: 6 }}>{naira(c.amount) || "No amount"}</b><span className="small muted" style={{ display: "block", marginTop: 4 }}>{ago(c.created)}. {c.owner_answer === "in" ? "Owner confirmed it arrived." : c.owner_answer === "not" ? "Owner said it never arrived." : "Owner hasn't answered."}</span></span></Link>
              <div className="item-acts"><Del label="this check" onYes={() => drop("check", c.id)} /></div>
            </div>)}</div>}
        </section>
      </>}
    </div>
  </>;
}
