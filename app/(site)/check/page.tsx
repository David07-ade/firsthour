"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SAMPLES } from "@/lib/samples";
import { api, Icon, PageHead, parseNaira, prime } from "@/components/ui";

// Screenshots are shrunk in the browser before upload, so a 12 MB phone photo becomes a few hundred KB.
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("bad")); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .88);
  } finally { URL.revokeObjectURL(url); }
}

const KINDS = [["", "I'm not sure"], ["sms", "A text message (SMS)"], ["app", "A bank app notification"], ["receipt", "The buyer's 'transfer successful' screen"], ["chat", "Forwarded on WhatsApp"]] as const;

export default function Check() {
  const router = useRouter();
  const [mode, setMode] = useState<"text" | "image">("text");
  const [text, setText] = useState(""), [image, setImage] = useState<string | null>(null), [drag, setDrag] = useState(false);
  const [kind, setKind] = useState(""), [sender, setSender] = useState(""), [expected, setExpected] = useState(""), [last4, setLast4] = useState(""), [before, setBefore] = useState(""), [note, setNote] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null), more = useRef<HTMLDetailsElement>(null);

  const take = async (f?: File | null) => {
    setErr(null); if (!f) return;
    if (!/^image\//.test(f.type)) return setErr("That isn't a picture. Choose a screenshot (PNG or JPG).");
    if (f.size > 25e6) return setErr("That picture is over 25 MB. Take a screenshot of just the alert instead.");
    try { setImage(await shrink(f)); } catch { setErr("That picture couldn't be opened. Try another screenshot, or paste the text."); }
  };
  const sample = (id: string) => {
    const s = SAMPLES.find((x) => x.id === id)!; setMode("text"); setImage(null); setText(s.text);
    setKind(s.ctx.kind ?? ""); setSender(s.ctx.sender ?? ""); setExpected(s.ctx.expected ? String(s.ctx.expected) : ""); setLast4(s.ctx.last4 ?? ""); setBefore(s.ctx.before ? String(s.ctx.before) : ""); setNote("Sample alert");
    if (more.current) more.current.open = true; setErr(null);
  };
  useEffect(() => { router.prefetch("/check/x"); }, [router]); // load the result page's code while the person fills the form
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (mode === "text" && !text.trim()) return setErr("Paste the alert first, or try a sample.");
    if (mode === "image" && !image) return setErr("Add a screenshot first, or switch to pasting the text.");
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/api/check", { method: "POST", json: { text: mode === "text" ? text : undefined, image: mode === "image" ? image : undefined, note: note || undefined,
        ctx: { kind: kind || undefined, sender: sender || undefined, expected: parseNaira(expected), last4: last4 || undefined, before: parseNaira(before) } } });
      prime(`/api/check/${r.id}`, r); router.push(`/check/${r.id}`);
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return <>
    <PageHead title="Is this alert real?" lead="Paste the alert or add a screenshot. In a few seconds you'll know if it shows signs of a fake, and you can send the owner a link to confirm the money landed." />
    <div className="wrap page">
    <form onSubmit={go} className="grid2" style={{ alignItems: "start" }} noValidate>
      <div className="card">
        <div className="seg" role="group" aria-label="How to add the alert" style={{ marginBottom: 16 }}>
          <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}>Paste the text</button>
          <button type="button" aria-pressed={mode === "image"} onClick={() => setMode("image")}>Add a screenshot</button>
        </div>
        {mode === "text" ? <div className="field">
          <label className="f" htmlFor="alert">The alert</label>
          <textarea id="alert" className="in" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} placeholder={"Acct:01******89\nAmt:NGN85,000.00 CR\nDesc:TRF FRM …\nAvail Bal:NGN…"} />
        </div> : <div className="field">
          <span className="f">The screenshot</span>
          <div className={"drop" + (drag ? " on" : "")} role="button" tabIndex={0} onClick={() => file.current?.click()} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && file.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}>
            {image ? <img src={image} alt="Your screenshot" /> : <Icon n="up" s={34} />}
            <p style={{ fontWeight: 700, marginTop: 8 }}>{image ? "Choose a different screenshot" : "Tap to choose a screenshot"}</p>
            <p className="hint">The text is read by AI, then checked by FirstHour's rules. Only use your own alerts.</p>
          </div>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files?.[0])} />
        </div>}
        <details className="more-ctx" ref={more}>
          <summary>Make the check sharper</summary>
          <p className="hint" style={{ margin: "8px 0 14px" }}>All optional. Each answer lets FirstHour run another test.</p>
          <div className="row">
            <div className="field"><label className="f" htmlFor="kind">Where did it come from?</label><select id="kind" className="in" value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
            <div className="field"><label className="f" htmlFor="sender">Sender shown on the phone</label><input id="sender" className="in" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="e.g. GTBank or 0803…" maxLength={40} /></div>
            <div className="field"><label className="f" htmlFor="exp">Amount the buyer says they sent</label><input id="exp" className="in" inputMode="decimal" value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="₦" /></div>
            <div className="field"><label className="f" htmlFor="l4">Last 4 digits of the account to pay</label><input id="l4" className="in" inputMode="numeric" value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="e.g. 4589" /></div>
            <div className="field"><label className="f" htmlFor="before">Balance before the payment <span className="hint">(if you know it)</span></label><input id="before" className="in" inputMode="decimal" value={before} onChange={(e) => setBefore(e.target.value)} placeholder="₦" /></div>
            <div className="field"><label className="f" htmlFor="note">Note for the owner</label><input id="note" className="in" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 2 bags of rice for Mr Ade" maxLength={200} /></div>
          </div>
        </details>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" style={{ width: "100%", marginTop: 14 }} disabled={busy}>{busy ? (mode === "image" ? "Reading the screenshot…" : "Checking…") : "Check this alert"}</button>
      </div>
      <div>
        <div className="card" style={{ background: "var(--ink)", color: "#fff" }}>
          <h3>No alert to hand? Try one</h3>
          <p className="small" style={{ color: "#c4c7ce", margin: "8px 0 16px" }}>Made-up alerts that show what FirstHour catches.</p>
          <div style={{ display: "grid", gap: 8 }}>
            {SAMPLES.filter((s) => s.demo).map((s) => <button key={s.id} type="button" className="btn ghost small" style={{ color: "#fff", borderColor: "#5d616a", justifyContent: "flex-start", whiteSpace: "normal", textAlign: "left", minHeight: 44, padding: "8px 16px" }} onClick={() => sample(s.id)}>{s.title}</button>)}
          </div>
        </div>
        <a href="/request" className="card" style={{ marginTop: 16, display: "block", textDecoration: "none", border: "2px solid var(--ink)" }}>
          <h3>Selling to someone right now?</h3>
          <p style={{ marginTop: 6 }}>Send them a payment link first. You'll get a reference to look for, their receipt checked, and one tap to confirm. <b style={{ textDecoration: "underline" }}>Get paid safely</b></p>
        </a>
        <div className="card" style={{ marginTop: 16 }}>
          <h3>What it checks</h3>
          <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18, display: "grid", gap: 6 }}>
            <li>Does the balance add up?</li><li>Is it from a phone number instead of the bank?</li><li>Does it say pending, processing or "will reflect"?</li><li>Is it the buyer's receipt instead of your alert?</li><li>Wrong amount, wrong account, wrong date, links, or requests for your OTP</li>
          </ul>
        </div>
      </div>
    </form>
  </div></>;
}
