"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BANKS } from "@/components/CaseForm";
import { api, Icon, naira, PageHead, parseNaira } from "@/components/ui";

type R = { id: string; created: string; ref: string; amount: number; note: string | null; status: string };
const STATUS: Record<string, [string, string]> = { waiting: ["Waiting for payment", "unsure"], pending: ["Buyer says paid: check your account", "fake"], confirmed: ["Confirmed", "clear"], rejected: ["Not received", "fake"] };

export default function Request() {
  const router = useRouter();
  const [f, setF] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [list, setList] = useState<R[] | null>(null);
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem("fh-seller") ?? "{}"); setF((x) => ({ ...s, ...x })); } catch {} api<R[]>("/api/request").then(setList).catch(() => setList([])); }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: k === "account" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value }));
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const amount = parseNaira(f.amount ?? ""); if (!amount) return setErr("Add the amount the buyer should pay.");
    if (!/^\d{10}$/.test(f.account ?? "")) return setErr("Add your 10-digit account number, so the buyer knows where to pay.");
    setBusy(true);
    try {
      localStorage.setItem("fh-seller", JSON.stringify({ account: f.account, bank: f.bank ?? "", name: f.name ?? "" })); // so the next request is one field
      const r = await api<{ id: string }>("/api/request", { method: "POST", json: { amount, account: f.account, bank: f.bank, name: f.name, note: f.note } });
      router.push(`/request/${r.id}`);
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return <>
    <PageHead title="Get paid safely" lead="Before a buyer transfers, send them a payment link with a unique reference. They pay and share their receipt; you confirm from your own account. No more arguing over screenshots." />
    <div className="wrap page grid2" style={{ alignItems: "start" }}>
      <form onSubmit={go} className="card" noValidate>
        <h3>New payment request</h3>
        <div className="row" style={{ marginTop: 14 }}>
          <div className="field"><label className="f" htmlFor="amount">Amount</label><input id="amount" className="in" inputMode="decimal" placeholder="₦" value={f.amount ?? ""} onChange={set("amount")} /></div>
          <div className="field"><label className="f" htmlFor="note">What it's for</label><input id="note" className="in" maxLength={160} placeholder="e.g. 2 bags of rice" value={f.note ?? ""} onChange={set("note")} /></div>
          <div className="field"><label className="f" htmlFor="account">Your account number</label><input id="account" className="in" inputMode="numeric" placeholder="10 digits" value={f.account ?? ""} onChange={set("account")} /></div>
          <div className="field"><label className="f" htmlFor="bank">Your bank</label><select id="bank" className="in" value={f.bank ?? ""} onChange={set("bank")}><option value="">Choose…</option>{BANKS.map((b) => <option key={b}>{b}</option>)}</select></div>
          <div className="field"><label className="f" htmlFor="name">Account name</label><input id="name" className="in" maxLength={80} value={f.name ?? ""} onChange={set("name")} /></div>
        </div>
        <p className="hint">Your account details are remembered in this browser for next time.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" style={{ width: "100%", marginTop: 12 }} disabled={busy}><Icon n="arrow" />{busy ? "Making the link…" : "Make the payment link"}</button>
      </form>
      <div style={{ display: "grid", gap: 16 }}>
        <div className="card" style={{ background: "var(--ink)", color: "#fff" }}>
          <h3>How it works</h3>
          <ol className="how">
            <li><b>You send the link</b> on WhatsApp. It shows your account, the amount and a reference like FH-7K2QP.</li>
            <li><b>The buyer pays</b> with the reference in the narration, then taps I've paid and shares the receipt.</li>
            <li><b>FirstHour checks the receipt</b> and reminds you it isn't proof.</li>
            <li><b>You check your own account</b> and tap Confirmed or Not received. The buyer sees it straight away.</li>
          </ol>
        </div>
        <div className="card">
          <h3>Your requests</h3>
          {!list ? <div className="skel" style={{ height: 80, marginTop: 12 }} /> : list.length === 0 ? <p className="muted" style={{ marginTop: 8 }}>None yet. Your first one takes 20 seconds.</p> :
            <div className="list" style={{ marginTop: 12 }}>{list.map((r) => <Link key={r.id} href={`/request/${r.id}`} className="item" style={{ textDecoration: "none" }}><span className="item-main"><span className="item-ic"><Icon n="check" /></span><span><b>{naira(r.amount)}</b> <span className="small muted num">{r.ref}</span><span className={"chip " + STATUS[r.status][1]} style={{ display: "table", marginTop: 4 }}>{STATUS[r.status][0]}</span></span></span></Link>)}</div>}
        </div>
      </div>
    </div>
  </>;
}
