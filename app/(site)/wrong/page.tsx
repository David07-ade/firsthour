import CaseForm from "@/components/CaseForm";
import { PageHead } from "@/components/ui";
export const metadata = { title: "Wrong transfer: FirstHour" };
export default function Wrong() {
  return <><PageHead title="Sent money to the wrong account?" lead="Breathe. If you act now, the money can be held before it moves. Fill this in and you'll get what to say to your bank, the letters, and every deadline." />
  <div className="wrap page" style={{ maxWidth: 980 }}>
    <p className="script" style={{ margin: "0 0 26px" }}><b>Do this first, even before the form:</b> call your bank (the number is on your card or in your app) and say "I sent money to the wrong account. Please ask the other bank to hold it."</p>
    <CaseForm kind="wrong" />
  </div></>;
}
