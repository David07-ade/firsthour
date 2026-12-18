// Recovery plans for a wrong transfer and for a scam. Pure functions: details in, steps with deadlines and letters out.
// Every step names the source it comes from (lib/sources.ts). This is guidance, not legal advice.
import { money } from "./alert.ts";

export type CaseKind = "wrong" | "scam";
export type ScamType = "fake-seller" | "otp" | "investment" | "impersonation" | "link" | "other";
export type Details = {
  name?: string; phone?: string; email?: string;
  bank?: string; account?: string; // your bank and account
  amount?: number; at?: string; // when it was sent (ISO)
  toBank?: string; toAccount?: string; toName?: string; session?: string;
  knowsRecipient?: boolean; // wrong transfer: do you know the person who got it?
  scamType?: ScamType; story?: string; // scam: what happened
  sharedSecrets?: boolean; // scam: gave out PIN, OTP, password or BVN, or clicked a link
  bankRef?: string | null; complainedAt?: string | null; // recorded later, on the case timeline
};
export type Step = { id: string; title: string; body: string; due?: string; dueLabel?: string; script?: string; letter?: LetterId; source?: string[]; optional?: boolean };
export type LetterId = "bank" | "recipient" | "cbn" | "police";

const H = 3600e3, D = 24 * H;
const add = (iso: string, ms: number) => new Date(new Date(iso).getTime() + ms).toISOString();
const amt = (d: Details) => (d.amount ? money(d.amount) : "the money");
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }) : "[date and time]");

export const SCAM_TYPES: Record<ScamType, string> = {
  "fake-seller": "I paid for something that never came",
  otp: "I gave someone my OTP, PIN or BVN",
  investment: "An investment or 'double your money' offer",
  impersonation: "Someone pretended to be my bank, a relative or an official",
  link: "I clicked a link or installed an app, then money left",
  other: "Something else",
};

