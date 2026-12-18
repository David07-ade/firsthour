import { Suite } from "@/components/Live";
import { SOURCES } from "@/lib/sources";
import PROOF from "@/lib/proof.json";

export const metadata = { title: "Proof: FirstHour" };

export default function Proof() {
  return <div className="wrap page">
    <h1 style={{ fontSize: "clamp(40px,6vw,76px)", maxWidth: "14ch" }}>Proof, not promises</h1>
    <p className="lead" style={{ marginTop: 12 }}>Every verdict comes from plain rules you can test yourself. Every step in a recovery plan comes from a published source.</p>

    <section className="band" style={{ paddingTop: 40 }}>
      <h2>Every sample, checked live</h2>
      <p className="lead" style={{ margin: "12px 0 22px" }}>These {"made-up"} alerts run through the same code the app uses, right now, in your browser.</p>
      <Suite />
    </section>

    <section>
      <h2>How we stress-tested it</h2>
      <p className="lead" style={{ margin: "12px 0 22px" }}>Run against the live site before submission, on a computer and on a phone screen.</p>
      <div className="scroll-x"><table className="tbl stack"><thead><tr><th>Test</th><th>Result</th></tr></thead>
        <tbody>{PROOF.tests.map((t: { name: string; result: string }) => <tr key={t.name}><td>{t.name}</td><td>{t.result}</td></tr>)}</tbody></table></div>
      <p className="small muted" style={{ marginTop: 10 }}>Last run: {PROOF.when}. The scripts are in the repository under <code>test/</code>.</p>
    </section>

    <section className="band" id="sources">
      <h2>Where the rules come from</h2>
      <p className="lead" style={{ margin: "12px 0 22px" }}>Quotes in marks are word for word. Lines without marks are our short summary of the page.</p>
      <div style={{ display: "grid", gap: 14 }}>{Object.values(SOURCES).map((s) => <article key={s.id} className="card">
        <h3>{s.who}</h3><p className="muted" style={{ marginTop: 4 }}>{s.title}, {s.when}</p>
        <ul style={{ margin: "12px 0", paddingLeft: 18, display: "grid", gap: 8 }}>{s.quotes.map((q, i) => <li key={i}>{q.exact ? `“${q.q}”` : q.q}</li>)}</ul>
        <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>Open the source</a>
      </article>)}</div>
    </section>

    <section>
      <h2>What FirstHour keeps</h2>
      <ul className="lead" style={{ marginTop: 14, paddingLeft: 22, display: "grid", gap: 8 }}>
        <li>No sign-up. Your checks and cases are tied to a private cookie in your browser, so only that browser can open them.</li>
        <li>Screenshots are read and thrown away: only the text read from them is kept.</li>
        <li>The owner's link shows the amount and the note, and nothing else.</li>
        <li>On Gemini's free tier, Google may use what's sent to improve its models, so use your own alerts and don't upload anyone else's details.</li>
      </ul>
    </section>
  </div>;
}
