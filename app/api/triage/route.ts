// "Tell us what happened": Gemini turns the story into form fields. The person checks and edits them before anything is saved.
import { triage } from "@/lib/gemini";
import { aiAllowed, aiLog, body, fail, json, workspace } from "@/lib/server";

export const maxDuration = 60;
export async function POST(req: Request) {
  const b = await body<{ story?: string }>(req, 10000), story = typeof b?.story === "string" ? b.story.trim() : "";
  if (story.length < 15) return fail("Write a sentence or two about what happened.");
  const ws = await workspace();
  if (!(await aiAllowed(ws))) return fail("This helper is busy right now. Fill in the form yourself: it only takes a minute.", 429);
  const s = Date.now();
  try {
    const t = await triage(story); aiLog(ws, "triage", true, Date.now() - s);
    return json({ scamType: t.scamType, amount: t.amount > 0 && t.amount < 1e12 ? t.amount : null, toAccount: String(t.toAccount ?? "").replace(/\D/g, "").slice(0, 10) || null, toBank: String(t.toBank ?? "").slice(0, 40) || null, sharedSecrets: !!t.sharedSecrets, summary: String(t.summary ?? "").slice(0, 600) });
  } catch { aiLog(ws, "triage", false, Date.now() - s); return fail("The helper took too long. Fill in the form yourself: it only takes a minute.", 503); }
}