export function plan(kind: CaseKind, d: Details, opened: string): Step[] {
  const t = d.at ?? opened;
  const s: Step[] = [];
  if (kind === "wrong") {
    s.push({ id: "call", title: "Call your bank now", due: add(t, 1 * H), dueLabel: "within the first hour",
      body: "Speed is everything: the money can only be held while it's still in the other account. Call the number on the back of your card or in your bank's app, or walk into a branch. Say it was a wrong transfer and ask them to contact the receiving bank to place a hold (a lien) on the money.",
      script: `Hello, I sent ${amt(d)} to the wrong account by mistake${d.at ? ` on ${when(d.at)}` : ""}. It went to ${d.toAccount ?? "[account number]"}${d.toBank ? ` at ${d.toBank}` : ""}.${d.session ? ` The session ID is ${d.session}.` : ""} Please ask the receiving bank to place a lien on the money now, and give me a reference number for this report.`,
      source: ["recall", "eft"] });
    s.push({ id: "write", title: "Put it in writing to your bank today", due: add(t, 1 * D), dueLabel: "today",
      body: "A phone call is easy to lose. Send the letter below by email or at the branch, keep a copy, and ask for a tracking number. The two-week clock for the bank starts from your complaint.", letter: "bank", source: ["cbn", "eft"] });
    if (d.knowsRecipient) s.push({ id: "ask", title: "Ask the person to agree to the refund", due: add(t, 1 * D), dueLabel: "today", optional: true,
      body: "If you know who got the money, their written consent to their bank is the fastest way back. Be polite: they didn't do anything wrong by receiving it.", letter: "recipient", source: ["eft"] });
    s.push({ id: "track", title: "Check you got a tracking number", due: add(t, 3 * D + 1 * D), dueLabel: "3 days after your complaint",
      body: "Your bank should acknowledge your complaint and give you a tracking number within 3 days. If it doesn't, you can take the complaint to the CBN straight away.", source: ["cbn"] });
    s.push({ id: "hold", title: "Follow up while the money is on hold", due: add(t, 14 * D), dueLabel: "within 2 weeks",
      body: "Under the CBN's 2018 rules for instant transfers, the receiving bank can hold the money for up to two weeks while it asks the recipient to agree. If they refuse, the two banks' auditors mediate. Call your bank every few days and ask what stage it's at.", source: ["eft", "recall"] });
    s.push({ id: "cbn", title: "Escalate to the CBN if it isn't solved", due: add(t, 15 * D), dueLabel: "after 2 weeks",
      body: "If your bank hasn't resolved it about two weeks after your complaint, send the letter below to the CBN's Consumer Protection Department at cpd@cbn.gov.ng, with copies of your complaint and anything the bank sent you.", letter: "cbn", source: ["cbn"] });
    s.push({ id: "court", title: "Last resort: go to court", optional: true,
      body: "A bank can't move money out of someone's account without their consent or a court order. In Lagos, the Small Claims Court handles claims up to ₦5,000,000, without needing a lawyer. Take your letters and receipts.", source: ["eft"] });
  } else {
    s.push({ id: "stop", title: "Stop more money leaving, right now", due: add(t, 15 * 60e3), dueLabel: "first 15 minutes",
      body: "Call your bank's fraud line (on the back of your card or in the app) and ask them to block your card and put a hold on your account. Tell them it's fraud. If you sent money to the scammer, ask them to contact the receiving bank to hold it.",
      script: `Hello, I've been defrauded. ${d.amount ? `${amt(d)} left my account` : "Money left my account"}${d.at ? ` on ${when(d.at)}` : ""}${d.toAccount ? `, to ${d.toAccount}${d.toBank ? ` at ${d.toBank}` : ""}` : ""}. Please block my card, hold my account, and ask the receiving bank to place a lien on the money. Please give me a reference number.`,
      source: ["recall", "fraud"] });
    if (d.sharedSecrets) s.push({ id: "lock", title: "Lock your accounts", due: add(t, 1 * H), dueLabel: "within the hour",
      body: "Change your PIN, banking app password and email password. In your banking app, log out of all other devices. Never share an OTP again, even with someone who says they're from the bank: banks never ask for it." });
    s.push({ id: "evidence", title: "Save every piece of evidence", due: add(t, 2 * H), dueLabel: "before anything is deleted",
      body: "Screenshot the chats, the profile, the account number you paid, the session ID, phone numbers and any links. Don't delete the conversation and don't argue with the scammer: they may block you and wipe it." });
    s.push({ id: "write", title: "Report it in writing to your bank's fraud desk", due: add(t, 1 * D), dueLabel: "today",
      body: "Banks are required to have a fraud desk. Send the letter below, keep a copy, and ask for a tracking number.", letter: "bank", source: ["fraud", "cbn"] });
    s.push({ id: "police", title: "Report to the police or the EFCC", due: add(t, 2 * D), dueLabel: "within 2 days", optional: true,
      body: "A police report (or a petition to the EFCC at efcc.gov.ng) helps your bank act on the receiving account, and you may need it later. Take the letter below and your evidence.", letter: "police" });
    s.push({ id: "track", title: "Check you got a tracking number", due: add(t, 4 * D), dueLabel: "3 days after your complaint",
      body: "If your bank doesn't acknowledge your complaint or give a tracking number within 3 days, you can take it to the CBN.", source: ["cbn"] });
    s.push({ id: "cbn", title: "Escalate to the CBN if it isn't solved", due: add(t, 15 * D), dueLabel: "after 2 weeks",
      body: "If your bank hasn't resolved it about two weeks after your complaint, write to the CBN's Consumer Protection Department at cpd@cbn.gov.ng with copies of everything.", letter: "cbn", source: ["cbn"] });
  }
  return s;
}

