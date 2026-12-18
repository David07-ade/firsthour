import CaseForm from "@/components/CaseForm";
export const metadata = { title: "Scammed: FirstHour" };
export default function Scam() {
  return <div className="wrap page" style={{ maxWidth: 860 }}>
    <h1 style={{ fontSize: "clamp(40px,6vw,72px)" }}>Think you've been scammed?</h1>
    <p className="lead" style={{ marginTop: 12 }}>It happens to careful people too. The next 15 minutes matter most. Tell FirstHour what happened and you'll get the steps, the evidence to save, and your reports written.</p>
    <p className="script" style={{ margin: "20px 0 26px" }}><b>If money is still leaving your account, stop here:</b> call your bank's fraud line now and ask them to block your card and hold your account. Then come back.</p>
    <CaseForm kind="scam" />
  </div>;
}
