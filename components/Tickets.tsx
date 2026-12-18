// Alerts drifting past behind the hero, the way they pile up on a shop counter. Each is stamped by the real rules.
import { check } from "@/lib/alert";
import { SAMPLES } from "@/lib/samples";

const rows = [SAMPLES.slice(0, 8), SAMPLES.slice(8, 16), SAMPLES.slice(16)].map((r) => r.map((s) => ({ id: s.id, text: s.text.replace(/\n/g, "  ").slice(0, 70), v: check(s.text, s.ctx).verdict })));
export default function Tickets() {
  return <div className="tickets" aria-hidden>
    {rows.map((r, i) => <div key={i} className={"ticket-row" + (i === 1 ? " r2" : "")} style={{ top: `${8 + i * 32}%` }}>
      {[...r, ...r].map((t, j) => <div key={j} className="ticket">{t.text}{t.v === "fake" ? <span className="tstamp fake">FAKE</span> : t.v === "clear" ? <span className="tstamp ok">CONFIRM</span> : null}</div>)}
    </div>)}
  </div>;
}
