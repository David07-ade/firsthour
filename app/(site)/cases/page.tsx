"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, forget, Icon, naira, PageHead, peek, prime, useToast, warm } from "@/components/ui";

type Check = { id: string; created: string; source: string; verdict: "fake" | "unsure" | "clear"; amount: number | null; owner_answer: string | null };
type Req = { id: string; created: string; ref: string; amount: number; note: string | null; status: "waiting" | "pending" | "confirmed" | "rejected" };
const RS = { waiting: ["Waiting for payment", "unsure"], pending: ["Buyer says paid", "fake"], confirmed: ["Confirmed", "clear"], rejected: ["Not received", "fake"] } as const;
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
  const [reqs, setReqs] = useState<Req[]>([]);
  const [l, setL] = useState<{ checks: Check[]; cases: Case[] } | null>(null), [err, setErr] = useState<string | null>(null);
  const [toast, say] = useToast();
  // Cases and payment requests arrive together, so the numbers never flash empty.
  const load = () => { forget("/api/cases"); forget("/api/request"); return Promise.all([warm<{ checks: Check[]; cases: Case[] }>("/api/cases"), warm<Req[]>("/api/request").catch(() => [] as Req[])]).then(([c, r]) => { setReqs(r); setL(c); prime("/api/cases", c); prime("/api/request", r); }).catch((e) => setErr(e.message)); };
  useEffect(() => {
    const c = peek<{ checks: Check[]; cases: Case[] }>("/api/cases"), r = peek<Req[]>("/api/request");
    if (c && r) { setL(c); setReqs(r); Promise.all([warm<{ checks: Check[]; cases: Case[] }>("/api/cases"), warm<Req[]>("/api/request")]).then(([a, b]) => { setL(a); setReqs(b); }).catch(() => {}); } else load();
  }, []);
  const resolve = async (c: Case, v: boolean) => { try { await api(`/api/case/${c.id}`, { method: "PATCH", json: { resolved: v } }); say(v ? "Marked as resolved" : "Moved back to active"); load(); } catch (e) { say((e as Error).message); } };
  const drop = async (kind: "case" | "check", id: string) => { try { await api(`/api/${kind}/${id}`, { method: "DELETE" }); say("Deleted"); setL((x) => x && (kind === "case" ? { ...x, cases: x.cases.filter((c) => c.id !== id) } : { ...x, checks: x.checks.filter((c) => c.id !== id) })); } catch (e) { say((e as Error).message); } };

  const active = l?.cases.filter((c) => !c.resolved) ?? [], done = l?.cases.filter((c) => c.resolved) ?? [];
  const caseRow = (c: Case) => <div key={c.id} className={"item" + (c.resolved ? " resolved" : "")}>
    <Link href={`/case/${c.id}`} className="item-main" onPointerEnter={() => warm(`/api/case/${c.id}`).catch(() => {})} onPointerDown={() => warm(`/api/case/${c.id}`).catch(() => {})}><span className={"item-ic " + c.kind}><Icon n={c.kind === "wrong" ? "wrong" : "scam"} /></span>
      <span><b>{c.kind === "wrong" ? "Wrong transfer" : "Scam"}: {naira(c.amount)}</b><span className="small muted" style={{ display: "block" }}>{ago(c.created)}{c.to_bank ? `, to ${c.to_bank}` : ""}. {c.resolved ? `Resolved ${ago(c.resolved)}.` : `${Object.keys(c.done).length} steps done.`}</span></span></Link>
    <div className="item-acts">{c.resolved ? <button className="btn ghost small" onClick={() => resolve(c, false)}>Reopen</button> : <button className="btn green small" onClick={() => resolve(c, true)}><Icon n="tick" s={16} />Resolved</button>}<Del label="this case" onYes={() => drop("case", c.id)} /></div>
  </div>;

  return <>
    {toast}
    <PageHead title="My cases" lead="Everything you've checked or started on this phone or computer. No account needed: it stays private to this browser." />
    <div className="wrap page" style={{ maxWidth: 980 }}>
      {err && <p className="err">{err}</p>}
      {!l && !err && <div className="skel" style={{ height: 260 }} />}
      {l && l.cases.length + l.checks.length + reqs.length === 0 && <section className="welcome">
        <h2>Nothing here yet, and that's good news</h2>
        <p className="lead">Whatever you start on FirstHour is kept here, in this browser, with no account: alert checks, payment requests and recovery plans, each with its own timeline and report.</p>
        <div className="welcome-grid">
          <Link href="/check" className="wcard"><Icon n="check" /><b>Check an alert</b><span>Before you release goods</span></Link>
          <Link href="/request" className="wcard"><Icon n="cases" /><b>Get paid safely</b><span>Send a payment link with a reference</span></Link>
          <Link href="/account" className="wcard"><Icon n="search" /><b>Check an account</b><span>Before you pay a stranger</span></Link>
          <Link href="/recover" className="wcard"><Icon n="wrong" /><b>Get money back</b><span>Wrong transfer or scam</span></Link>
        </div>
      </section>}
      {l && l.cases.length + l.checks.length + reqs.length > 0 && <>
        <div className="stats">
          <div><b className="num">{active.length}</b><span>Active plans</span></div>
          <div><b className="num">{done.length}</b><span>Resolved</span></div>
          <div><b className="num">{l.checks.length}</b><span>Alerts checked</span></div>
          <div><b className="num">{l.checks.filter((c) => c.verdict === "fake").length}</b><span>Fakes caught</span></div>
          <div><b className="num">{reqs.filter((r) => r.status === "confirmed").length}/{reqs.length}</b><span>Payments confirmed</span></div>
        </div>
        <section className="sect"><h2>Active recovery plans</h2>
          {active.length === 0 ? <div className="empty"><p>No active recovery plans.</p><div className="acts"><Link className="btn small" href="/wrong">Wrong transfer</Link><Link className="btn ghost small" href="/scam">I've been scammed</Link></div></div> : <div className="list">{active.map(caseRow)}</div>}
        </section>
        {done.length > 0 && <section className="sect"><h2>Resolved</h2><div className="list">{done.map(caseRow)}</div></section>}
        {reqs.length > 0 && <section className="sect"><h2>Payment requests</h2><div className="list">{reqs.map((r) => <div key={r.id} className="item"><Link href={`/request/${r.id}`} className="item-main"><span className="item-ic"><Icon n="cases" /></span><span><b>{naira(r.amount)}</b> <span className="small muted num">{r.ref}</span><span className="small muted" style={{ display: "block" }}>{ago(r.created)}{r.note ? `, ${r.note}` : ""}</span></span></Link><span className={"chip " + RS[r.status][1]}>{RS[r.status][0]}</span></div>)}</div></section>}
        <section className="sect"><h2>Alert checks</h2>
          {l.checks.length === 0 ? <div className="empty"><p>No alerts checked yet.</p><Link className="btn small" href="/check">Check an alert</Link></div> :
            <div className="list">{l.checks.map((c) => <div key={c.id} className="item">
              <Link href={`/check/${c.id}`} className="item-main" onPointerEnter={() => warm(`/api/check/${c.id}`).catch(() => {})} onPointerDown={() => warm(`/api/check/${c.id}`).catch(() => {})}><span className={"item-ic v-" + c.verdict}><Icon n="check" /></span><span><span className={"chip " + c.verdict}>{V[c.verdict]}</span> <b style={{ marginLeft: 6 }}>{naira(c.amount) || "No amount"}</b><span className="small muted" style={{ display: "block", marginTop: 4 }}>{ago(c.created)}. {c.owner_answer === "in" ? "Owner confirmed it arrived." : c.owner_answer === "not" ? "Owner said it never arrived." : "Owner hasn't answered."}</span></span></Link>
              <div className="item-acts"><Del label="this check" onYes={() => drop("check", c.id)} /></div>
            </div>)}</div>}
        </section>
      </>}
    </div>
  </>;
}
