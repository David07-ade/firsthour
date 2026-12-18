import Link from "next/link";
import { FoolIt } from "@/components/Live";
import { Icon, PageHead } from "@/components/ui";

export const metadata = { title: "For judges: FirstHour" };
const TRY = [
  ["Get paid safely", "On Get paid, make a ₦15,000 request, then open the buyer's link on your phone. Tap I've paid, and watch the seller's screen change. Confirm it, and the buyer's screen changes too.", "/request"],
  ["Catch a fake alert", "On Check alert, press “Fake: balance doesn't add up”, then Check this alert. Watch the scan, the pins and the stamp.", "/check"],
  ["Be the owner", "On the result, press Copy link and open it in another tab or on your phone. Tap “No, it's not there” and watch the first tab change by itself.", "/check"],
  ["Use a real screenshot", "Switch to Add a screenshot and upload any alert or receipt screenshot. AI reads it, then the same rules judge it.", "/check"],
  ["Hear it in your language", "On any alert result, pick Pidgin, Yorùbá, Hausa or Igbo, then press Hear it. The explanation and what to say to the buyer are written and read aloud by AI.", "/check"],
  ["Check an account before paying", "On Check account, try 2088887766: it has sample reports made for the demo. Then report a scam yourself and watch the count change.", "/account"],
  ["Recover a wrong transfer", "On Wrong transfer, enter ₦85,000 and any account number. You get a case timeline, the call script, the letters, live countdowns and a downloadable case report.", "/wrong"],
  ["Tell it a scam story", "On Scammed, write what happened in your own words, even in Pidgin, and press Fill in the form for me.", "/scam"],
] as const;
const CRIT = [
  ["Impact", "Fake alerts and wrong transfers cost Nigerian traders and families money every day. FirstHour is for the shop attendant who can't see the account, and for anyone in the first panicked hour after a mistake or a scam.", "/"],
  ["Execution", "Everything works on the live site: the checker, screenshot reading, the owner's one-tap link, both recovery plans, letters and calendar deadlines. The Proof page runs the rules on every sample in your browser.", "/proof"],
  ["Design", "Built for a phone in a busy shop: big buttons, plain words, a bottom tab bar, and the alert shown the way a phone shows it, with each problem pinned.", "/check"],
  ["Pitch", "One sentence: when money goes wrong in Nigeria, the first hour decides if you get it back. The landing page and the 2-minute video tell that story.", "/"],
] as const;

export default function Judges() {
  return <><PageHead title="For judges: try it in two minutes" lead="No sign-up. Everything below works on this site right now, on a phone or a computer." />
    <div className="wrap page">
    <ol className="plan">
      {TRY.map(([t, b, h], i) => <li key={t}><span className="tick" aria-hidden style={{ cursor: "default" }}>{i + 1}</span><div className="step"><h3>{t}</h3><p>{b}</p><Link href={h} className="btn small" style={{ width: "fit-content" }}>Open it<Icon n="arrow" /></Link></div></li>)}
    </ol>

    <section className="sect">
      <h2>Try to fool it</h2>
      <p className="lead" style={{ margin: "12px 0 22px" }}>This is the same rules engine the app uses, running in your browser as you type.</p>
      <FoolIt />
    </section>

    <section className="sect">
      <h2>Where to look, for each criterion</h2>
      <div className="grid2" style={{ marginTop: 20 }}>{CRIT.map(([t, b, h]) => <Link key={t} href={h} className="card" style={{ textDecoration: "none" }}><h3>{t}</h3><p style={{ marginTop: 8 }}>{b}</p></Link>)}</div>
    </section>

    <section className="sect">
      <h2>What's real and what's a sample</h2>
      <div className="scroll-x" style={{ marginTop: 20 }}><table className="tbl stack">
        <thead><tr><th>Real</th><th>Sample or limited</th></tr></thead>
        <tbody>
          <tr><td>The rules engine: every check, verdict and highlighted phrase</td><td>The sample alerts are made up. None came from a real bank or person</td></tr>
          <tr><td>Screenshot reading and the plain-English and Pidgin explanations, by Google Gemini</td><td>FirstHour can't see any bank account. That's why the owner always confirms, and why it never says an alert is real</td></tr>
          <tr><td>The owner's one-tap link and the live answer on the attendant's screen</td><td>Letters are drafts for you to send. FirstHour doesn't send anything to a bank</td></tr>
          <tr><td>Recovery plans, letters, deadlines and calendar files, built from the CBN's published guidance</td><td>Guidance, not legal advice. Sources are on the Proof page</td></tr>
          <tr><td>The account warning list: real reports from scam cases, anonymous, rate-limited</td><td>Account 2088887766 has three sample reports, labelled as samples, so the warning can be seen without making one</td></tr>
          <tr><td>Explanations and voice in English, Pidgin, Yorùbá, Hausa and Igbo, by Google Gemini</td><td>AI voices may mispronounce some words, so the text is always shown too</td></tr>
        </tbody>
      </table></div>
    </section>

    <section className="sect">
      <h2>The rules of the hackathon</h2>
      <div className="scroll-x" style={{ marginTop: 20 }}><table className="tbl stack"><tbody>
        <tr><th>Written during the hackathon</th><td>The first line of code was written on 18 December 2026. The full history is in the public repository.</td></tr>
        <tr><th>Public code</th><td><a href="https://github.com/David07-ade/firsthour">github.com/David07-ade/firsthour</a></td></tr>
        <tr><th>Tools we used</th><td>Next.js and React, PostgreSQL on Supabase, hosting on Vercel, Google Gemini (screenshot reading, explanations, scam story helper), the Archivo typeface, and Claude Code as a coding assistant.</td></tr>
        <tr><th>Track</th><td>Fintech and payments, using AI.</td></tr>
      </tbody></table></div>
    </section>
  </div></>;
}
