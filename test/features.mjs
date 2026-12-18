// The account warning list and the voice, on a computer and a phone. node test/features.mjs   SITE=… for the live site
import { createRequire } from "node:module"; import { mkdirSync } from "node:fs";
const { chromium } = createRequire("C:/Users/D/luckwire/package.json")("@playwright/test");
const SITE = process.env.SITE ?? "http://localhost:4330", dir = "C:/Users/D/firsthour/.data/features"; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ headless: true });
let bad = 0; const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + "s", ...a);
const ok = (n, c, x = "") => { if (!c) bad++; log(c ? "ok  " : "FAIL", n, x); };
const DEV = { pc: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const acct = () => "20" + String(Math.floor(Math.random() * 1e8)).padStart(8, "0");

for (const dev of ["pc", "phone"]) {
  const x = await b.newContext(DEV[dev]); const p = await x.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  // 1. The demo account with sample reports
  await p.goto(SITE + "/account"); await p.getByRole("button", { name: "Try 2088887766" }).click();
  await p.getByRole("heading", { name: /Reported by \d+ people/ }).waitFor({ timeout: 15000 }); ok(`${dev} demo account shows a warning`, true);
  ok(`${dev} samples are labelled`, await p.getByText(/sample reports made for the demo/).first().isVisible());
  await p.screenshot({ path: `${dir}/${dev}-account.png`, fullPage: true });
  // 2. A fresh account: nothing, then a bad number
  const a = acct(); await p.getByLabel("The account number you're about to pay").fill(a); await p.getByRole("button", { name: "Check this account" }).click();
  await p.getByRole("heading", { name: "No reports yet" }).waitFor({ timeout: 15000 }); ok(`${dev} clean account says no reports, not safe`, await p.getByText("That isn't proof it's safe").isVisible());
  await p.getByLabel("The account number you're about to pay").fill("12345"); await p.getByRole("button", { name: "Check this account" }).click();
  ok(`${dev} short number explained`, (await p.locator(".err").innerText()).includes("10 digits"));
  // 3. Report it from a scam case, then see the count
  await p.goto(`${SITE}/scam?account=${a}`); ok(`${dev} account carried into the scam form`, (await p.locator("#toAccount").inputValue()) === a);
  await p.getByText("No one has reported this account to FirstHour.").waitFor({ timeout: 10000 }); ok(`${dev} live lookup while typing`, true);
  await p.getByLabel("Amount").fill("40000"); await p.getByText("Warn others about this account").click();
  await p.getByRole("button", { name: "Make my recovery plan" }).click(); await p.waitForURL(/\/case\/\w+/, { timeout: 20000 });
  await p.getByText(`You've warned others about ${a}.`).waitFor({ timeout: 15000 }); ok(`${dev} warning recorded from the case`, true);
  // another person now sees it
  const y = await b.newContext(DEV.phone); const yp = await y.newPage(); await yp.goto(SITE + "/account"); await yp.getByLabel("The account number you're about to pay").fill(a); await yp.getByRole("button", { name: "Check this account" }).click();
  await yp.getByRole("heading", { name: "Reported once" }).waitFor({ timeout: 15000 }); ok(`${dev} another person sees "reported once"`, true);
  // withdraw it, and they no longer see it
  await p.getByRole("button", { name: "Withdraw my warning" }).click(); await p.getByText(`Warn others about ${a}?`).waitFor({ timeout: 10000 });
  await yp.getByRole("button", { name: "Check this account" }).click(); await yp.getByRole("heading", { name: "No reports yet" }).waitFor({ timeout: 15000 }); ok(`${dev} withdrawn warning disappears`, true); await y.close();
  // 4. Voice: a fake alert, explained and read in Yoruba
  await p.goto(SITE + "/check"); await p.getByRole("button", { name: "Fake: balance doesn't add up" }).click(); await p.getByRole("button", { name: "Check this alert" }).click();
  await p.getByRole("heading", { name: "Don't release anything" }).waitFor({ timeout: 20000 });
  await p.getByRole("button", { name: "Yorùbá" }).click(); const ex = p.locator("p.explain[lang=yo]");
  try { await ex.waitFor({ timeout: 30000 }); ok(`${dev} Yoruba explanation`, /[ẹọṣàáèéìíòóùú]/.test(await ex.innerText()), (await ex.innerText()).slice(0, 80)); } catch { ok(`${dev} Yoruba explanation`, false, await p.locator(".err").allInnerTexts()); }
  await p.getByRole("button", { name: "Hear it" }).click();
  try { await p.locator("audio").waitFor({ timeout: 60000 }); const dur = await p.locator("audio").evaluate((el) => new Promise((r) => (el.readyState >= 1 ? r(el.duration) : el.addEventListener("loadedmetadata", () => r(el.duration), { once: true }))));
    ok(`${dev} Yoruba audio made`, dur > 2, dur.toFixed(1) + "s of audio"); } catch { ok(`${dev} Yoruba audio made`, false, await p.locator(".err").allInnerTexts()); }
  await p.getByRole("button", { name: "Hausa" }).click(); try { await p.locator("p.explain[lang=ha]").waitFor({ timeout: 30000 }); ok(`${dev} Hausa explanation`, true); } catch { ok(`${dev} Hausa explanation`, false); }
  await p.screenshot({ path: `${dir}/${dev}-voice.png`, fullPage: true });
  // 5. Navigation
  await p.goto(SITE + "/wrong"); if (dev === "phone") { ok(`${dev} 'Money back' tab is lit on a recovery page`, (await p.locator('.tabs a[aria-current="page"]').innerText()).includes("Money back")); }
  await p.goto(SITE + "/recover"); ok(`${dev} recover page has both doors`, (await p.locator(".door").count()) === 3);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`${dev} no sideways scroll`, over === 0, over);
  ok(`${dev} no page errors`, errs.length === 0, errs.slice(0, 2).join(" | "));
  await x.close();
}
// 6. Report limits, straight at the API
{ let ck = ""; const api = async (path, init = {}) => { const r = await fetch(SITE + path, { ...init, headers: { "content-type": "application/json", ...(ck ? { cookie: ck } : {}) } }); const s = r.headers.get("set-cookie"); if (s) ck = s.split(";")[0]; return { status: r.status, j: await r.json().catch(() => null) }; };
  const codes = [], made = []; for (let i = 0; i < 5; i++) { const c = await api("/api/case", { method: "POST", body: JSON.stringify({ kind: "scam", details: { amount: 1000, toAccount: acct() } }) }); made.push(c.j.id); codes.push((await api("/api/report", { method: "POST", body: JSON.stringify({ caseId: c.j.id }) })).status); }
  ok("one person can't flood the list", codes.slice(0, 3).every((c) => c === 200) && codes.slice(3).every((c) => c === 429), codes.join(","));
  const w = await api("/api/case", { method: "POST", body: JSON.stringify({ kind: "wrong", details: { amount: 1000, toAccount: acct() } }) });
  ok("a wrong transfer can't be reported", (await api("/api/report", { method: "POST", body: JSON.stringify({ caseId: w.j.id }) })).status === 400);
  ok("someone else's case can't be reported", (await fetch(SITE + "/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ caseId: w.j.id }) })).status === 404);
  ok("lookup needs 10 digits", (await api("/api/lookup?account=12ab")).status === 400);
  for (const id of [...made, w.j.id]) await api(`/api/case/${id}`, { method: "DELETE" }); // tidy up: deleting a case removes its warning
}
await b.close(); log(bad ? bad + " FAILED" : "ALL OK"); process.exit(bad ? 1 : 0);
