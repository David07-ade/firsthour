// One payment request. The seller (the browser that made it) sees everything and decides; the buyer, with the link,
// sees where to pay, sends their receipt, and watches the status.
import { check, type Context } from "@/lib/alert";
import { q } from "@/lib/db";
import { readImage } from "@/lib/gemini";
import { aiAllowed, aiLog, body, fail, json, workspace } from "@/lib/server";

type Row = { id: string; ws: string; created: string; ref: string; amount: number; account: string; bank: string | null; name: string | null; note: string | null; status: string; receipt: string | null; receipt_result: unknown; paid_at: string | null; decided_at: string | null };
const view = (r: Row, seller: boolean) => ({ id: r.id, created: r.created, ref: r.ref, amount: Number(r.amount), account: r.account, bank: r.bank, name: r.name, note: r.note, status: r.status, paidAt: r.paid_at, decidedAt: r.decided_at, seller,
  ...(seller ? { receipt: r.receipt, receiptResult: r.receipt_result } : { receiptSent: !!r.receipt }) });
const get = async (id: string) => (await q<Row>("select * from requests where id = $1", [id]))[0];

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, r = await get(id); if (!r) return fail("This payment link isn't valid. Ask the seller for a new one.", 404);
  return json(view(r, r.ws === (await workspace())));
}

// The buyer says they've paid, optionally with the receipt (text or screenshot), which FirstHour checks for the seller.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace(), b = await body<{ text?: string; image?: string; decision?: string }>(req, 4_400_000);
  const r = await get(id); if (!r) return fail("This payment link isn't valid. Ask the seller for a new one.", 404);
  if (!b) return fail("That couldn't be read. If you added a screenshot, crop it to just the receipt.");

  if (b.decision) { // the seller's answer, after checking their own account
    if (r.ws !== ws) return fail("Only the seller can confirm this payment.", 403);
    if (b.decision !== "confirmed" && b.decision !== "rejected" && b.decision !== "waiting") return fail("Choose confirmed or not received.");
    const [u] = await q<Row>("update requests set status = $2, decided_at = case when $2 = 'waiting' then null else now() end where id = $1 returning *", [id, b.decision]);
    return json(view(u, true));
  }
  if (r.status === "confirmed") return fail("The seller has already confirmed this payment.", 409);
  let text = typeof b.text === "string" ? b.text.slice(0, 4000) : "";
  const ctx: Context = { expected: Number(r.amount), last4: r.account.slice(-4), kind: "receipt" };
  if (b.image) {
    const m = /^data:(image\/(?:png|jpeg|jpg|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/.exec(b.image);
    if (!m || m[2].length > 4_300_000) return fail("That file isn't a screenshot FirstHour can read. Use a PNG or JPG under 3 MB.");
    if (!(await aiAllowed(ws))) return fail("Screenshot reading is busy. Paste the receipt text instead, or just press I've paid.", 429);
    const s = Date.now();
    try { const x = await readImage(m[1], m[2]); aiLog(ws, "read", true, Date.now() - s); if (x.readable && x.text.trim()) text = x.text.slice(0, 4000); }
    catch { aiLog(ws, "read", false, Date.now() - s); return fail("Reading the screenshot took too long. Paste the receipt text instead, or just press I've paid.", 503); }
  }
  const result = text.trim() ? check(text, ctx) : null;
  const [u] = await q<Row>("update requests set status = 'pending', receipt = $2, receipt_result = $3, paid_at = now(), decided_at = null where id = $1 returning *", [id, text || null, result]);
  return json(view(u, u.ws === ws));
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace();
  const r = await q("delete from requests where id = $1 and ws = $2 returning id", [id, ws]);
  return r.length ? json({ deleted: true }) : fail("This request isn't yours.", 404);
}
