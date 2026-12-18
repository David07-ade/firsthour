"use client";
import Link from "next/link";
import { useState } from "react";
import { SCAM_TYPES, type ScamType } from "@/lib/recover";
import { api, Icon, PageHead } from "@/components/ui";

type Look = { account: string; people: number; real: number; sample: number; last: string | null; kinds: Record<string, number>; banks: string[]; mine: boolean };
const days = (iso: string) => { const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

export default function Account() {
  const [acct, setAcct] = useState(""), [r, setR] = useState<Look | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const go = async (e?: React.FormEvent, v = acct) => {
    e?.preventDefault(); setErr(null);
    if (!/^\d{10}$/.test(v)) return setErr("Account numbers in Nigeria have 10 digits. Check the number and try again.");
    setBusy(true); setR(null);
    try { setR(await api<Look>(`/api/lookup?account=${v}`)); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const level = !r ? null : r.people >= 2 ? "fake" : r.people === 1 ? "unsure" : "clear";
  return <>
    <PageHead title="Is this account safe to pay?" lead="Before you send money to a seller you don't know, check the account number against scams reported by other FirstHour users." />
    <div className="wrap page" style={{ maxWidth: 980 }}>
      <form onSubmit={go} className="card" style={{ display: "grid", gap: 14 }} noValidate>
        <label className="f" htmlFor="acct" style={{ fontSize: 18 }}>The account number you're about to pay</label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input id="acct" className="in acct" inputMode="numeric" autoComplete="off" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10 digits" aria-describedby="acct-n" />
          <button className="btn" disabled={busy} style={{ minWidth: 180 }}><Icon n="search" />{busy ? "Checking…" : "Check this account"}</button>
        </div>
        <span id="acct-n" className="hint num">{acct.length} of 10 digits</span>
        <p className="small">No account to hand? <button type="button" className="link" onClick={() => { setAcct("2088887766"); go(undefined, "2088887766"); }}>Try 2088887766</button>, which has sample reports made for this demo.</p>
        {err && <p className="err" role="alert">{err}</p>}
      </form>

      {r && level && <section className={"verdict fade-in " + level} style={{ marginTop: 20 }} aria-live="polite">
        <h2>{r.people >= 2 ? `Reported by ${r.people} people` : r.people === 1 ? "Reported once" : "No reports yet"}</h2>
        <p style={{ fontSize: 18 }}>{r.people >= 2 ? "Several people say they were scammed through this account. Don't pay it unless you can meet the seller and see the goods first." : r.people === 1 ? "One person says they were scammed through this account. Be careful: pay only after you've seen the goods, or use a payment method you can dispute." : "Nobody has reported this account to FirstHour. That isn't proof it's safe: new scammers use new accounts."}</p>
      </section>}

      {r && r.people > 0 && <div className="grid2 fade-in" style={{ marginTop: 16 }}>
        <div className="card"><h3>What they said happened</h3><ul className="finds" style={{ marginTop: 12 }}>{Object.entries(r.kinds).map(([k, n]) => <li key={k}><span className="k" aria-hidden>{n}</span><span><b>{SCAM_TYPES[k as ScamType] ?? "Something else"}</b><p>{n === 1 ? "1 report" : `${n} reports`}</p></span></li>)}</ul></div>
        <div className="card" style={{ display: "grid", gap: 10, alignContent: "start" }}>
          <h3>Details</h3>
          {r.last && <p><b>Last reported:</b> {days(r.last)}</p>}
          {r.banks.length > 0 && <p><b>Bank:</b> {r.banks.join(", ")}</p>}
          {r.sample > 0 && <p className="script small">{r.sample === r.people ? "These are sample reports made for the demo, not real ones." : `${r.sample} of these are sample reports made for the demo.`}</p>}
          {r.mine && <p className="small">You reported this account too.</p>}
          <p className="hint">Reports come from FirstHour users and aren't checked by a bank. Each person can report an account once, and nobody's name is ever shown.</p>
        </div>
      </div>}

      {r && <div className="acts" style={{ marginTop: 20 }}><Link className="btn ghost" href={`/scam?account=${r.account}`}><Icon n="scam" />Scammed by this account? Report it</Link></div>}

      <section className="sect" style={{ marginTop: 40 }}>
        <h2>How the list stays fair</h2>
        <ul className="lead" style={{ paddingLeft: 22, display: "grid", gap: 8, marginTop: 10 }}>
          <li>Only people who open a scam case can warn others, and only if they tick the box.</li>
          <li>One report per person per account, and a daily limit per person and per network, so one angry person can't flood it.</li>
          <li>Withdraw your report anytime from your case, and deleting the case removes it.</li>
          <li>It shows how many and how recently. Never names, never the reporter.</li>
        </ul>
      </section>
    </div>
  </>;
}
