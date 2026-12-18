// Screenshots every page on a computer and a phone. node test/look.mjs [prefix]   SITE=… for the live site
import { createRequire } from "node:module"; import { mkdirSync } from "node:fs";
const { chromium } = createRequire("C:/Users/D/luckwire/package.json")("@playwright/test");
const SITE = process.env.SITE ?? "http://localhost:4330", dir = "C:/Users/D/firsthour/.data/look"; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ headless: true });
const pages = ["/", "/check", "/wrong", "/scam", "/cases", "/judges", "/proof"];
for (const [name, vp, mobile] of [["pc", { width: 1440, height: 900 }, false], ["phone", { width: 390, height: 844 }, true]]) {
  const x = await b.newContext({ viewport: vp, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile }); const p = await x.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  for (const u of pages) {
    await p.goto(SITE + u, { waitUntil: "networkidle" }); await p.waitForTimeout(u === "/" ? 3500 : u === "/proof" ? 2500 : 600);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.screenshot({ path: `${dir}/${process.argv[2] ?? ""}${name}${u.replace(/\//g, "_") || "_home"}.png`, fullPage: true });
    console.log(name, u, over ? `OVERFLOW ${over}px` : "ok");
  }
  if (errs.length) console.log(name, "ERRORS", errs.slice(0, 5));
  await x.close();
}
await b.close();
