// Every flow, as a person would do it, on a computer and on a phone. node test/flow.mjs   SITE=… for the live site
import { createRequire } from "node:module"; import { mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire("C:/Users/D/luckwire/package.json")("@playwright/test");
const SITE = process.env.SITE ?? "http://localhost:4330", dir = "C:/Users/D/firsthour/.data/flow"; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ headless: true });
let bad = 0; const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + "s", ...a);
const ok = (name, cond, extra = "") => { if (!cond) bad++; log(cond ? "ok  " : "FAIL", name, extra); };
const DEV = { pc: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };

async function run(dev) {
  const x = await b.newContext({ ...DEV[dev], permissions: ["clipboard-read", "clipboard-write"] }); const p = await x.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errs.push(m.text()));
  const shot = (n) => p.screenshot({ path: `${dir}/${dev}-${n}.png`, fullPage: true });

  // 1. A fake alert, from a sample
  await p.goto(SITE + "/check"); await p.getByRole("button", { name: "Fake: balance doesn't add up" }).click();
  await p.getByRole("button", { name: "Check this alert" }).click(); await p.waitForURL(/\/check\/\w+/, { timeout: 20000 });
  await p.getByRole("heading", { name: "Don't release anything" }).waitFor({ timeout: 15000 }); await p.waitForTimeout(900);
  ok(`${dev} fake caught`, (await p.locator(".finds li").count()) >= 1);
  ok(`${dev} pins on the bubble`, (await p.locator(".bubble .pin").count()) >= 1);
  await shot("result");
  const link = (await p.locator(".owner p.small").innerText()).trim(); ok(`${dev} owner link shown`, /\/o\/\w+/.test(link), link);
  // the owner answers from another phone
  const o = await b.newContext(DEV.phone); const op = await o.newPage(); await op.goto(link);
  await op.getByRole("heading", { name: /Did ₦85,000 enter your account/ }).waitFor({ timeout: 15000 }); await op.screenshot({ path: `${dir}/${dev}-owner.png`, fullPage: true });
  await op.getByRole("button", { name: "No, it's not there" }).click(); await op.getByText("Your shop has been told not to release anything").waitFor();
  const s = Date.now(); await p.getByText("The owner says the money is NOT there").waitFor({ timeout: 12000 }); ok(`${dev} owner's answer reached the attendant`, true, ((Date.now() - s) / 1000).toFixed(1) + "s");
  await op.getByRole("button", { name: "Yes, it's in my account" }).click(); await op.getByText("Your shop can release the goods").waitFor(); ok(`${dev} owner can change the answer`, true); await o.close();
  // explain in Pidgin
  await p.getByRole("button", { name: "Pidgin", exact: true }).click(); const ex = p.locator("p.explain[lang=pcm]");
  try { await ex.waitFor({ timeout: 30000 }); ok(`${dev} Pidgin explanation`, (await ex.innerText()).length > 40, (await ex.innerText()).slice(0, 90)); } catch { ok(`${dev} Pidgin explanation`, false, await p.locator(".err").allInnerTexts()); }
  // privacy: another browser can't open this check
  const id = p.url().split("/").pop(); const y = await b.newContext(); const yp = await y.newPage(); await yp.goto(`${SITE}/check/${id}`);
  ok(`${dev} checks are private`, await yp.getByText("This check isn't in your workspace").waitFor({ timeout: 10000 }).then(() => true, () => false)); await y.close();

  // 2. A clean-looking alert typed by hand, with context
  await p.goto(SITE + "/check"); await p.getByLabel("The alert", { exact: true }).fill("Acct:22****7812 Amt:NGN7,200.00 CR Desc:FOOD Bal:NGN57,200.00 18/12/2026 03:05PM");
  await p.locator("summary").click(); await p.getByLabel("Balance before the payment").fill("50,000"); await p.getByLabel("Last 4 digits").fill("7812");
  await p.getByRole("button", { name: "Check this alert" }).click(); await p.getByRole("heading", { name: "No red flags in the text" }).waitFor({ timeout: 20000 }); ok(`${dev} clean alert isn't called fake`, true);

  // 3. A screenshot, read by AI
  const pic = await b.newPage({ viewport: { width: 420, height: 300 } });
  await pic.setContent(`<body style="margin:0;font-family:Arial;background:#f2f2f2"><div style="padding:14px;font-size:13px;color:#555;text-align:center">ZenithBank</div><div style="margin:10px;background:#fff;border-radius:16px;padding:14px;font-size:16px;line-height:1.5">Acct:30****1145<br>Amt:NGN75,000.00 CR<br>Desc:TRF FROM OLU BADMUS<br>Status: PENDING, will reflect within 24hrs<br>Avail Bal:NGN80,100.00<br>Date:18-12-2026 15:05</div></body>`);
  const png = await pic.screenshot(); await pic.close();
  await p.goto(SITE + "/check"); await p.getByRole("button", { name: "Add a screenshot" }).click();
  await p.locator("input[type=file]").setInputFiles({ name: "alert.png", mimeType: "image/png", buffer: png });
  await p.getByRole("img", { name: "Your screenshot" }).waitFor(); await p.getByRole("button", { name: "Check this alert" }).click();
  try { await p.getByRole("heading", { name: "Don't release anything" }).waitFor({ timeout: 45000 }); ok(`${dev} screenshot read and caught`, (await p.locator(".bubble").innerText()).includes("75,000")); }
  catch { ok(`${dev} screenshot read and caught`, false, await p.locator(".err").allInnerTexts()); }
  await shot("screenshot-result");
  // a picture with no alert in it
  const blank = await b.newPage({ viewport: { width: 300, height: 300 } }); await blank.setContent(`<body style="background:linear-gradient(#a8e,#fc8)"></body>`); const junk = await blank.screenshot(); await blank.close();
  await p.goto(SITE + "/check"); await p.getByRole("button", { name: "Add a screenshot" }).click(); await p.locator("input[type=file]").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: junk });
  await p.getByRole("img", { name: "Your screenshot" }).waitFor(); await p.getByRole("button", { name: "Check this alert" }).click();
  ok(`${dev} picture without an alert is explained`, await p.locator(".err").waitFor({ timeout: 45000 }).then(() => true, () => false), await p.locator(".err").allInnerTexts().catch(() => ""));
  // empty submit
  await p.goto(SITE + "/check"); await p.getByRole("button", { name: "Check this alert" }).click(); ok(`${dev} empty form says what to do`, (await p.locator(".err").innerText()).includes("Paste the alert"));

  // 4. Wrong transfer
  await p.goto(SITE + "/wrong"); await p.getByRole("button", { name: "Make my recovery plan" }).click(); ok(`${dev} wrong transfer needs an amount`, (await p.locator(".err").innerText()).includes("amount"));
  await p.getByLabel("Amount").fill("85000"); await p.getByLabel("Account number").first().fill("0123456789"); await p.locator("#bank").selectOption("GTBank (Guaranty Trust)");
  await p.locator("#toAccount").fill("2088887766"); await p.locator("#toBank").selectOption("OPay"); await p.getByLabel("Session ID").fill("100004261218143022154789"); await p.getByLabel("Your full name").fill("Adaeze Okonkwo");
  await p.getByRole("button", { name: "Make my recovery plan" }).click(); await p.waitForURL(/\/case\/\w+/, { timeout: 20000 });
  await p.getByRole("heading", { name: /Recovering ₦85,000/ }).waitFor(); ok(`${dev} wrong-transfer plan`, (await p.locator(".plan > li").count()) >= 5);
  await p.locator(".plan .tick").first().click(); await p.waitForTimeout(800); await p.reload(); await p.getByRole("heading", { name: /Recovering/ }).waitFor();
  ok(`${dev} ticked step survives a reload`, (await p.locator(".tick[aria-pressed=true]").count()) === 1);
  await p.getByRole("button", { name: "Show the letter" }).first().click(); const letter = await p.locator(".letter").first().innerText();
  ok(`${dev} bank letter filled in`, letter.includes("Adaeze Okonkwo") && letter.includes("2088887766") && letter.includes("₦85,000"));
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Add the deadlines to my calendar" }).click()]);
  const cal = readFileSync(await dl.path(), "utf8"); ok(`${dev} calendar file`, cal.includes("BEGIN:VEVENT") && cal.includes("END:VCALENDAR"));
  await shot("case");

  // 5. Scam, with the AI helper
  await p.goto(SITE + "/scam"); await p.getByLabel("What happened").fill("I see one iPhone for Instagram 180k. I pay 90k deposit to 2088887766 Opay, the guy block me since yesterday. I no give am my pin.");
  await p.getByRole("button", { name: "Fill in the form for me" }).click();
  try { await p.getByText("Summary for your reports").waitFor({ timeout: 30000 }); ok(`${dev} AI filled the scam form`, (await p.getByLabel("Amount").inputValue()).includes("90000"), await p.getByLabel("Amount").inputValue()); }
  catch { ok(`${dev} AI filled the scam form`, false, await p.locator(".err").allInnerTexts()); await p.getByLabel("Amount").fill("90000"); }
  await p.getByRole("button", { name: "Make my recovery plan" }).click(); await p.waitForURL(/\/case\/\w+/, { timeout: 20000 }); await p.getByRole("heading", { name: /Scam: ₦90,000/ }).waitFor();
  ok(`${dev} scam plan`, (await p.locator(".plan > li").count()) >= 5);

  // 6. My cases lists all of it
  await p.goto(SITE + "/cases"); await p.getByRole("heading", { name: "Recovery plans" }).waitFor(); await p.waitForTimeout(600);
  ok(`${dev} my cases`, (await p.locator(".item").count()) >= 5); await shot("cases");
  // finish a case, then delete it (two taps)
  const first = p.locator(".item").filter({ hasText: "Scam" }).first(); await first.getByRole("button", { name: "Resolved" }).click();
  await p.getByRole("heading", { name: "Resolved", exact: true }).waitFor({ timeout: 10000 }); ok(`${dev} case marked resolved`, true);
  const before = await p.locator(".item").count(); const del = p.locator(".item.resolved").first().getByRole("button", { name: /Delete/ });
  await del.click(); await p.locator(".item.resolved").first().getByRole("button", { name: /Tap again/ }).click(); await p.waitForTimeout(1200);
  ok(`${dev} case deleted after two taps`, (await p.locator(".item").count()) === before - 1);
  await p.getByRole("link", { name: "Home" }).last().click(); await p.waitForURL(SITE + "/"); ok(`${dev} home is one tap away`, true);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`${dev} no sideways scroll`, over === 0, over);
  ok(`${dev} no page errors`, errs.length === 0, errs.slice(0, 3).join(" | "));
  await x.close();
}
for (const d of ["pc", "phone"]) await run(d);
await b.close(); log(bad ? bad + " FAILED" : "ALL OK"); process.exit(bad ? 1 : 0);
