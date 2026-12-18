import { q } from "@/lib/db";
import { body, fail, json, workspace } from "@/lib/server";
import { clean } from "@/lib/clean";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace();
  const [r] = await q("select id, created, kind, details, done, resolved from cases where id = $1 and ws = $2", [id, ws]);
  return r ? json(r) : fail("This case isn't in your workspace.", 404);
}
// Tick a step, or correct the details.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace(), b = await body<{ step?: string; done?: boolean; details?: unknown; resolved?: boolean; bankRef?: string; complainedAt?: string }>(req, 20000);
  if (!b) return fail("Nothing to change.");
  if (typeof b.step === "string" && /^[a-z]{2,12}$/.test(b.step)) {
    const [r] = await q("update cases set done = case when $3 then done || jsonb_build_object($2::text, now()) else done - $2 end where id = $1 and ws = $4 returning id, created, kind, details, done, resolved", [id, b.step, b.done === true, ws]);
    return r ? json(r) : fail("This case isn't in your workspace.", 404);
  }
  // The bank's reference number and the day the complaint went in, recorded on the case timeline
  if (typeof b.bankRef === "string" || typeof b.complainedAt === "string") {
    const patch: Record<string, string | null> = {};
    if (typeof b.bankRef === "string") patch.bankRef = b.bankRef.trim().slice(0, 60) || null;
    if (typeof b.complainedAt === "string") patch.complainedAt = !isNaN(Date.parse(b.complainedAt)) ? new Date(b.complainedAt).toISOString() : null;
    const [r] = await q("update cases set details = details || $2::jsonb where id = $1 and ws = $3 returning id, created, kind, details, done, resolved", [id, JSON.stringify(patch), ws]);
    return r ? json(r) : fail("This case isn't in your workspace.", 404);
  }
  if (typeof b.resolved === "boolean") {
    const [r] = await q("update cases set resolved = case when $2 then now() else null end where id = $1 and ws = $3 returning id, created, kind, details, done, resolved", [id, b.resolved, ws]);
    return r ? json(r) : fail("This case isn't in your workspace.", 404);
  }
  if (b.details) {
    const d = clean(b.details); if (!d.amount) return fail("Add the amount, so the letters and steps are right.");
    const [r] = await q("update cases set details = $2 where id = $1 and ws = $3 returning id, created, kind, details, done, resolved", [id, d, ws]);
    return r ? json(r) : fail("This case isn't in your workspace.", 404);
  }
  return fail("Nothing to change.");
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace();
  const r = await q("delete from cases where id = $1 and ws = $2 returning id", [id, ws]);
  if (r.length) await q("delete from reports where case_id = $1 and ws = $2", [id, ws]); // a deleted case takes its warning with it
  return r.length ? json({ deleted: true }) : fail("This case isn't in your workspace.", 404);
}
