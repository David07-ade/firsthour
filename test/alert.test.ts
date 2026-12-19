import { test } from "node:test";
import assert from "node:assert/strict";
import { check, parse, words } from "../lib/alert.ts";
import { SAMPLES } from "../lib/samples.ts";

for (const s of SAMPLES) test(`sample ${s.id} -> ${s.expect}`, () => {
  const r = check(s.text, s.ctx);
  assert.equal(r.verdict, s.expect, `${s.id}: got ${r.verdict}: ${r.findings.map((f) => f.level + ":" + f.id).join(", ")}`);
  for (const f of r.findings) for (const [a, b] of f.marks) assert.ok(a >= 0 && b <= s.text.length && b > a, `${s.id} mark ${f.id} ${a}-${b}`);
});

test("parses amounts, balance, account and time", () => {
  const p = parse("Acct:01******89\nAmt:NGN85,000.00 CR\nAvail Bal:NGN250,000.50\nDate:18-12-2026 15:31");
  assert.equal(p.amount, 85000); assert.equal(p.balance, 250000.5); assert.equal(p.account, "01******89"); assert.equal(p.credit, true);
  assert.equal(p.when?.toISOString(), "2026-12-18T14:31:00.000Z");
});
test("amount in words", () => { assert.equal(words("Eighty five thousand naira only")?.value, 85000); assert.equal(words("One million two hundred thousand naira")?.value, 1200000); });
test("never says real, even for a perfect alert", () => { const r = check("Acct:01******89 Amt:NGN1.00 CR Avail Bal:NGN2.00 Date:18-12-2026 15:31", { before: 1, last4: "89", now: "2026-12-18T14:40:00Z" }); assert.equal(r.verdict, "clear"); });
test("survives junk", () => { for (const t of ["", " ", "🙂".repeat(5000), "NGN".repeat(3000), "Acct:".repeat(900), "0".repeat(10000), "<script>alert(1)</script>", "Date: 31-02-2026 25:99"]) assert.doesNotThrow(() => check(t, {})); });
test("is fast", () => { const s = Date.now(); for (let i = 0; i < 2000; i++) check(SAMPLES[i % SAMPLES.length].text, SAMPLES[i % SAMPLES.length].ctx); assert.ok(Date.now() - s < 4000, "2000 checks too slow: " + (Date.now() - s)); });
import { marked } from "../lib/gemini.ts";
test("Yoruba without tone marks is rejected", () => {
  assert.equal(marked("yo", "Ẹ má binu, olówó ọjà yìí kò tíì fìdí rẹ̀ múlẹ̀ pé owó náà dé."), true);
  assert.equal(marked("yo", "Owo yi o pe rara, nitori kiko owo ko mọ si iye to ye ki o wa ninu akanti."), false);
  assert.equal(marked("ha", "Dan Allah ka jira kadan"), true);
});
