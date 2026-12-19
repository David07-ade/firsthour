"use client";
// Both sides of a payment request. The seller shares, reads the receipt check, and decides; the buyer pays and waits.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Result } from "@/lib/alert";
import { VERDICT_SAY } from "@/lib/alert";
import { api, copy, Icon, Logo, naira, useToast } from "./ui";

export type PR = { id: string; created: string; ref: string; amount: number; account: string; bank: string | null; name: string | null; note: string | null; status: "waiting" | "pending" | "confirmed" | "rejected"; paidAt: string | null; decidedAt: string | null; seller: boolean; receipt?: string | null; receiptResult?: Result | null; receiptSent?: boolean };

export function usePR(id: string) {
  const [r, setR] = useState<PR | null>(null), [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true; const load = () => api<PR>(`/api/request/${id}`).then((x) => alive && setR(x)).catch((e) => alive && setErr(e.message));
    load(); const t = setInterval(() => !document.hidden && load(), 3000); return () => { alive = false; clearInterval(t); };
  }, [id]);
  return [r, setR, err] as const;
}

const Status = ({ r }: { r: PR }) => {
  const m = { waiting: ["wait", r.seller ? "Waiting for the buyer to pay" : "Waiting for your payment"], pending: ["wait", r.seller ? "The buyer says they've paid. Check your account." : "Waiting for the seller to confirm"], confirmed: ["in", r.seller ? "You confirmed the money arrived" : `The seller confirmed receiving ${naira(r.amount)}`], rejected: ["not", r.seller ? "You marked it as not received" : "The seller says the money hasn't arrived"] }[r.status];
  return <div key={r.status} className={"answer pop " + m[0]} style={{ color: "#fff" }}>{m[0] === "wait" ? <span className="dots" aria-hidden><i /><i /><i /></span> : <Icon n={m[0] === "in" ? "tick" : "x"} s={26} />}{m[1]}</div>;
};

export function Seller({ id }: { id: string }) {
  const [r, setR, err] = usePR(id); const [toast, say] = useToast(); const [busy, setBusy] = useState(false);
  if (err) return <div className="wrap page"><h2>{err}</h2></div>;
  if (!r) return <div className="wrap page"><div className="skel" style={{ height: 400 }} /></div>;
  if (!r.seller) return <Buyer id={id} />;
  const link = `${location.origin}/pay/${r.id}`;
  const msg = `Please pay ${naira(r.amount)}${r.note ? ` for ${r.note}` : ""} to ${r.account}${r.bank ? ` (${r.bank})` : ""}${r.name ? `, ${r.name}` : ""}. Use reference ${r.ref}. When you've paid, tap here to send your receipt: ${link}`;
  const decide = async (d: string) => { setBusy(true); try { setR(await api<PR>(`/api/request/${id}`, { method: "POST", json: { decision: d } })); say(d === "confirmed" ? "Confirmed. The buyer can see it" : d === "rejected" ? "Marked as not received" : "Reset"); } catch (e) { say((e as Error).message); } setBusy(false); };
  const v = r.receiptResult?.verdict;
  return <div className="wrap page" style={{ maxWidth: 980 }}>
    {toast}
    <Link href="/request" className="small" style={{ fontWeight: 600 }}>All payment requests</Link>
    <h1 style={{ fontSize: "clamp(38px,5.4vw,64px)", marginTop: 8 }}>{naira(r.amount)}{r.note ? ` for ${r.note}` : ""}</h1>
    <p className="lead num" style={{ marginTop: 8 }}>Reference <b>{r.ref}</b></p>
    <div style={{ marginTop: 20 }} aria-live="polite"><Status r={r} /></div>
    <div className="grid2" style={{ marginTop: 20, alignItems: "start" }}>
      <section className="owner">
        <h3>Send it to the buyer</h3>
        <p style={{ color: "#c4c7ce" }}>The link shows your account, the amount and the reference. The buyer pays, then shares their receipt here.</p>
        <div className="acts"><a className="btn yellow" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><Icon n="wa" />Send on WhatsApp</a><button className="btn ghost" onClick={async () => say((await copy(link)) ? "Link copied" : "Couldn't copy")}><Icon n="copy" />Copy link</button></div>
        <p className="small" style={{ color: "#a2a6ae", wordBreak: "break-all" }}>{link}</p>
      </section>
      <section className="card" style={{ display: "grid", gap: 12 }}>
        <h3>Before you release anything</h3>
        {r.status === "waiting" ? <p className="muted">When the buyer taps I've paid, their receipt and FirstHour's check appear here.</p> : <>
          {r.receipt ? <>
            <p><b>The buyer's receipt, checked:</b> <span className={"chip " + v}>{v ? VERDICT_SAY[v].title : ""}</span></p>
            <ul className="finds">{r.receiptResult!.findings.filter((f) => f.level !== "info").slice(0, 3).map((f, i) => <li key={f.id} className={f.level}><span className="k">{i + 1}</span><span><b>{f.title}</b><p>{f.detail}</p></span></li>)}</ul>
          </> : <p className="muted">The buyer says they've paid but didn't share a receipt.</p>}
          <p className="script">Open your bank app and look for <b>{naira(r.amount)}</b> with reference <b>{r.ref}</b>. Only your account can prove it arrived.</p>
        </>}
        <div style={{ display: "grid", gap: 10 }}>
          <button className="btn green" disabled={busy} onClick={() => decide("confirmed")} aria-pressed={r.status === "confirmed"}><Icon n="tick" />It's in my account</button>
          <button className="btn red" disabled={busy} onClick={() => decide("rejected")} aria-pressed={r.status === "rejected"}><Icon n="x" />Not received</button>
          {(r.status === "confirmed" || r.status === "rejected") && <button className="link small" onClick={() => decide("waiting")}>Undo my answer</button>}
        </div>
      </section>
    </div>
  </div>;
}

