import { q } from "@/lib/db";
import { fail, json, workspace } from "@/lib/server";

// The person who ran the check sees everything, including the owner's link. Anyone else with the id sees nothing.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace();
  const [r] = await q("select id, created, source, input, ctx, result, ai, owner_token, owner_answer, owner_at, note from checks where id = $1 and ws = $2", [id, ws]);
  if (!r) return fail("This check isn't in your workspace.", 404);
  return json(r);
}

// Deleting a check also kills its owner link.
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace();
  const r = await q("delete from checks where id = $1 and ws = $2 returning id", [id, ws]);
  return r.length ? json({ deleted: true }) : fail("This check isn't in your workspace.", 404);
}
