// The alert checker. Plain rules, no AI: the same text always gets the same answer, in the browser and on the server.
// It can find signs that an alert is fake. It can never prove one is real: only the account itself can do that.

export type Kind = "sms" | "app" | "receipt" | "chat" | "unknown";
export type Level = "fake" | "warn" | "info";
export type Finding = { id: string; level: Level; title: string; detail: string; marks: [number, number][] };
export type Context = {
  kind?: Kind; // where the alert came from, if the person knows
  sender?: string; // the SMS sender name or number, as the phone shows it
  expected?: number; // the amount the buyer says they sent
  last4?: string; // the last digits of the account that should have been paid
  before?: number; // the balance before the payment, if the person knows it
  now?: string; // ISO time of the check (passed in so tests are repeatable)
};
export type Parsed = { amount?: number; amountText?: string; credit?: boolean; debit?: boolean; balance?: number; account?: string; when?: Date; whenText?: string };
export type Verdict = "fake" | "unsure" | "clear";
export type Result = { verdict: Verdict; findings: Finding[]; parsed: Parsed; kind: Kind };

const naira = String.raw`(?:NGN|N|₦|=N=)`;
const num = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`;
const toNum = (s: string) => Number(s.replace(/,/g, ""));
const span = (m: RegExpExecArray | null): [number, number][] => (m ? [[m.index, m.index + m[0].length]] : []);
const all = (re: RegExp, t: string): [number, number][] => { const out: [number, number][] = []; const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"); let m; while ((m = g.exec(t))) { out.push([m.index, m.index + m[0].length]); if (!m[0]) g.lastIndex++; } return out; };
export const money = (n: number) => "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function parseWhen(t: string): { when?: Date; text?: string } {
  // 18-12-2026 14:32, 18/12/2026 2:32PM, 2026-12-18 14:32, 18-Dec-2026 14:32, 18 Dec 2026 14:32:10
  const re = /(\d{1,2})[-/ ]([A-Za-z]{3}|\d{1,2})[-/ ](\d{2,4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?)?|(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/;
  const m = re.exec(t); if (!m) return {};
  let y, mo, d, h = 0, mi = 0, s = 0;
  if (m[8]) { y = +m[8]; mo = +m[9] - 1; d = +m[10]; h = +(m[11] ?? 0); mi = +(m[12] ?? 0); s = +(m[13] ?? 0); }
  else { d = +m[1]; mo = isNaN(+m[2]) ? MONTHS.indexOf(m[2].toLowerCase()) : +m[2] - 1; y = +m[3]; if (y < 100) y += 2000; h = +(m[4] ?? 0); mi = +(m[5] ?? 0); s = +(m[6] ?? 0); const ap = m[7]?.toLowerCase(); if (ap === "pm" && h < 12) h += 12; if (ap === "am" && h === 12) h = 0; }
  if (mo < 0 || mo > 11 || d < 1 || d > 31) return {};
  // Nigerian alerts show local time (WAT, UTC+1)
  if (new Date(Date.UTC(y, mo, d)).getUTCDate() !== d || h > 23 || mi > 59) return {};
  return { when: new Date(Date.UTC(y, mo, d, h - 1, mi, s)), text: m[0] };
}

export function parse(t: string): Parsed {
  const p: Parsed = {};
  const amt = new RegExp(String.raw`(?:amt|amount|credit(?:ed)?|cr\.?|sum)\s*[:\-]?\s*${naira}?\s?${num}|${naira}\s?${num}`, "i").exec(t);
  if (amt) { p.amount = toNum(amt[1] ?? amt[2]); p.amountText = amt[0]; }
  if (/\b(CR|credit(?:ed)?|received|has been credited|inflow)\b/i.test(t)) p.credit = true;
  if (/\b(DR|debit(?:ed)?|withdrawal|outflow)\b/i.test(t)) p.debit = true;
  const bal = new RegExp(String.raw`(?:av(?:ai)?la?b?l?e?\.?\s*bal(?:ance)?|bal(?:ance)?|clr\s*bal|ledger\s*bal)\s*[:\-]?\s*${naira}?\s?${num}`, "i").exec(t);
  if (bal) p.balance = toNum(bal[1]);
  const acct = /(?:acct|a\/c|account|ac)\s*(?:no\.?|number)?\s*[:\-]?\s*([0-9Xx*]{2,}[0-9Xx*\-]*[0-9]{2,4})/i.exec(t) || /\b(\d{2,3}[*Xx]{3,}\d{2,4}|[*Xx]{3,}\d{3,4})\b/.exec(t);
  if (acct) p.account = acct[1];
  const w = parseWhen(t); if (w.when) { p.when = w.when; p.whenText = w.text; }
  return p;
}

// Amount written in words, like "Fifty thousand naira only"
const SMALL: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
export function words(t: string): { value: number; at: [number, number] } | null {
  const m = /((?:(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|and)[\s-]+)+)naira/i.exec(t);
  if (!m) return null;
  let total = 0, cur = 0;
  for (const w of m[1].toLowerCase().split(/[\s-]+/).filter(Boolean)) {
    if (w === "and") continue;
    if (w in SMALL) cur += SMALL[w]; else if (w === "hundred") cur *= 100; else if (w === "thousand") { total += cur * 1000; cur = 0; } else if (w === "million") { total += cur * 1e6; cur = 0; }
  }
  return { value: total + cur, at: [m.index, m.index + m[0].length] };
}

const PHONE = /^(?:\+?234|0)[789][01]\d{8}$/;
export function senderIsPhone(s?: string) { return !!s && PHONE.test(s.replace(/[\s\-()]/g, "")); }

export function check(text: string, ctx: Context = {}): Result {
  const t = text.slice(0, 4000), f: Finding[] = [], p = parse(t), now = ctx.now ? new Date(ctx.now) : new Date();
  const add = (id: string, level: Level, title: string, detail: string, marks: [number, number][] = []) => f.push({ id, level, title, detail, marks });

  let kind: Kind = ctx.kind ?? "unknown";
  const receiptWords = /\b(transfer successful|transaction successful|payment successful|successful transfer|beneficiary|recipient|session id|transaction (?:ref|reference|id)|receipt|sender'?s? name|narration)\b/i;
  if (kind === "unknown" && receiptWords.test(t) && p.balance === undefined) kind = "receipt";
  if (kind === "unknown" && /\b(acct|a\/c|avail|bal|cr|dr)\b/i.test(t)) kind = "sms";

  // 1. Who sent it
  if (senderIsPhone(ctx.sender)) add("sender", "fake", "It came from an ordinary phone number", `Bank alerts arrive from the bank's name, not from a number like ${ctx.sender}. Anyone can send a text that looks like an alert.`);
  const inlinePhone = /(?:from|sender)\s*[:\-]?\s*((?:\+?234|0)[789][01]\d{8})/i.exec(t);
  if (inlinePhone) add("sender-inline", "fake", "The message names a phone number as the sender", "A real alert comes from your bank's name. This one points to a personal phone number.", span(inlinePhone));

  // 2. It's the buyer's receipt, not your alert
  if (kind === "receipt") add("receipt", "warn", "This is the sender's receipt, not your alert", "A 'transfer successful' screen only shows that someone pressed send on their own phone. It can be edited in seconds and it never proves the money reached you.", all(receiptWords, t).slice(0, 3));

  // 3. Money that hasn't landed
  const pending = /\b(pending|processing|in progress|in transit|awaiting|will (?:reflect|be credited|drop|enter)|on hold|queued|being processed|delay(?:ed)?|reversal|reversed|not yet)\b/i;
  if (pending.test(t)) add("pending", "fake", "It says the money hasn't arrived", "Words like pending, processing or 'will reflect' mean the money is not in your account. A real credit alert is only sent once the money has landed.", all(pending, t));

  // 4. Asks you to do something
  const link = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|ng|net|xyz|link|ly|info|top|site|online)(?:\/\S*)?\b/i;
  if (link.test(t)) add("link", "fake", "It contains a link", "Banks don't put links in credit alerts. A link in an alert is a trap.", all(link, t));
  const ask = /\b(call|contact|reply|whatsapp|click|tap|send (?:your|the)|share (?:your|the)|otp|pin|bvn|password|token|refund (?:the|it|back)|send (?:it )?back|confirm your)\b/i;
  if (ask.test(t)) add("ask", "fake", "It asks you to do something", "A credit alert only tells you money arrived. It never asks you to call, reply, refund, or share a PIN, OTP or BVN.", all(ask, t).slice(0, 4));

  // 5. Debit, not credit
  if (p.debit && !p.credit) add("debit", "fake", "This is a debit alert", "It shows money leaving an account, not arriving in yours.", all(/\b(DR|debit(?:ed)?|withdrawal|outflow)\b/i, t));

  // 6. The balance doesn't add up
  if (p.amount !== undefined && p.balance !== undefined) {
    if (ctx.before !== undefined) {
      const want = Math.round((ctx.before + p.amount) * 100) / 100;
      if (Math.abs(want - p.balance) > 0.009) add("maths", "fake", "The balance doesn't add up", `Your balance was ${money(ctx.before)}. Add ${money(p.amount)} and it should be ${money(want)}, but the alert says ${money(p.balance)}. Fake alert apps make up the balance.`, all(/(?:av(?:ai)?la?b?l?e?\.?\s*bal(?:ance)?|bal(?:ance)?)\s*[:\-]?\s*\S+/i, t));
      else add("maths-ok", "info", "The balance adds up", `${money(ctx.before)} plus ${money(p.amount)} is ${money(p.balance)}, as the alert says. That's a good sign, but a careful faker can copy it.`);
    } else if (p.balance < p.amount && p.credit) add("maths", "fake", "The balance is less than the money received", `The alert says ${money(p.amount)} came in, but the balance after it is only ${money(p.balance)}. That can't happen with a real credit.`, all(/(?:av(?:ai)?la?b?l?e?\.?\s*bal(?:ance)?|bal(?:ance)?)\s*[:\-]?\s*\S+/i, t));
  } else if (kind === "sms" && p.amount !== undefined && p.balance === undefined && p.credit) add("no-balance", "warn", "There's no balance in it", "Most credit alerts show your new balance. When it's missing, you can't check the maths, so confirm in the account.");

  // 7. Wrong amount
  if (ctx.expected !== undefined && p.amount !== undefined && Math.abs(ctx.expected - p.amount) > 0.009) add("amount", "fake", "The amount isn't what you were told", `You expected ${money(ctx.expected)}, but the alert says ${money(p.amount)}.`, p.amountText ? all(new RegExp(p.amountText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), t) : []);
  const w = words(t);
  if (w && p.amount !== undefined && Math.abs(w.value - p.amount) > 0.009) add("words", "fake", "The amount in words doesn't match the figure", `The figure says ${money(p.amount)} but the words say ${money(w.value)}.`, [w.at]);

  // 8. Not your account
  if (ctx.last4 && p.account) {
    const digits = (/(\d+)$/.exec(p.account) ?? ["", ""])[1], mine = ctx.last4.replace(/\D/g, "");
    if (digits.length >= 2 && mine.length >= 2) { const n = Math.min(digits.length, mine.length, 4); if (digits.slice(-n) !== mine.slice(-n)) add("account", "fake", "It's for a different account", `The alert ends in ${p.account.slice(-4)}, but your account ends in ${mine.slice(-4)}.`, all(new RegExp(p.account.replace(/[*]/g, "\\*")), t)); }
  }

  // 9. The time is wrong
  if (p.when) {
    const mins = (now.getTime() - p.when.getTime()) / 60000;
    if (mins < -10) add("future", "fake", "The time is in the future", `The alert is dated ${p.whenText}, which hasn't happened yet. It was typed, not sent by a bank.`, all(new RegExp(p.whenText!.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")), t));
    else if (mins > 60 * 24) add("old", "warn", "This alert is old", `It's dated ${p.whenText}. If the buyer says they paid just now, this can't be that payment.`, all(new RegExp(p.whenText!.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")), t));
  }

  // 10. Small tells from fake alert apps
  const tells: [RegExp, string][] = [[/\bcongrat(?:ulation)?s?\b|\bdear customer,? (?:you have|your account has) received\b|\bguaranteed\b|\burgent\b|!!/i, "Excited or pushy wording"], [/(?:NGN|N|₦)\s?\d[\d,]*\.\d{3,}/i, "An amount with too many decimal places"], [/\d,\d{1,2}(?!\d)|\d{4,},\d{3}/, "Commas in the wrong places in an amount"]];
  for (const [re, what] of tells) if (re.test(t)) add("tell-" + what.slice(0, 8).toLowerCase().replace(/\W/g, ""), "warn", what, "Real bank alerts are short, plain and formatted the same way every time. This looks typed by a person or an app.", all(re, t).slice(0, 3));

  if (p.amount === undefined && kind !== "chat") add("no-amount", "warn", "No amount found", "FirstHour couldn't find an amount in this message, so it can't be checked properly.");

  const verdict: Verdict = f.some((x) => x.level === "fake") ? "fake" : f.some((x) => x.level === "warn") || p.amount === undefined ? "unsure" : "clear";
  const order = { fake: 0, warn: 1, info: 2 } as const;
  f.sort((a, b) => order[a.level] - order[b.level]);
  return { verdict, findings: f, parsed: p, kind };
}

export const VERDICT_SAY: Record<Verdict, { title: string; say: string }> = {
  fake: { title: "Don't release anything", say: "This alert shows signs of being fake." },
  unsure: { title: "Not proven. Confirm first", say: "This alert doesn't prove you've been paid." },
  clear: { title: "No red flags in the text", say: "Nothing looks wrong, but only the account can prove the money arrived." },
};
