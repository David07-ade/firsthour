"use client";
// The homepage hero: one sample alert at a time, checked live by the real rules, with FirstHour's explanation beside it.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { check, VERDICT_SAY } from "@/lib/alert";
import { SAMPLES } from "@/lib/samples";
import { Sms } from "./Sms";
import { Icon } from "./ui";

const PICKS = [["fake-maths", "Balance doesn't add up"], ["fake-pending", "“Will reflect shortly”"], ["receipt", "Buyer's receipt"], ["real-shape", "Looks normal"]] as const;

export default function Hero() {
  const [pick, setPick] = useState<string>(PICKS[0][0]);
  const [stage, setStage] = useState(2), [lit, setLit] = useState<number | null>(null);
  const s = SAMPLES.find((x) => x.id === pick)!;
  const r = useMemo(() => check(s.text, s.ctx), [s]);
  const top = r.findings.find((f) => f.level !== "info") ?? r.findings[0];
  // Each new sample is scanned, then stamped
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setStage(2); return; }
    setStage(1); const t = setTimeout(() => setStage(2), 1100); return () => clearTimeout(t);
  }, [pick]);

  return <section className="h2">
    <div className="h2-curtain" aria-hidden /><div className="h2-glow" aria-hidden />
    <div className="wrap h2-in">
      <p className="h2-badge"><Icon n="shield" s={16} />Built for Nigerian shops, traders and families</p>
      <h1>Your first line of defence when money goes wrong.</h1>
      <p className="h2-sub">One place to verify payments, respond to scams, recover from mistakes and protect your business.</p>
      <div className="h2-cta">
        <Link href="/check" className="pill-cta">Check an alert<span className="pill-arrow"><Icon n="arrow" s={18} /></span></Link>
        <Link href="/recover" className="h2-link">Get money back</Link>
      </div>

      <div className="h2-picks" role="group" aria-label="Try a sample alert">
        {PICKS.map(([id, t]) => <button key={id} type="button" aria-pressed={pick === id} onClick={() => setPick(id)}>{t}</button>)}
      </div>

      <div className="h2-stage">
        <aside className={"float left " + r.verdict} aria-live="polite">
          <span className="float-tag"><Icon n="search" s={14} />What FirstHour found</span>
          <b className="float-big">{stage === 2 ? VERDICT_SAY[r.verdict].title : "Checking…"}</b>
          <p>{stage === 2 && top ? top.detail : "Sender, balance maths, timing, wording…"}</p>
          <svg className="arrow-c l" viewBox="0 0 90 60" aria-hidden><path d="M4 50 C 30 4, 60 4, 84 24" /><path d="M74 14 L86 25 L71 30" /></svg>
        </aside>
        <div className="h2-phone">
          <Sms sub={pick === "receipt" ? "Screenshot sent by the buyer" : "Text message"} text={s.text} sender={s.ctx.sender ?? "Transfer receipt"} findings={stage === 2 ? r.findings : []} verdict={stage === 2 ? r.verdict : undefined} scanning={stage === 1} stamped={stage === 2} lit={lit} setLit={setLit} />
        </div>
        <aside className="float right">
          <span className="float-tag"><Icon n="phone" s={14} />Then the owner confirms</span>
          <b className="float-big">One tap</b>
          <div className="float-btns"><span className="fb in"><Icon n="tick" s={14} />It's in my account</span><span className="fb not"><Icon n="x" s={14} />Not there</span></div>
          <p>The attendant's screen changes before anything is released.</p>
          <svg className="arrow-c r" viewBox="0 0 90 60" aria-hidden><path d="M86 50 C 60 4, 30 4, 6 24" /><path d="M16 14 L4 25 L19 30" /></svg>
        </aside>
      </div>
    </div>
  </section>;
}
