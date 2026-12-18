import { q } from "@/lib/db";
import { json, workspace } from "@/lib/server";

export async function GET() {
  const ws = await workspace();
  const [checks, cases] = await Promise.all([
    q("select id, created, source, result->>'verdict' verdict, (result->'parsed'->>'amount')::float amount, owner_answer from checks where ws = $1 order by created desc limit 50", [ws]),
    q("select id, created, kind, (details->>'amount')::float amount, details->>'toBank' to_bank, done, resolved from cases where ws = $1 order by created desc limit 50", [ws]),
  ]);
  return json({ checks, cases });
}
