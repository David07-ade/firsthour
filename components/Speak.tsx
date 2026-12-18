"use client";
// "In your language": the verdict and what to say to the buyer, written and read aloud in five languages.
import { useEffect, useRef, useState } from "react";
import { api, Icon } from "./ui";

const LANGS = [["en", "English"], ["pcm", "Pidgin"], ["yo", "Yorùbá"], ["ha", "Hausa"], ["ig", "Igbo"]] as const;
type L = (typeof LANGS)[number][0];
type Ex = { text: string; say: string };

export default function Speak({ id, fallbackSay, cached }: { id: string; fallbackSay: string; cached: Partial<Record<L, Ex>> }) {
  const [lang, setLang] = useState<L | null>(null);
  const [texts, setTexts] = useState<Partial<Record<L, Ex>>>(cached);
  const [audio, setAudio] = useState<Partial<Record<L, string>>>({});
  const [busy, setBusy] = useState<"text" | "voice" | null>(null), [err, setErr] = useState<string | null>(null);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => () => { Object.values(audio).forEach((u) => u && URL.revokeObjectURL(u)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (l: L) => {
    setLang(l); setErr(null);
    if (texts[l]) return;
    setBusy("text");
    try { const e = await api<Ex>(`/api/check/${id}/explain`, { method: "POST", json: { lang: l } }); setTexts((t) => ({ ...t, [l]: e })); } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  };
  const hear = async () => {
    if (!lang) return; setErr(null);
    if (audio[lang]) { player.current?.play().catch(() => {}); return; }
    setBusy("voice");
    try {
      const r = await fetch(`/api/check/${id}/speak`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "The voice didn't load. Try again.");
      const url = URL.createObjectURL(await r.blob()); setAudio((a) => ({ ...a, [lang]: url }));
      if (!texts[lang]) setTexts((t) => ({ ...t, [lang]: { text: decodeURIComponent(r.headers.get("x-text") ?? ""), say: decodeURIComponent(r.headers.get("x-say") ?? "") } }));
      setTimeout(() => player.current?.play().catch(() => {}), 50);
    } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  };
  const cur = lang ? texts[lang] : undefined;

  return <div className="card speak">
    <b>What to say to the buyer</b>
    <p className="script" style={{ marginTop: 8 }} lang={lang === "pcm" ? "pcm" : lang ?? "en"}>“{cur?.say ?? fallbackSay}”</p>
    <p className="f" style={{ marginTop: 16 }}>Explain it in your language</p>
    <div className="langs" role="group" aria-label="Language">{LANGS.map(([k, n]) => <button key={k} type="button" aria-pressed={lang === k} onClick={() => pick(k)} disabled={busy !== null}>{n}</button>)}</div>
    {busy === "text" && <p className="small muted" style={{ marginTop: 10 }}>Writing it{lang && ["yo", "ha", "ig"].includes(lang) ? " (this can take up to 20 seconds)" : ""}… <span className="dots"><i /><i /><i /></span></p>}
    {cur && <div className="fade-in" style={{ marginTop: 12, display: "grid", gap: 10 }}>
      <p lang={lang === "pcm" ? "pcm" : lang ?? "en"} className="explain">{cur.text}</p>
      <div className="acts" style={{ alignItems: "center" }}>
        <button type="button" className="btn small" onClick={hear} disabled={busy !== null}><Icon n="speaker" s={18} />{busy === "voice" ? "Making the voice…" : audio[lang!] ? "Play again" : "Hear it"}</button>
        {busy === "voice" && <span className="wave" aria-hidden><i /><i /><i /><i /><i /></span>}
      </div>
      {lang && audio[lang] && <audio ref={player} src={audio[lang]} controls preload="auto" style={{ width: "100%" }} />}
      <span className="hint">Written and voiced by AI from the findings above. It may mispronounce some words.</span>
    </div>}
    {err && <p className="err">{err}</p>}
  </div>;
}
