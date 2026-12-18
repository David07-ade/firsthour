"use client";
// The owner's one-tap page. It opens from a WhatsApp link on the owner's phone.
import { use, useEffect, useState } from "react";
import { api, Icon, Logo, naira } from "@/components/ui";

type O = { amount: number | null; account: string | null; verdict: "fake" | "unsure" | "clear"; created: string; note: string | null; answer: "in" | "not" | null; answeredAt: string | null };

export default function Owner({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [o, setO] = useState<O | null>(null), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { api<O>(`/api/o/${token}`).then(setO).catch((e) => setErr(e.message)); }, [token]);
  const answer = async (a: "in" | "not") => { setBusy(true); setErr(null); try { setO(await api<O>(`/api/o/${token}`, { method: "POST", json: { answer: a } })); } catch (e) { setErr((e as Error).message); } setBusy(false); };
  const when = o ? new Date(o.created).toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit" }) : "";

  return <main style={{ minHeight: "100svh", background: "var(--yellow)", display: "grid", placeItems: "start center", padding: "28px 18px 60px" }}>
    <div style={{ width: "min(100%, 520px)", display: "grid", gap: 18 }}>
      <div className="brand"><Logo />FirstHour</div>
      {err && !o && <div className="card"><h2>{err}</h2></div>}
      {!o && !err && <div className="skel" style={{ height: 320 }} />}
      {o && <>
        <div className="card" style={{ display: "grid", gap: 12 }}>
          <p className="muted">Your shop is asking at {when}:</p>
          <h1 style={{ fontSize: "clamp(40px,11vw,64px)" }}>Did {o.amount ? naira(o.amount) : "this payment"} enter your account?</h1>
          {o.note && <p style={{ fontSize: 18 }}>“{o.note}”</p>}
          {o.account && <p className="muted">The alert they were shown is for account {o.account}.</p>}
          {o.verdict === "fake" && <p className="err" style={{ margin: 0 }}>FirstHour found signs that the alert is fake.</p>}
          <p className="script">Open your bank app, internet banking or USSD and look for this money in your balance or history. Don't go by any SMS or screenshot.</p>
        </div>
        {o.answer ? <div className={"answer pop " + o.answer} style={{ color: "#fff" }}><Icon n={o.answer === "in" ? "tick" : "x"} s={30} />{o.answer === "in" ? "Done. Your shop can release the goods." : "Done. Your shop has been told not to release anything."}</div> : null}
        <div style={{ display: "grid", gap: 12 }}>
          <button className="btn green" style={{ minHeight: 64, fontSize: 20 }} disabled={busy} onClick={() => answer("in")} aria-pressed={o.answer === "in"}><Icon n="tick" />Yes, it's in my account</button>
          <button className="btn red" style={{ minHeight: 64, fontSize: 20 }} disabled={busy} onClick={() => answer("not")} aria-pressed={o.answer === "not"}><Icon n="x" />No, it's not there</button>
        </div>
        {o.answer && <p className="small" style={{ textAlign: "center" }}>Tapped the wrong one? Tap the other button to change your answer.</p>}
        {err && <p className="err">{err}</p>}
      </>}
    </div>
  </main>;
}
