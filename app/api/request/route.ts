// Payment requests: a seller asks for a payment with a reference, before the buyer transfers.
import { q } from "@/lib/db";
import { nuban } from "@/lib/reports";
import { body, fail, id, json, workspace } from "@/lib/server";

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I, so it reads cleanly over the phone
const ref = () => "FH-" + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => ALPHA[b % ALPHA.length]).join("");
const str = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

export async function POST(req: Request) {
  const b = await body<{ amount?: number; account?: string; bank?: string; name?: string; note?: string }>(req, 5000);
  if (!b) return fail("That request couldn't be read.");
  const amount = typeof b.amount === "number" && isFinite(b.amount) && b.amount > 0 && b.amount < 1e10 ? Math.round(b.amount * 100) / 100 : null;
  if (!amount) return fail("Add the amount the buyer should pay.");
  const account = nuban(b.account); if (!account) return fail("Add your 10-digit account number, so the buyer knows where to pay.");
  const ws = await workspace(), rid = id(8);
  await q("insert into requests (id, ws, ref, amount, account, bank, name, note) values ($1,$2,$3,$4,$5,$6,$7,$8)", [rid, ws, ref(), amount, account, str(b.bank, 40), str(b.name, 80), str(b.note, 160)]);
  return json({ id: rid });
}

export async function GET() {
  const ws = await workspace();
  return json(await q("select id, created, ref, amount::float amount, note, status, paid_at, decided_at from requests where ws = $1 order by created desc limit 50", [ws]));
}