export function Buyer({ id }: { id: string }) {
  const [r, setR, err] = usePR(id); const [toast, say] = useToast();
  const [mode, setMode] = useState<"none" | "text" | "image">("none"), [text, setText] = useState(""), [img, setImg] = useState<string | null>(null), [busy, setBusy] = useState(false), [e2, setE2] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  if (err) return <main className="pay-page"><div className="pay-in"><h2>{err}</h2></div></main>;
  if (!r) return <main className="pay-page"><div className="pay-in"><div className="skel" style={{ height: 420 }} /></div></main>;
  const take = async (f?: File | null) => {
    if (!f || !/^image\//.test(f.type)) return setE2("Choose a screenshot (PNG or JPG).");
    const url = URL.createObjectURL(f); const i = new Image(); i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)); const c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height); setImg(c.toDataURL("image/jpeg", .88)); URL.revokeObjectURL(url); }; i.src = url;
  };
  const paid = async () => { setBusy(true); setE2(null); try { setR(await api<PR>(`/api/request/${id}`, { method: "POST", json: mode === "text" ? { text } : mode === "image" ? { image: img } : {} })); } catch (e) { setE2((e as Error).message); } setBusy(false); };
  const row = (label: string, value: string, mono = false) => <div className="pay-row"><span className="muted small">{label}</span><b className={mono ? "num" : ""}>{value}</b><button className="link small" onClick={async () => say((await copy(value)) ? `${label} copied` : "Couldn't copy")}>Copy</button></div>;
  return <main className="pay-page">
    {toast}
    <div className="pay-in">
      <Link href="/" className="brand"><Logo />FirstHour</Link>
      <div className="card" style={{ display: "grid", gap: 6 }}>
        <p className="muted">You've been asked to pay</p>
        <h1 style={{ fontSize: "clamp(46px,12vw,72px)" }}>{naira(r.amount)}</h1>
        {r.note && <p style={{ fontSize: 18 }}>for {r.note}</p>}
        <div className="pay-rows">{row("Account number", r.account, true)}{r.bank && row("Bank", r.bank)}{r.name && row("Account name", r.name)}{row("Reference", r.ref, true)}</div>
        <p className="script small">Put <b>{r.ref}</b> in the transfer narration or description, so the seller can find your payment.</p>
      </div>
      <div aria-live="polite"><Status r={r} /></div>
      {(r.status === "waiting" || r.status === "rejected") && <div className="card" style={{ display: "grid", gap: 12 }}>
        <h3>Paid already?</h3>
        <p className="small muted">Share your receipt so the seller can match it. It's optional: the seller always checks their own account.</p>
        <div className="seg" role="group" aria-label="Receipt"><button type="button" aria-pressed={mode === "none"} onClick={() => setMode("none")}>No receipt</button><button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}>Paste it</button><button type="button" aria-pressed={mode === "image"} onClick={() => setMode("image")}>Screenshot</button></div>
        {mode === "text" && <textarea className="in" aria-label="Your receipt" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} placeholder="Paste the transfer receipt text" />}
        {mode === "image" && <div className="drop" role="button" tabIndex={0} onClick={() => file.current?.click()} onKeyDown={(e) => e.key === "Enter" && file.current?.click()}>{img ? <img src={img} alt="Your receipt" /> : <Icon n="up" s={30} />}<p style={{ fontWeight: 700, marginTop: 6 }}>{img ? "Choose another" : "Tap to choose your receipt"}</p><input ref={file} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files?.[0])} /></div>}
        {e2 && <p className="err">{e2}</p>}
        <button className="btn green" disabled={busy || (mode === "text" && !text.trim()) || (mode === "image" && !img)} onClick={paid} style={{ minHeight: 58 }}><Icon n="tick" />{busy ? "Sending…" : "I've paid"}</button>
      </div>}
      {r.status === "pending" && <p className="small" style={{ textAlign: "center" }}>This page updates by itself when the seller checks their account.</p>}
      <p className="small muted" style={{ textAlign: "center" }}>FirstHour never handles your money. You pay the seller directly from your bank.</p>
    </div>
  </main>;
}

