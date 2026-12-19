// How long each click takes until the information is on screen, on a phone with a slow 4G connection and on a computer.
// node test/speed.mjs   SITE=… for the live site
import { createRequire } from "node:module";
const { chromium } = createRequire("C:/Users/D/luckwire/package.json")("@playwright/test");
const SITE = process.env.SITE ?? "http://localhost:4330";
const b = await chromium.launch({ headless: true });
const out = [];
for (const [dev, opts, slow] of [["pc", { viewport: { width: 1440, height: 900 } }, false], ["phone 4G", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, true]]) {
  const x = await b.newContext(opts); const p = await x.newPage();
  if (slow) { const c = await x.newCDPSession(p); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
  const time = async (name, act, done) => { const s = Date.now(); await act(); await done(); const ms = Date.now() - s; out.push([dev, name, ms]); console.log(dev.padEnd(9), String(ms).padStart(6) + " ms", name); };
  await time("open the homepage", () => p.goto(SITE + "/"), () => p.getByRole("heading", { name: /first line of defence/ }).waitFor());
  await time("tap Check alert in the menu", () => (dev === "pc" ? p.locator(".top nav").getByRole("link", { name: "Check alert" }) : p.locator(".tabs").getByRole("link", { name: "Check alert" })).click(), () => p.getByRole("heading", { name: "Is this alert real?" }).waitFor());
  await p.getByRole("button", { name: "Fake: balance doesn't add up" }).click();
  await time("check a sample alert, until the verdict shows", () => p.getByRole("button", { name: "Check this alert" }).click(), () => p.getByRole("heading", { name: "Don't release anything" }).waitFor({ timeout: 30000 }));
  const url = p.url();
  await time("open My cases", () => p.goto(SITE + "/cases"), () => p.locator(".stats, .welcome").first().waitFor({ timeout: 30000 }));
  await time("open a saved check from My cases", () => p.locator(".item a").first().click(), () => p.getByRole("heading", { name: "Don't release anything" }).waitFor({ timeout: 30000 }));
  await time("reload a check result", () => p.goto(url), () => p.getByRole("heading", { name: "Don't release anything" }).waitFor({ timeout: 30000 }));
  await time("open Check account and look up", async () => { await p.goto(SITE + "/account"); await p.getByRole("button", { name: "Try 2088887766" }).click(); }, () => p.getByRole("heading", { name: /Reported by/ }).waitFor({ timeout: 30000 }));
  await p.goto(SITE + "/wrong"); await p.getByLabel("Amount").fill("5000"); await p.locator("#toAccount").fill("2011112222");
  await time("make a recovery plan, until the plan shows", () => p.getByRole("button", { name: "Make my recovery plan" }).click(), () => p.locator(".tl").waitFor({ timeout: 30000 }));
  await time("open the Proof page", () => p.goto(SITE + "/proof"), () => p.getByText(/24 of 24/).first().waitFor({ timeout: 30000 }));
  await x.close();
}
await b.close();
console.log("JSON" + JSON.stringify(out));
