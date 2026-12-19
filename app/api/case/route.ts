// Open a recovery case. Details are cleaned and capped; the plan itself is worked out on the page from lib/recover.ts.
import { q } from "@/lib/db";
import { body, fail, id, json, workspace } from "@/lib/server";
import { clean } from "@/lib/clean";

export async function POST(req: Request) {
  const b = await body<{ kind?: string; details?: unknown }>(req, 20000);
  if (!b || (b.kind !== "wrong" && b.kind !== "scam")) return fail("Choose wrong transfer or scam.");
  const ws = await workspace(), cid = id(8), details = clean(b.details);
  if (!details.amount) return fail("Add the amount, so the letters and steps are right.");
  const [saved] = await q("insert into cases (id, ws, kind, details) values ($1, $2, $3, $4) returning id, created, kind, details, done, resolved", [cid, ws, b.kind, details]);
  return json(saved);
}
