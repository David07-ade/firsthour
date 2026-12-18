import { q } from "@/lib/db";
import { lookup, nuban } from "@/lib/reports";
import { fail, json, workspace } from "@/lib/server";

export async function GET(req: Request) {
  const u = new URL(req.url), account = nuban(u.searchParams.get("account"));
  if (!account) return fail("Enter the 10-digit account number.");
  const ws = await workspace(), r = await lookup(account);
  const [mine] = await q<{ n: string }>("select count(*) n from reports where account = $1 and ws = $2", [account, ws]);
  return json({ ...r, mine: Number(mine.n) > 0 });
}
