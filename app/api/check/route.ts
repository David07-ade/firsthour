// Check an alert: pasted text, or a screenshot that Gemini reads first. The verdict always comes from the rules in lib/alert.ts.
import { check, type Context, type Kind } from "@/lib/alert";
import { readImage } from "@/lib/gemini";
import { q } from "@/lib/db";
import { aiAllowed, aiLog, body, fail, id, json, workspace } from "@/lib/server";

export const maxDuration = 60;
type In = { text?: string; image?: string; ctx?: Context & { kind?: Kind }; note?: string };
const num = (v: unknown) => (typeof v === "number" && isFinite(v) && v >= 0 && v < 1e12 ? v : undefined);

export async function POST(req: Request) {
  const b = await body<In>(req, 4_400_000); if (!b) return fail("That request couldn't be read, or the screenshot is too big. Crop it to just the alert and try again.", 400);
  const ws = await workspace();
  const ctx: Context = { kind: (["sms", "app", "receipt", "chat"] as const).includes(b.ctx?.kind as never) ? b.ctx!.kind : undefined, sender: typeof b.ctx?.sender === "string" ? b.ctx.sender.slice(0, 40).trim() || undefined : undefined,
    expected: num(b.ctx?.expected), before: num(b.ctx?.before), last4: typeof b.ctx?.last4 === "string" ? b.ctx.last4.replace(/\D/g, "").slice(-4) || undefined : undefined };
  let text = typeof b.text === "string" ? b.text.slice(0, 4000) : "", source = "text", ai: Record<string, unknown> = {};
  if (b.image) {
    const m = /^data:(image\/(?:png|jpeg|jpg|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/.exec(b.image);
    if (!m) return fail("That file isn't a picture FirstHour can read. Use a PNG, JPG or WebP screenshot.");
    if (m[2].length > 4_300_000) return fail("That screenshot is too big. Crop it to just the alert and try again.", 413);
    if (!(await aiAllowed(ws))) return fail("Screenshot reading is busy right now. Paste the alert text instead: the check works the same.", 429);
    const s = Date.now();
    try {
      const r = await readImage(m[1], m[2]); aiLog(ws, "read", true, Date.now() - s);
      if (!r.readable || !r.text.trim()) return fail("FirstHour couldn't find a money message in that picture. Try a clearer screenshot, or paste the text.", 422);
      text = r.text.slice(0, 4000); source = "image"; ai = { read: { kind: r.kind, sender: r.sender, notes: r.notes.slice(0, 3).map((n) => String(n).slice(0, 200)) } };
      if (!ctx.kind && r.kind !== "unknown") ctx.kind = r.kind;
      if (!ctx.sender && r.sender) ctx.sender = r.sender.slice(0, 40);
    } catch { aiLog(ws, "read", false, Date.now() - s); return fail("Reading the screenshot took too long. Paste the alert text instead: the check works the same.", 503); }
  }
  if (!text.trim()) return fail("Paste the alert, or add a screenshot.");
  const result = check(text, ctx);
  const row = { id: id(8), token: id(12) };
  const [saved] = await q("insert into checks (id, ws, source, input, ctx, result, ai, owner_token, note) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id, created, source, input, ctx, result, ai, owner_token, owner_answer, owner_at, note", [row.id, ws, source, text, ctx, result, ai, row.token, typeof b.note === "string" ? b.note.slice(0, 200) : null]);
  return json(saved);
}
