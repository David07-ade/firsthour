import { q } from "@/lib/db";
import { json } from "@/lib/server";

export async function GET() {
  const s = Date.now();
  try { await q("select 1"); return json({ ok: true, db: Date.now() - s, ai: !!process.env.GEMINI_API_KEY }); } catch { return json({ ok: false }, 503); }
}
