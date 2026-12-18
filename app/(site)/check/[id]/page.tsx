"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { VERDICT_SAY, type Result } from "@/lib/alert";
import { Sms } from "@/components/Sms";
import { api, copy, Icon, naira, useToast } from "@/components/ui";

type Row = { id: string; created: string; source: string; input: string; ctx: { sender?: string; expected?: number }; result: Result; ai: { read?: { kind: string; sender: string; notes: string[] }; en?: Ex; pcm?: Ex }; owner_token: string; owner_answer: "in" | "not" | null; owner_at: string | null; note: string | null };
type Ex = { text: string; say: string };

const SAY = { fake: "Please wait small. My oga has to confirm the money before I can release anything.", unsure: "Please give me one minute. I have to confirm the money has entered before I release it.", clear: "Thank you. Let me just confirm it has entered, it won't take long." };
const DO = { fake: "Don't release the goods. Ask the owner to check the account, using the button below. If the buyer insists, be polite and keep waiting.", unsure: "Don't release anything yet. Send the owner the link below so they can check the account.", clear: "Nothing in the text looks wrong, but a careful fake can look perfect. Send the owner the link and wait for their answer." };

export default function Result({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<Row | null>(null), [err, setErr] = useState<string | null>(null);
  const [stage, setStage] = useState(0), [lit, setLit] = useState<number | null>(null);
  const [ex, setEx] = useState<{ lang: "en" | "pcm"; v?: Ex; busy?: boolean; err?: string } | null>(null);
  const [toast, say] = useToast();

  useEffect(() => { api<Row>(`/api/check/${id}`).then((r) => { setRow(r); const fresh = Date.now() - new Date(r.created).getTime() < 15000 && !matchMedia("(prefers-reduced-motion: reduce)").matches; if (fresh) { setStage(1); setTimeout(() => setStage(2), 1150); } else setStage(2); }).catch((e) => setErr(e.message)); }, [id]);
  // Wait for the owner's answer
  useEffect(() => {
    if (!row || row.owner_answer) return;
    let n = 0; const t = setInterval(async () => { if (++n > 600 || document.hidden) return; try { const r = await api<Row>(`/api/check/${id}`); if (r.owner_answer) { setRow(r); clearInterval(t); } } catch {} }, 3000);
    return () => clearInterval(t);
  }, [row, id]);

  if (err) return <div className="wrap page"><h2>{err}</h2><p className="lead" style={{ marginTop: 12 }}>Checks are private to the phone or computer that ran them.</p><Link className="btn" style={{ marginTop: 20 }} href="/check">Check an alert</Link></div>;
  if (!row) return <div className="wrap page"><div className="skel" style={{ height: 60, width: "60%" }} /><div className="grid2" style={{ marginTop: 24 }}><div className="skel" style={{ height: 440 }} /><div className="skel" style={{ height: 300 }} /></div></div>;

  const r = row.result, v = r.verdict, done = stage === 2;
  const link = typeof window === "undefined" ? "" : `${location.origin}/o/${row.owner_token}`;
  const amount = r.parsed.amount ?? row.ctx.expected;
  const wa = `https://wa.me/?text=${encodeURIComponent(`Please confirm: did ${amount ? naira(amount) : "the payment"} enter our account? A buyer is waiting${row.note ? ` (${row.note})` : ""}. Tap to answer: ${link}`)}`;
  const explain = async (lang: "en" | "pcm") => {
    if (row.ai[lang]) return setEx({ lang, v: row.ai[lang] });
    setEx({ lang, busy: true });
    try { const v = await api<Ex>(`/api/check/${id}/explain`, { method: "POST", json: { lang } }); setRow({ ...row, ai: { ...row.ai, [lang]: v } }); setEx({ lang, v }); } catch (e) { setEx({ lang, err: (e as Error).message }); }
  };
  const real = r.findings.filter((f) => f.level !== "info");

  return <div className="wrap page">
    {toast}
    <div className="grid2" style={{ alignItems: "start", gap: 28 }}>
      <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
        <Sms text={row.input} sender={row.ctx.sender ?? row.ai.read?.sender} findings={done ? r.findings : []} verdict={done ? v : undefined} lit={lit} setLit={setLit} scanning={stage === 1} stamped={done} />
        {row.source === "image" && <p className="small muted" style={{ textAlign: "center", maxWidth: 380 }}>Text read from your screenshot by AI. Check it matches the picture.</p>}
      </div>
      <div style={{ display: "grid", gap: 16 }} aria-live="polite">
        {!done ? <div className="verdict unsure"><h2>Checking<span className="dots" aria-hidden> <i /><i /><i /></span></h2><p>Sender, balance maths, timing, wording…</p></div> : <>
          <div className={"verdict fade-in " + v}><h2>{VERDICT_SAY[v].title}</h2><p style={{ fontSize: 18 }}>{VERDICT_SAY[v].say} {DO[v]}</p></div>
          {real.length > 0 && <ol className="finds" aria-label="What FirstHour found">{r.findings.map((f, i) => <li key={f.id} className={"fade-in " + f.level + (lit === i ? " lit" : "")} style={{ animationDelay: `${i * 90}ms` }} onMouseEnter={() => setLit(i)} onMouseLeave={() => setLit(null)}>
            <span className="k" aria-hidden>{f.level === "info" ? <Icon n="tick" s={16} /> : i + 1}</span><span><b>{f.title}</b><p>{f.detail}</p></span></li>)}</ol>}
          {real.length === 0 && <p className="card">No warning signs in the text. That's not proof: fake alert apps can copy a real format perfectly. Let the owner confirm.</p>}
          {row.ai.read?.notes && row.ai.read.notes.length > 0 && <div className="card"><b>What the AI noticed in the picture</b><ul className="small" style={{ margin: "8px 0 0", paddingLeft: 18 }}>{row.ai.read.notes.map((n, i) => <li key={i}>{n}</li>)}</ul><p className="hint" style={{ marginTop: 6 }}>These are hints, not part of the verdict.</p></div>}

          <section className="owner" aria-label="Ask the owner">
            <h3>Ask the owner to confirm</h3>
            {row.owner_answer ? <div className={"answer pop " + row.owner_answer}><Icon n={row.owner_answer === "in" ? "tick" : "x"} s={28} />{row.owner_answer === "in" ? `The owner says it's in the account. You can release the goods.` : `The owner says the money is NOT there. Don't release anything.`}</div>
              : <div className="answer wait"><span className="dots" aria-hidden><i /><i /><i /></span>Waiting for the owner. This updates by itself.</div>}
            <p style={{ color: "#c6d1cb" }}>Send this link. The owner opens it, checks the account, and taps one button. Their answer shows up here.</p>
            <div className="acts">
              <a className="btn yellow" href={wa} target="_blank" rel="noopener noreferrer"><Icon n="wa" />Send on WhatsApp</a>
              <button className="btn ghost" onClick={async () => say((await copy(link)) ? "Link copied" : "Couldn't copy. Long-press the link instead.")}><Icon n="copy" />Copy link</button>
            </div>
            <p className="small" style={{ color: "#9fb0a7", wordBreak: "break-all" }}>{link}</p>
          </section>

          <div className="card">
            <b>What to say to the buyer</b>
            <p className="script" style={{ marginTop: 8 }}>“{ex?.v?.say ?? SAY[v]}”</p>
            <div className="acts" style={{ marginTop: 12 }}>
              <button className="btn ghost small" onClick={() => explain("en")} disabled={ex?.busy}>Explain it simply</button>
              <button className="btn ghost small" onClick={() => explain("pcm")} disabled={ex?.busy}>Explain am for Pidgin</button>
            </div>
            {ex?.busy && <p className="small muted" style={{ marginTop: 10 }}>Writing it… <span className="dots"><i /><i /><i /></span></p>}
            {ex?.err && <p className="err">{ex.err}</p>}
            {ex?.v && <p className="fade-in" style={{ marginTop: 12 }} lang={ex.lang === "pcm" ? "pcm" : "en"}>{ex.v.text}<span className="hint" style={{ display: "block", marginTop: 6 }}>Written by AI from the findings above.</span></p>}
          </div>
          <div className="acts"><Link className="btn ghost" href="/check">Check another alert</Link><Link className="btn ghost" href="/cases">My cases</Link></div>
        </>}
      </div>
    </div>
  </div>;
}
