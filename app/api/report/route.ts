// Add or withdraw a warning about an account. Only from a scam case the person made in this browser.
import { q } from "@/lib/db";
import { lookup, networkId, nuban } from "@/lib/reports";
import { body, fail, json, workspace } from "@/lib/server";

export async function POST(req: Request) {
  const b = await body<{ caseId?: string }>(req, 2000), ws = await workspace();
  if (typeof b?.caseId !== "string") return fail("Report from your scam case.");
  const [c] = await q<{ kind: string; details: { toAccount?: string; toBank?: string; scamType?: string; amount?: number } }>("select kind, details from cases where id = $1 and ws = $2", [b.caseId, ws]);
  if (!c) return fail("This case isn't in your workspace.", 404);
  if (c.kind !== "scam") return fail("Only scams can be reported. A wrong transfer isn't the other person's fault.");
  const account = nuban(c.details.toAccount); if (!account) return fail("Add the 10-digit account number the money went to, then report it.");
  const iph = await networkId();
  const [lim] = await q<{ mine: string; net: string }>(`select count(*) filter (where ws = $1) mine, count(*) filter (where iph = $2) net from reports where created > now() - interval '1 day' and not sample and (ws = $1 or iph = $2)`, [ws, iph]);
  if (Number(lim.mine) >= 3 || Number(lim.net) >= 20) return fail("You've reached today's limit for warnings. This stops one person flooding the list.", 429);
  await q(`insert into reports (account, bank, kind, amount, ws, iph, case_id) values ($1, $2, $3, $4, $5, $6, $7) on conflict (account, ws) do update set case_id = excluded.case_id, kind = excluded.kind`,
    [account, c.details.toBank ?? null, c.details.scamType ?? "other", c.details.amount ?? null, ws, iph, b.caseId]);
  return json(await lookup(account));
}

export async function DELETE(req: Request) {
  const b = await body<{ caseId?: string }>(req, 2000), ws = await workspace();
  if (typeof b?.caseId !== "string") return fail("Which case?");
  const r = await q<{ account: string }>("delete from reports where case_id = $1 and ws = $2 returning account", [b.caseId, ws]);
  return json(r[0] ? await lookup(r[0].account) : { withdrawn: false });
}
