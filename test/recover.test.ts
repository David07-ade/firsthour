import { test } from "node:test";
import assert from "node:assert/strict";
import { plan, letter, ics } from "../lib/recover.ts";
import { SOURCES } from "../lib/sources.ts";
const at = "2026-12-18T10:00:00.000Z";
const d = { amount: 85000, at, toAccount: "2088887766", toBank: "OPay", bank: "GTBank", account: "0123456789", name: "Ada", session: "1000042612", knowsRecipient: true };

test("wrong transfer: steps in time order, deadlines right", () => {
  const s = plan("wrong", d, at);
  assert.deepEqual(s.map((x) => x.id), ["call", "write", "ask", "track", "hold", "cbn", "court"]);
  assert.equal(s[0].due, "2026-12-18T11:00:00.000Z"); // one hour
  assert.equal(s.find((x) => x.id === "cbn")!.due, "2027-01-02T10:00:00.000Z"); // fifteen days
  const dated = s.filter((x) => x.due).map((x) => +new Date(x.due!)); assert.deepEqual(dated, [...dated].sort((a, b) => a - b));
  for (const x of s) for (const k of x.source ?? []) assert.ok(SOURCES[k], "unknown source " + k);
});
test("recipient step only when you know them", () => assert.ok(!plan("wrong", { ...d, knowsRecipient: false }, at).some((x) => x.id === "ask")));
test("scam: lock step only if secrets were shared", () => { assert.ok(plan("scam", { ...d, sharedSecrets: true }, at).some((x) => x.id === "lock")); assert.ok(!plan("scam", d, at).some((x) => x.id === "lock")); });
test("letters carry the facts and blanks for the rest", () => {
  const b = letter("bank", "wrong", d, at); assert.match(b.body, /₦85,000/); assert.match(b.body, /2088887766/); assert.match(b.body, /Ada/); assert.match(b.body, /tracking number/);
  const c = letter("cbn", "wrong", d, at); assert.match(c.to, /cpd@cbn\.gov\.ng/); assert.match(c.body, /\[date of your complaint\]/);
  const e = letter("bank", "scam", {}, at); assert.match(e.body, /\[amount\]/); assert.match(e.body, /\[Your full name\]/);
});
test("calendar file is valid", () => { const c = ics(plan("wrong", d, at), "Wrong transfer"); assert.match(c, /^BEGIN:VCALENDAR/); assert.equal(c.match(/BEGIN:VEVENT/g)!.length, 6); assert.match(c, /DTSTART:20261218T110000Z/); });
