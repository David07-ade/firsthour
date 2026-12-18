// Read the result aloud in the chosen language: the explanation (made first if needed), then what to say to the buyer.
import { q } from "@/lib/db";
import { explain, LANGS, speak, type Lang } from "@/lib/gemini";
import { aiAllowed, aiLog, body, fail, workspace } from "@/lib/server";
import type { Result } from "@/lib/alert";

export const maxDuration = 60;
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ws = await workspace(), b = await body<{ lang?: string }>(req, 1000);
  const lang: Lang = b?.lang && b.lang in LANGS ? (b.lang as Lang) : "en";
  const [r] = await q<{ result: Result; ai: Record<string, any> }>("select result, ai from checks where id = $1 and ws = $2", [id, ws]);
  if (!r) return fail("This check isn't in your workspace.", 404);
  if (!(await aiAllowed(ws))) return fail("The voice is busy right now. The findings above say the same thing.", 429);
  let e = r.ai?.[lang] as { text: string; say: string } | undefined;
  const s = Date.now();
  try {
    if (!e) {
      const x = await explain(lang, r.result.verdict, r.result.findings.filter((f) => f.level !== "info").map((f) => ({ title: f.title, detail: f.detail })));
      e = { text: String(x.text).slice(0, 800), say: String(x.say).slice(0, 300) };
      await q("update checks set ai = ai || jsonb_build_object($2::text, $3::jsonb) where id = $1", [id, lang, e]);
    }
    const audio = await speak(`${e.text} ${e.say}`);
    aiLog(ws, "speak", true, Date.now() - s);
    return new Response(new Uint8Array(audio), { headers: { "content-type": "audio/wav", "cache-control": "no-store", "x-text": encodeURIComponent(e.text), "x-say": encodeURIComponent(e.say) } });
  } catch { aiLog(ws, "speak", false, Date.now() - s); return fail("The voice took too long. Try again, or read the findings above.", 503); }
}
