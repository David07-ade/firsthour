import Link from "next/link";
import { Icon, PageHead } from "@/components/ui";

export const metadata = { title: "Get your money back: FirstHour" };
export default function Recover() {
  return <><PageHead title="Get your money back" lead="Pick what happened. You'll get the steps in the right order, the letters written for you, and a countdown to every deadline." />
    <div className="wrap page"><div className="doors">
      <Link href="/wrong" className="door"><span className="ic" style={{ background: "#dfe9ff" }}><Icon n="wrong" /></span><span><h3>I sent money to the wrong account</h3><p>A typo in the account number, or the wrong person picked. The money can be held if you move fast.</p></span><span className="go"><Icon n="arrow" /></span></Link>
      <Link href="/scam" className="door"><span className="ic" style={{ background: "var(--red-bg)" }}><Icon n="scam" /></span><span><h3>I think I've been scammed</h3><p>A fake seller, a stolen OTP, a fake investment or someone pretending to be your bank.</p></span><span className="go"><Icon n="arrow" /></span></Link>
      <Link href="/cases" className="door"><span className="ic" style={{ background: "var(--green-bg)" }}><Icon n="cases" /></span><span><h3>Carry on with a plan I started</h3><p>Your recovery plans and alert checks, saved in this browser.</p></span><span className="go"><Icon n="arrow" /></span></Link>
    </div></div></>;
}
