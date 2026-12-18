import CaseForm from "@/components/CaseForm";
import { PageHead } from "@/components/ui";
export const metadata = { title: "Scammed: FirstHour" };
export default function Scam() {
  return <><PageHead title="Think you've been scammed?" lead="It happens to careful people too. The next 15 minutes matter most. Tell FirstHour what happened and you'll get the steps, the evidence to save, and your reports written." />
  <div className="wrap page" style={{ maxWidth: 980 }}>
    <p className="script" style={{ margin: "0 0 26px" }}><b>If money is still leaving your account, stop here:</b> call your bank's fraud line now and ask them to block your card and hold your account. Then come back.</p>
    <CaseForm kind="scam" />
  </div></>;
}