export function letter(id: LetterId, kind: CaseKind, d: Details, opened: string): { subject: string; body: string; to: string } {
  const me = d.name || "[Your full name]", contact = [d.phone, d.email].filter(Boolean).join(", ") || "[your phone number and email]";
  const today = new Date(opened).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "long" });
  const facts = [`Amount: ${d.amount ? money(d.amount) : "[amount]"}`, `Date and time: ${when(d.at)}`, `From my account: ${d.account ?? "[your account number]"}${d.bank ? ` (${d.bank})` : ""}`, `To account: ${d.toAccount ?? "[account number]"}${d.toBank ? ` (${d.toBank})` : ""}${d.toName ? `, name shown: ${d.toName}` : ""}`, `Session ID: ${d.session ?? "[session ID from your receipt]"}`].join("\n");
  const what = kind === "wrong" ? "sent money to the wrong account by mistake" : "was defrauded, and money was transferred out of my account to the account below";
  if (id === "bank") return { to: `The Branch Manager / Customer Care${d.bank ? `, ${d.bank}` : ""}`, subject: kind === "wrong" ? `Complaint: wrong transfer of ${amt(d)}, request to recall the funds` : `Fraud report: ${amt(d)} transferred out of my account`,
    body: `${today}\n\nDear Sir/Madam,\n\nI am writing to report that I ${what}.\n\n${facts}\n\n${kind === "wrong" ? "I made a mistake in the account number. I kindly ask the bank to contact the receiving bank immediately to place a lien on the funds and to recover them, under the CBN's rules for instant transfers." : "I did not authorise this payment to a legitimate party: I was deceived. I ask the bank's fraud desk to act immediately, contact the receiving bank to place a lien on the funds, and investigate the receiving account."}\n\nPlease acknowledge this complaint and give me a tracking number. I have attached a copy of the transaction receipt.\n\nYours faithfully,\n${me}\n${contact}` };
  if (id === "recipient") return { to: d.toName || "[Name of the person who received the money]", subject: "Money sent to your account by mistake",
    body: `Good day${d.toName ? ` ${d.toName}` : ""},\n\nOn ${when(d.at)} I sent ${amt(d)} to your account ${d.toAccount ?? ""} by mistake. It was meant for someone else.\n\nPlease could you tell your bank${d.toBank ? ` (${d.toBank})` : ""} that you agree to return it? Your bank will need your consent to send it back. I'm sorry for the trouble, and thank you.\n\n${me}\n${d.phone ?? ""}`.trim() };
  if (id === "cbn") return { to: "The Director, Consumer Protection Department, Central Bank of Nigeria, Central Business District, Garki, Abuja. Email: cpd@cbn.gov.ng", subject: `Complaint against ${d.bank ?? "[your bank]"}: ${kind === "wrong" ? "wrong transfer" : "fraudulent transfer"} of ${amt(d)} not resolved`,
    body: `${today}\n\nDear Sir/Madam,\n\nI wish to escalate a complaint against ${d.bank ?? "[your bank]"}, which has not been resolved.\n\nOn ${when(d.at)} I ${what}.\n\n${facts}\n\nI reported this to my bank on ${d.complainedAt ? new Date(d.complainedAt).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "long" }) : "[date of your complaint]"}. The tracking number is ${d.bankRef ?? "[tracking number, or \"none was given\"]"}. ${kind === "wrong" ? "The funds have not been recovered." : "The bank has not resolved my complaint."}\n\nI kindly ask the Consumer Protection Department to intervene. Copies of my complaint, the transaction receipt and the bank's responses are attached.\n\nYours faithfully,\n${me}\n${contact}` };
  return { to: "The Divisional Police Officer, [police station] / The Economic and Financial Crimes Commission", subject: `Report of fraud: ${amt(d)}`,
    body: `${today}\n\nDear Sir/Madam,\n\nI wish to report a fraud. ${d.story ? `What happened: ${d.story}\n\n` : ""}${facts}\n\nI have reported this to my bank's fraud desk. I attach screenshots of the conversation, the account details used, and the transaction receipt. I ask that the matter be investigated and that the receiving account be traced.\n\nYours faithfully,\n${me}\n${contact}` };
}

// A calendar file so the deadlines land in the person's phone calendar.
export function ics(steps: Step[], title: string) {
  const z = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ev = steps.filter((x) => x.due).map((x, i) => ["BEGIN:VEVENT", `UID:firsthour-${i}-${z(x.due!)}`, `DTSTAMP:${z(new Date().toISOString())}`, `DTSTART:${z(x.due!)}`, `DTEND:${z(new Date(new Date(x.due!).getTime() + 30 * 60e3).toISOString())}`, `SUMMARY:${(title + ": " + x.title).replace(/[,;]/g, " ")}`, "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:FirstHour reminder", "END:VALARM", "END:VEVENT"].join("\r\n"));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FirstHour//EN", ...ev, "END:VCALENDAR"].join("\r\n");
}
