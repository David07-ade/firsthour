// The owner's side: whoever has the link sees the amount and answers "it's in my account" or "it isn't".
import { q } from "@/lib/db";
import { body, fail, json } from "@/lib/server";

const pick = (r: any) => ({ amount: r.result?.parsed?.amount ?? r.ctx?.expected ?? null, account: r.result?.parsed?.account ?? null, verdict: r.result?.verdict, created: r.created, note: r.note, answer: r.owner_answer, answeredAt: r.owner_at });
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [r] = await q("select result, ctx, created, note, owner_answer, owner_at from checks where owner_token = $1", [token]);
  return r ? json(pick(r)) : fail("This link isn't valid. Ask for a new one.", 404);
}
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, b = await body<{ answer?: string }>(req, 500);
  if (b?.answer !== "in" && b?.answer !== "not") return fail("Choose one of the two answers.");
  const [r] = await q("update checks set owner_answer = $2, owner_at = now() where owner_token = $1 returning result, ctx, created, note, owner_answer, owner_at", [token, b.answer]);
  return r ? json(pick(r)) : fail("This link isn't valid. Ask for a new one.", 404);
}
