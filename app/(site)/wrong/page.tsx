import CaseForm from "@/components/CaseForm";
export const metadata = { title: "Wrong transfer: FirstHour" };
export default function Wrong() {
  return <div className="wrap page" style={{ maxWidth: 860 }}>
    <h1 style={{ fontSize: "clamp(40px,6vw,72px)" }}>Sent money to the wrong account?</h1>
    <p className="lead" style={{ marginTop: 12 }}>Breathe. If you act now, the money can be held before it moves. Fill this in and you'll get what to say to your bank, the letters, and every deadline.</p>
    <p className="script" style={{ margin: "20px 0 26px" }}><b>Do this first, even before the form:</b> call your bank (the number is on your card or in your app) and say "I sent money to the wrong account. Please ask the other bank to hold it."</p>
    <CaseForm kind="wrong" />
  </div>;
}
