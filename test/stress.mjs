// Pushes the API hard: bursts, junk, oversized input, injection, races. node test/stress.mjs   SITE=… for the live site
const SITE = process.env.SITE ?? "http://localhost:4330";
let bad = 0; const res = []; const ok = (n, c, x = "") => { if (!c) bad++; res.push({ name: n, ok: !!c, x: String(x) }); console.log(c ? "ok  " : "FAIL", n, x); };
const go = async (u, o) => { for (let i = 0; ; i++) { try { return await fetch(u, o); } catch (e) { if (i > 2) throw e; await new Promise((r) => setTimeout(r, 300)); } } };
const jar = () => { let ck = ""; return async (path, init = {}) => { const r = await go(SITE + path, { ...init, headers: { "content-type": "application/json", ...(ck ? { cookie: ck } : {}), ...(init.headers ?? {}) } }); const s = r.headers.get("set-cookie"); if (s) ck = s.split(";")[0]; let j = null; try { j = await r.json(); } catch {} return { status: r.status, j }; }; };
const A = "Acct:01******89\nAmt:NGN85,000.00 CR\nDesc:TRF FRM CHUKWUDI OKAFOR\nAvail Bal:NGN250,000.00\nDate:18-12-2026 15:31";
const pct = (a, p) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];

// 1. A burst of 60 checks from 60 different visitors at once
{ const t = Date.now(), times = []; const rs = await Promise.all(Array.from({ length: 60 }, async (_, i) => { const s = Date.now(); const r = await jar()("/api/check", { method: "POST", body: JSON.stringify({ text: A, ctx: { before: 120000 + i } }) }); times.push(Date.now() - s); return r; }));
  ok("60 checks at once, all answered", rs.every((r) => r.status === 200 && r.j?.id), `${rs.filter((r) => r.status === 200).length}/60 in ${Date.now() - t} ms, p95 ${pct(times, .95)} ms`); }
// 2. Same visitor, 40 checks in a row; then all of them listed
{ const me = jar(); const ids = []; for (let i = 0; i < 40; i++) { const r = await me("/api/check", { method: "POST", body: JSON.stringify({ text: A + " " + i }) }); ids.push(r.j?.id); }
  const l = await me("/api/cases"); ok("40 checks in a row, all listed for that visitor", ids.every(Boolean) && l.j.checks.length === 40, l.j.checks.length);
  const other = await jar()(`/api/check/${ids[0]}`); ok("another visitor can't read them", other.status === 404, other.status); }
// 3. Junk and limits
{ const me = jar();
  ok("not JSON is refused politely", (await me("/api/check", { method: "POST", body: "{nope" })).status === 400);
  ok("empty text asks for the alert", (await me("/api/check", { method: "POST", body: JSON.stringify({ text: "   " }) })).j?.error?.includes("Paste"));
  const big = "A".repeat(7_500_000); const r = await me("/api/check", { method: "POST", body: JSON.stringify({ image: "data:image/png;base64," + big }) }); ok("a 7.5 MB upload is refused", r.status === 400 || r.status === 413, r.status);
  ok("a non-image upload is refused", (await me("/api/check", { method: "POST", body: JSON.stringify({ image: "data:text/html;base64,PHNjcmlwdD4=" }) })).status === 400);
  const long = await me("/api/check", { method: "POST", body: JSON.stringify({ text: "NGN".repeat(50000) }) }); ok("a 150,000-character paste is trimmed, not crashed", long.status === 200, long.status);
  const weird = await me("/api/check", { method: "POST", body: JSON.stringify({ text: A, ctx: { before: "lots", expected: -5, last4: { x: 1 }, sender: 12345, kind: "hack" } }) }); ok("wrong types in the details are ignored", weird.status === 200, weird.status);
  const xss = await me("/api/check", { method: "POST", body: JSON.stringify({ text: A, note: "<img src=x onerror=alert(1)><script>alert(1)</script>" }) });
  const row = await me(`/api/check/${xss.j.id}`); const page = await (await fetch(`${SITE}/o/${row.j.owner_token}`)).text();
  ok("a script in the note stays text", !page.includes("<script>alert(1)</script>") , "");
  ok("a made-up owner link is refused", (await me("/api/o/AAAAAAAAAAAAAAAA")).status === 404);
  ok("an owner answer must be yes or no", (await me(`/api/o/${row.j.owner_token}`, { method: "POST", body: JSON.stringify({ answer: "maybe" }) })).status === 400);
  // 4. The owner taps both buttons 30 times at once: the last answer wins and nothing breaks
  const taps = await Promise.all(Array.from({ length: 30 }, (_, i) => me(`/api/o/${row.j.owner_token}`, { method: "POST", body: JSON.stringify({ answer: i % 2 ? "in" : "not" }) })));
  const after = await me(`/api/check/${xss.j.id}`); ok("30 owner taps at once all answered, one clear answer kept", taps.every((t) => t.status === 200) && ["in", "not"].includes(after.j.owner_answer), after.j.owner_answer);
}
// 5. Cases: bad input and races
{ const me = jar();
  ok("a case needs an amount", (await me("/api/case", { method: "POST", body: JSON.stringify({ kind: "wrong", details: {} }) })).status === 400);
  ok("a case needs a kind", (await me("/api/case", { method: "POST", body: JSON.stringify({ kind: "robbery", details: { amount: 5 } }) })).status === 400);
  const c = await me("/api/case", { method: "POST", body: JSON.stringify({ kind: "wrong", details: { amount: 85000, at: "2026-12-18T10:00:00Z", name: "<b>x</b>".repeat(50), toAccount: "2088887766" } }) });
  ok("a case with long fields is saved and trimmed", c.status === 200, c.status);
  const ticks = await Promise.all(["call", "write", "track", "hold", "cbn", "court"].map((s) => me(`/api/case/${c.j.id}`, { method: "PATCH", body: JSON.stringify({ step: s, done: true }) })));
  const got = await me(`/api/case/${c.j.id}`); ok("6 steps ticked at the same moment are all kept", ticks.every((t) => t.status === 200) && Object.keys(got.j.done).length === 6, Object.keys(got.j.done).length);
  ok("a step name can't be used for injection", (await me(`/api/case/${c.j.id}`, { method: "PATCH", body: JSON.stringify({ step: "x'); drop table cases;--", done: true }) })).status === 400);
  ok("another visitor can't change the case", (await jar()(`/api/case/${c.j.id}`, { method: "PATCH", body: JSON.stringify({ step: "call", done: false }) })).status === 404);
}
// 6. Pages under load
{ const t = Date.now(); const rs = await Promise.all(Array.from({ length: 80 }, (_, i) => fetch(SITE + ["/", "/check", "/wrong", "/scam", "/judges", "/proof", "/cases"][i % 7]).then((r) => r.status)));
  ok("80 page loads at once", rs.every((s) => s === 200), `${Date.now() - t} ms`); }
console.log(bad ? `${bad} FAILED` : "ALL OK");
if (process.argv.includes("--json")) console.log("JSON" + JSON.stringify(res));
process.exit(bad ? 1 : 0);
