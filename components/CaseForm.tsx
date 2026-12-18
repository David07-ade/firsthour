"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SCAM_TYPES, type CaseKind, type ScamType } from "@/lib/recover";
import { api, Icon, parseNaira } from "./ui";

export const BANKS = ["Access Bank", "Citibank", "Ecobank", "Fidelity Bank", "First Bank", "FCMB", "Globus Bank", "GTBank (Guaranty Trust)", "Jaiz Bank", "Keystone Bank", "Kuda", "Moniepoint", "OPay", "PalmPay", "Parallex Bank", "Polaris Bank", "Providus Bank", "Stanbic IBTC", "Standard Chartered", "Sterling Bank", "SunTrust Bank", "Titan Trust Bank", "Union Bank", "UBA", "Unity Bank", "VFD / V Bank", "Wema Bank (ALAT)", "Zenith Bank", "Another bank or app"];
const localNow = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60e3); return d.toISOString().slice(0, 16); };

export default function CaseForm({ kind }: { kind: CaseKind }) {
  const router = useRouter();
  const [f, setF] = useState<Record<string, string>>({ at: localNow() });
  const [scamType, setScamType] = useState<ScamType | "">(""), [secrets, setSecrets] = useState(false), [knows, setKnows] = useState(false);
  const [story, setStory] = useState(""), [busy, setBusy] = useState(false), [helping, setHelping] = useState(false), [err, setErr] = useState<string | null>(null), [helped, setHelped] = useState<string | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const input = (k: string, label: string, p: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => <div className={"field" + (p.type === "datetime-local" ? " wide" : "")}><label className="f" htmlFor={k}>{label}{hint && <span className="hint"> {hint}</span>}</label><input id={k} className="in" value={f[k] ?? ""} onChange={set(k)} {...p} /></div>;
  const bank = (k: string, label: string) => <div className="field"><label className="f" htmlFor={k}>{label}</label><select id={k} className="in" value={f[k] ?? ""} onChange={set(k)}><option value="">Choose…</option>{BANKS.map((b) => <option key={b}>{b}</option>)}</select></div>;

  const help = async () => {
    setErr(null); setHelping(true);
    try {
      const t = await api<{ scamType: ScamType; amount: number | null; toAccount: string | null; toBank: string | null; sharedSecrets: boolean; summary: string }>("/api/triage", { method: "POST", json: { story } });
      setScamType(t.scamType); setSecrets(t.sharedSecrets);
      setF((x) => ({ ...x, amount: t.amount ? String(t.amount) : x.amount ?? "", toAccount: t.toAccount ?? x.toAccount ?? "", toBank: BANKS.find((b) => t.toBank && b.toLowerCase().includes(t.toBank.toLowerCase().split(" ")[0])) ?? x.toBank ?? "" }));
      setHelped(t.summary || null);
    } catch (e) { setErr((e as Error).message); }
    setHelping(false);
  };
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const amount = parseNaira(f.amount ?? "");
    if (!amount) return setErr("Add the amount, so the letters and steps are right.");
    if (kind === "wrong" && !(f.toAccount ?? "").trim()) return setErr("Add the account number the money went to. It's on your transfer receipt.");
    setBusy(true);
    try {
      const at = f.at ? new Date(f.at).toISOString() : undefined;
      const r = await api<{ id: string }>("/api/case", { method: "POST", json: { kind, details: { ...f, amount, at, scamType: scamType || undefined, sharedSecrets: secrets, knowsRecipient: knows, story: kind === "scam" ? (helped ? `${helped}` : story) || undefined : undefined } } });
      router.push(`/case/${r.id}`);
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return <form onSubmit={go} noValidate style={{ display: "grid", gap: 18 }}>
    {kind === "scam" && <div className="card">
      <h3>What happened?</h3>
      <p className="hint" style={{ margin: "6px 0 12px" }}>Write it the way you'd tell a friend, in English or Pidgin. AI fills in the form below for you, and you check it.</p>
      <textarea className="in" aria-label="What happened" value={story} onChange={(e) => setStory(e.target.value)} maxLength={1500} placeholder="e.g. I saw a phone for sale on Instagram for 180k. I paid 90k deposit to 2088887766 Opay and the seller blocked me." />
      <div className="acts" style={{ marginTop: 10 }}><button type="button" className="btn small" onClick={help} disabled={helping || story.trim().length < 15}>{helping ? "Reading it…" : "Fill in the form for me"}</button></div>
      {helped && <p className="fade-in small" style={{ marginTop: 10 }}><b>Summary for your reports:</b> {helped}</p>}
    </div>}
    <div className="card">
      <h3>{kind === "wrong" ? "The transfer" : "The money"}</h3>
      <div className="row" style={{ marginTop: 14 }}>
        {input("amount", "Amount", { inputMode: "decimal", placeholder: "₦", required: true })}
        {input("at", kind === "wrong" ? "When you sent it" : "When it happened", { type: "datetime-local", max: localNow() })}
        {bank("bank", "Your bank")}
        {input("account", "Your account number", { inputMode: "numeric", maxLength: 10, placeholder: "10 digits" })}
      </div>
      {kind === "scam" && <div className="row">
        <div className="field"><label className="f" htmlFor="st">What kind of scam?</label><select id="st" className="in" value={scamType} onChange={(e) => setScamType(e.target.value as ScamType)}><option value="">Choose…</option>{Object.entries(SCAM_TYPES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <label className="field" style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 700 }}><input type="checkbox" checked={secrets} onChange={(e) => setSecrets(e.target.checked)} style={{ width: 22, height: 22 }} />I gave out a PIN, OTP, password or BVN, or clicked a link</label>
      </div>}
    </div>
    <div className="card">
      <h3>{kind === "wrong" ? "Where it went" : "Where the money went (if you sent it)"}</h3>
      <div className="row" style={{ marginTop: 14 }}>
        {input("toAccount", "Account number", { inputMode: "numeric", maxLength: 10, placeholder: "10 digits" })}
        {bank("toBank", "Their bank")}
        {input("toName", "Name shown on the receipt", { maxLength: 80 })}
        {input("session", "Session ID", { maxLength: 40 }, "(on your receipt)")}
      </div>
      {kind === "wrong" && <label style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 700 }}><input type="checkbox" checked={knows} onChange={(e) => setKnows(e.target.checked)} style={{ width: 22, height: 22 }} />I know the person who got it</label>}
    </div>
    <div className="card">
      <h3>For your letters</h3>
      <p className="hint" style={{ margin: "6px 0 12px" }}>Optional. Your letters are filled in with these. You can also add them later.</p>
      <div className="row">{input("name", "Your full name", { autoComplete: "name" })}{input("phone", "Phone", { inputMode: "tel", autoComplete: "tel" })}{input("email", "Email", { type: "email", autoComplete: "email" })}</div>
    </div>
    {err && <p className="err" role="alert">{err}</p>}
    <button className="btn" disabled={busy} style={{ minHeight: 58 }}><Icon n="arrow" />{busy ? "Making your plan…" : "Make my recovery plan"}</button>
  </form>;
}
