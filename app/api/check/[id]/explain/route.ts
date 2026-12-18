import { q } from "@/lib/db";
import { explain, LANGS, type Lang } from "@/lib/gemini";
import { aiAllowed, aiLog, body, fail, json, workspace } from "@/lib/server";
import type { Result } from "@/lib/alert";

export const maxDuration = 60;
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace(), b = await body<{ lang?: string }>(req, 1000);
  const lang: Lang = b?.lang && b.lang in LANGS ? (b.lang as Lang) : "en";
  const [r] = await q<{ result: Result; ai: Record<string, any> }>("select result, ai from checks where id = $1 and ws = $2", [id, ws]);
  if (!r) return fail("This check isn't in your workspace.", 404);
  if (r.ai?.[lang]) return json(r.ai[lang]);
  if (!(await aiAllowed(ws))) return fail("Explanations are busy right now. The findings above say the same thing.", 429);
  const s = Date.now();
  try {
    const e = await explain(lang, r.result.verdict, r.result.findings.filter((f) => f.level !== "info").map((f) => ({ title: f.title, detail: f.detail })));
    const out = { text: String(e.text).slice(0, 800), say: String(e.say).slice(0, 300) };
    aiLog(ws, "explain", true, Date.now() - s);
    await q("update checks set ai = ai || jsonb_build_object($2::text, $3::jsonb) where id = $1", [id, lang, out]);
    return json(out);
  } catch { aiLog(ws, "explain", false, Date.now() - s); return fail("The explanation took too long. The findings above say the same thing.", 503); }
}
