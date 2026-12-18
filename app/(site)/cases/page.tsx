"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Icon, naira } from "@/components/ui";

type L = { checks: { id: string; created: string; source: string; verdict: "fake" | "unsure" | "clear"; amount: number | null; owner_answer: string | null }[]; cases: { id: string; created: string; kind: "wrong" | "scam"; amount: number | null; to_bank: string | null; done: Record<string, string> }[] };
const ago = (iso: string) => new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });
const V = { fake: "Fake signs", unsure: "Not proven", clear: "No red flags" };

export default function Cases() {
  const [l, setL] = useState<L | null>(null), [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<L>("/api/cases").then(setL).catch((e) => setErr(e.message)); }, []);
  return <div className="wrap page" style={{ maxWidth: 900 }}>
    <h1 style={{ fontSize: "clamp(40px,6vw,72px)" }}>My cases</h1>
    <p className="lead" style={{ marginTop: 10 }}>Everything you've checked or started on this phone or computer. No account needed: it's kept private to this browser.</p>
    {err && <p className="err">{err}</p>}
    {!l && !err && <div className="skel" style={{ height: 260, marginTop: 24 }} />}
    {l && <>
      <h2 style={{ marginTop: 34, fontSize: 34 }}>Recovery plans</h2>
      {l.cases.length === 0 ? <div className="card" style={{ marginTop: 12 }}><p>No recovery plans yet.</p><div className="acts" style={{ marginTop: 12 }}><Link className="btn small" href="/wrong">Wrong transfer</Link><Link className="btn ghost small" href="/scam">I've been scammed</Link></div></div> :
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>{l.cases.map((c) => <Link key={c.id} href={`/case/${c.id}`} className="card" style={{ textDecoration: "none", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <span><b style={{ fontSize: 19 }}>{c.kind === "wrong" ? "Wrong transfer" : "Scam"}: {naira(c.amount)}</b><span className="small muted" style={{ display: "block" }}>{ago(c.created)}{c.to_bank ? `, to ${c.to_bank}` : ""}. {Object.keys(c.done).length} steps done.</span></span><Icon n="arrow" /></Link>)}</div>}
      <h2 style={{ marginTop: 34, fontSize: 34 }}>Alert checks</h2>
      {l.checks.length === 0 ? <div className="card" style={{ marginTop: 12 }}><p>No alerts checked yet.</p><Link className="btn small" style={{ marginTop: 12 }} href="/check">Check an alert</Link></div> :
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>{l.checks.map((c) => <Link key={c.id} href={`/check/${c.id}`} className="card" style={{ textDecoration: "none", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <span><span className={"chip " + c.verdict}>{V[c.verdict]}</span> <b style={{ fontSize: 19, marginLeft: 6 }}>{naira(c.amount) || "No amount"}</b><span className="small muted" style={{ display: "block", marginTop: 4 }}>{ago(c.created)}. {c.owner_answer === "in" ? "Owner confirmed it arrived." : c.owner_answer === "not" ? "Owner said it never arrived." : "Owner hasn't answered."}</span></span><Icon n="arrow" /></Link>)}</div>}
    </>}
  </div>;
}
