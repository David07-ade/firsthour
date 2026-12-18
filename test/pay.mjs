// Payment requests between two people, the case timeline and report, and the dashboard. node test/pay.mjs   SITE=… for the live site
import { createRequire } from "node:module"; import { mkdirSync } from "node:fs";
const { chromium } = createRequire("C:/Users/D/luckwire/package.json")("@playwright/test");
const SITE = process.env.SITE ?? "http://localhost:4330", dir = "C:/Users/D/firsthour/.data/pay"; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ headless: true });
let bad = 0; const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + "s", ...a);
const ok = (n, c, x = "") => { if (!c) bad++; log(c ? "ok  " : "FAIL", n, x); };
const DEV = { pc: { viewport: { width: 1440, height: 900 } }, laptop: { viewport: { width: 1280, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };

for (const [seller, buyer] of [["pc", "phone"], ["phone", "pc"]]) {
  const sx = await b.newContext(DEV[seller]), s = await sx.newPage(); const errs = []; s.on("pageerror", (e) => errs.push(e.message));
  // A brand-new visitor sees a helpful empty dashboard
  await s.goto(SITE + "/cases"); await s.getByRole("heading", { name: "Nothing here yet, and that's good news" }).waitFor({ timeout: 15000 }); ok(`${seller} empty dashboard explains itself`, (await s.locator(".wcard").count()) === 4);
  // The seller makes a request
  await s.goto(SITE + "/request"); await s.getByRole("button", { name: "Make the payment link" }).click(); ok(`${seller} request needs an amount`, (await s.locator(".err").innerText()).includes("amount"));
  await s.getByLabel("Amount").fill("15000"); await s.getByLabel("What it's for").fill("2 bags of rice"); await s.getByLabel("Your account number").fill("0123456789"); await s.locator("#bank").selectOption("Moniepoint"); await s.getByLabel("Account name").fill("Blessing Stores");
  await s.getByRole("button", { name: "Make the payment link" }).click(); await s.waitForURL(/\/request\/\w+/, { timeout: 20000 });
  await s.getByText("Waiting for the buyer to pay").waitFor({ timeout: 15000 }); const ref = (await s.locator(".lead b").innerText()).trim(); ok(`${seller} request made with a reference`, /^FH-[A-Z2-9]{5}$/.test(ref), ref);
  const link = (await s.locator(".owner p.small").innerText()).trim(); ok(`${seller} buyer link shown`, /\/pay\/\w+/.test(link), link);
  await s.screenshot({ path: `${dir}/${seller}-seller-1.png`, fullPage: true });
  // The buyer opens it on another device, sees where to pay, and sends a receipt
  const bx = await b.newContext(DEV[buyer]), p = await bx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(link); await p.getByRole("heading", { name: "₦15,000" }).waitFor({ timeout: 15000 });
  ok(`${buyer} buyer sees account, bank, name and reference`, (await p.locator(".pay-rows").innerText()).includes("0123456789") && (await p.locator(".pay-rows").innerText()).includes(ref));
  await p.getByRole("button", { name: "Paste it" }).click(); await p.getByLabel("Your receipt").fill(`Transfer Successful\nAmount: ₦15,000.00\nBeneficiary: BLESSING STORES\nBank: Moniepoint\nNarration: ${ref}`);
  await p.getByRole("button", { name: "I've paid" }).click(); await p.getByText("Waiting for the seller to confirm").waitFor({ timeout: 15000 }); ok(`${buyer} buyer is told to wait for the seller`, true);
  await p.screenshot({ path: `${dir}/${buyer}-buyer-pending.png`, fullPage: true });
  // The seller sees it, with the receipt checked, and confirms
  await s.getByText("The buyer says they've paid. Check your account.").waitFor({ timeout: 12000 }); ok(`${seller} seller sees the buyer's claim live`, true);
  ok(`${seller} receipt checked and flagged as not proof`, (await s.locator(".card").filter({ hasText: "The buyer's receipt, checked" }).innerText()).includes("sender's receipt"));
  await s.getByRole("button", { name: "It's in my account" }).click(); await s.getByText("You confirmed the money arrived").waitFor({ timeout: 10000 });
  const t = Date.now(); await p.getByText("The seller confirmed receiving ₦15,000").waitFor({ timeout: 12000 }); ok(`${buyer} buyer sees the confirmation`, true, ((Date.now() - t) / 1000).toFixed(1) + "s");
  await p.screenshot({ path: `${dir}/${buyer}-buyer-confirmed.png`, fullPage: true });
  // Someone else can't confirm it
  const zx = await b.newContext(); const z = await zx.newPage(); const id = link.split("/").pop();
  const r = await z.evaluate(async (id) => (await fetch(`/api/request/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ decision: "confirmed" }) })).status, id).catch(async () => { await z.goto(SITE); return z.evaluate(async (id) => (await fetch(`/api/request/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ decision: "confirmed" }) })).status, id); });
  ok("a stranger can't confirm a payment", r === 403, r); await zx.close();
  await bx.close();

  // A case: timeline, reference number, report
  await s.goto(SITE + "/wrong"); await s.getByLabel("Amount").fill("85000"); await s.locator("#toAccount").fill("2011112222"); await s.locator("#toBank").selectOption("OPay"); await s.getByLabel("Your full name").fill("Adaeze Okonkwo");
  await s.getByRole("button", { name: "Make my recovery plan" }).click(); await s.waitForURL(/\/case\/\w+/, { timeout: 20000 });
  await s.locator(".tl").waitFor(); ok(`${seller} case timeline shows six milestones`, (await s.locator(".tl li").count()) === 6);
  await s.locator(".plan .tick").first().click(); await s.waitForTimeout(800); ok(`${seller} 'Bank contacted' lights up after the first step`, (await s.locator(".tl li.done").count()) >= 2);
  await s.getByLabel("Bank's reference or tracking number").fill("GTB-CMP-48213"); await s.getByLabel("Day you sent the complaint").fill(new Date().toISOString().slice(0, 10)); await s.getByRole("button", { name: "Save", exact: true }).click();
  await s.waitForTimeout(1200); ok(`${seller} reference and complaint date recorded`, (await s.locator(".tl").innerText()).includes("GTB-CMP-48213") && (await s.locator(".tl li.done").count()) >= 4);
  const cbn = s.locator(".plan > li").filter({ hasText: "Escalate to the CBN" }); await cbn.getByRole("button", { name: "Show the letter" }).click();
  ok(`${seller} CBN letter uses the recorded reference`, (await cbn.locator(".letter").innerText()).includes("GTB-CMP-48213"));
  await s.screenshot({ path: `${dir}/${seller}-case.png`, fullPage: true });
  const [rep] = await Promise.all([sx.waitForEvent("page"), s.getByRole("link", { name: "Download the case report" }).click()]);
  await rep.getByRole("heading", { name: "Case report" }).waitFor({ timeout: 15000 });
  const txt = await rep.locator("main").innerText(); ok(`${seller} case report has facts, timeline, letters, sources`, txt.includes("₦85,000") && txt.includes("GTB-CMP-48213") && txt.includes("Letter:") && txt.includes("Central Bank of Nigeria"));
  await rep.screenshot({ path: `${dir}/${seller}-report.png`, fullPage: true }); await rep.close();
  // The dashboard now counts it all
  await s.goto(SITE + "/cases"); await s.locator(".stats").waitFor({ timeout: 15000 }); ok(`${seller} dashboard stats`, (await s.locator(".stats").innerText()).includes("1/1"));
  ok(`${seller} payment request listed`, (await s.locator(".item").filter({ hasText: ref }).count()) === 1);
  await s.screenshot({ path: `${dir}/${seller}-dashboard.png`, fullPage: true });
  const over = await s.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`${seller} no sideways scroll`, over === 0, over);
  ok(`${seller}/${buyer} no page errors`, errs.length === 0, errs.slice(0, 2).join(" | "));
  await sx.close();
}
// The top menu fits on a 1280 px laptop
{ const x = await b.newContext(DEV.laptop), p = await x.newPage(); await p.goto(SITE + "/");
  const fit = await p.evaluate(() => { const n = document.querySelector(".top nav"); return !n || getComputedStyle(n).display === "none" || n.scrollWidth <= n.clientWidth + 1; }); ok("menu fits a 1280 px screen", fit);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok("no sideways scroll at 1280 px", over === 0, over); await x.close(); }
await b.close(); log(bad ? bad + " FAILED" : "ALL OK"); process.exit(bad ? 1 : 0);
