import Link from "next/link";
import HeroDemo from "@/components/HeroDemo";
import Tickets from "@/components/Tickets";
import { Icon } from "@/components/ui";

export default function Home() {
  return <>
    <section className="hero">
      <Tickets />
      <div className="wrap hero-in">
        <div>
          <h1>Money gone wrong? Use the first hour.</h1>
          <p className="lead">Check a credit alert before you hand over the goods. Sent money to the wrong account, or got scammed? Get the steps, the letters and the deadlines, in the right order, right now.</p>
          <div className="hero-acts">
            <Link href="/check" className="btn"><Icon n="check" />Check an alert</Link>
            <Link href="/wrong" className="btn ghost">Wrong transfer</Link>
            <Link href="/scam" className="btn ghost">I've been scammed</Link>
          </div>
        </div>
        <HeroDemo />
      </div>
      <div className="stripes" aria-hidden />
    </section>

    <section className="band white"><div className="wrap">
      <h2 style={{ maxWidth: "16ch" }}>Four ways FirstHour helps when money goes wrong</h2>
      <div className="doors" style={{ marginTop: 30 }}>
        <Link href="/check" className="door"><span className="ic" style={{ background: "var(--yellow)" }}><Icon n="check" /></span><span><h3>Is this alert real?</h3><p>Paste the SMS or add a screenshot. FirstHour checks the sender, the balance maths, the timing and the wording, then sends the owner a one-tap link to confirm the money really landed.</p></span><span className="go"><Icon n="arrow" /></span></Link>
        <Link href="/account" className="door"><span className="ic" style={{ background: "#e6f4ea" }}><Icon n="search" /></span><span><h3>Is this account safe to pay?</h3><p>Before you pay a seller you don't know, check their account number against scams other FirstHour users have reported. Counts and dates only, never names.</p></span><span className="go"><Icon n="arrow" /></span></Link>
        <Link href="/wrong" className="door"><span className="ic" style={{ background: "#dfe9ff" }}><Icon n="wrong" /></span><span><h3>I sent money to the wrong account</h3><p>What to tell your bank in the first hour, the complaint letter written for you, and a countdown to every deadline, up to the CBN if your bank goes quiet.</p></span><span className="go"><Icon n="arrow" /></span></Link>
        <Link href="/scam" className="door"><span className="ic" style={{ background: "var(--red-bg)" }}><Icon n="scam" /></span><span><h3>I think I've been scammed</h3><p>Tell it what happened in your own words. You get what to do in the next 15 minutes, the evidence to save, and the reports for your bank and the police.</p></span><span className="go"><Icon n="arrow" /></span></Link>
      </div>
    </div></section>

    <section className="band ink"><div className="wrap">
      <h2 style={{ maxWidth: "18ch" }}>Why the first hour matters</h2>
      <p className="lead" style={{ marginTop: 14 }}>A bank can only hold money while it's still sitting in the other account. Every hour you wait, it has more time to move.</p>
      <div className="clock">
        <div><b>0–15 min</b><p>Call your bank. Ask them to hold the money at the other end.</p></div>
        <div><b>Same day</b><p>Put it in writing and ask for a tracking number.</p></div>
        <div><b>3 days</b><p>No tracking number? You can go to the CBN.</p></div>
        <div><b>2 weeks</b><p>Still not solved? Escalate to the CBN's consumer desk.</p></div>
      </div>
      <p className="small muted" style={{ marginTop: 26 }}>From the CBN's guide to lodging complaints and the CBN's 2018 rules for instant transfers. <Link href="/proof#sources" style={{ color: "#fff" }}>See the sources</Link>.</p>
    </div></section>

    <section className="band"><div className="wrap grid2" style={{ alignItems: "center" }}>
      <div>
        <h2>It never says "real"</h2>
        <p className="lead" style={{ marginTop: 14 }}>A text can be faked. Only the account can prove money arrived. So FirstHour looks for signs of a fake, then puts the owner one tap away: the attendant sees "It's in my account" or "Not there" before releasing anything.</p>
      </div>
      <div className="card">
        <ul className="finds">
          <li><span className="k">1</span><span><b>The balance doesn't add up</b><p>₦120,000 + ₦85,000 should be ₦205,000, not ₦250,000.</p></span></li>
          <li><span className="k">2</span><span><b>It says the money hasn't arrived</b><p>"Pending" and "will reflect" mean it isn't there.</p></span></li>
          <li className="warn"><span className="k">3</span><span><b>This is the sender's receipt, not your alert</b><p>A "transfer successful" screen proves nothing about your account.</p></span></li>
        </ul>
      </div>
    </div></section>
  </>;
}
