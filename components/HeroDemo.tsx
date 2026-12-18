"use client";
// The landing page's one orchestrated moment: a fake alert arrives, gets scanned, and the stamp lands.
import { useEffect, useMemo, useState } from "react";
import { check } from "@/lib/alert";
import { SAMPLES } from "@/lib/samples";
import { Sms } from "./Sms";

export default function HeroDemo() {
  const s = SAMPLES.find((x) => x.id === "fake-maths")!;
  const r = useMemo(() => check(s.text, s.ctx), [s]);
  const [stage, setStage] = useState(0); // 0 typing, 1 scanning, 2 stamped
  const [n, setN] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setN(s.text.length); setStage(2); return; }
    setStage(0); setN(0);
    let i = 0; const t = setInterval(() => { i += 3; setN(Math.min(i, s.text.length)); if (i >= s.text.length) { clearInterval(t); setTimeout(() => setStage(1), 250); setTimeout(() => setStage(2), 1400); } }, 28);
    return () => clearInterval(t);
  }, [run, s.text.length]);
  return <div className="hero-stage">
    <div style={{ width: "min(100%, 380px)" }}>
      <Sms text={s.text.slice(0, n)} sender={s.ctx.sender} findings={stage === 2 ? r.findings : []} verdict={stage === 2 ? r.verdict : undefined} scanning={stage === 1} stamped={stage === 2} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, gap: 10, minHeight: 40 }}>
        <p className="small" style={{ color: "#3a2a00" }} aria-live="polite">{stage === 2 ? `Caught: ${r.findings.filter((f) => f.level === "fake").map((f) => f.title.toLowerCase()).join(", ")}.` : stage === 1 ? "Checking…" : "A buyer shows this alert…"}</p>
        <button className="btn ghost small" onClick={() => setRun((x) => x + 1)} disabled={stage < 2}>Run it again</button>
      </div>
    </div>
  </div>;
}
