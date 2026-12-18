// Google Gemini, used for three jobs: reading a screenshot, explaining a verdict in plain English or Pidgin,
// and turning "what happened" into the fields of a scam report. The verdict itself never comes from the AI.
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const URL = (m: string) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
export async function ask<T>(parts: Part[], schema: object, timeoutMs = 20000): Promise<T> {
  const key = process.env.GEMINI_API_KEY; if (!key) throw new Error("no key");
  let last: unknown;
  for (const m of MODELS) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const r = await fetch(URL(m), { method: "POST", signal: ac.signal, headers: { "x-goog-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: schema } }) });
      if (!r.ok) { last = new Error(`${m} ${r.status}`); continue; }
      const j = await r.json(); const t = j.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      return JSON.parse(t) as T;
    } catch (e) { last = e; } finally { clearTimeout(to); }
  }
  throw last instanceof Error ? last : new Error("AI unavailable");
}

export type Read = { kind: "sms" | "app" | "receipt" | "chat" | "unknown"; sender: string; text: string; notes: string[]; readable: boolean };
export function readImage(mime: string, data: string) {
  return ask<Read>([
    { text: `You read screenshots for a Nigerian fake-alert checker. Copy the money message in the image exactly, character for character, including amounts, balances, account numbers, dates and any words like pending. Do not correct or invent anything.
kind: "sms" if it is a text message alert, "app" if it is a bank app notification or history screen, "receipt" if it is a sender's "transfer successful" receipt, "chat" if it is a WhatsApp or chat screenshot, else "unknown".
sender: the SMS sender name or number at the top, if visible, else "".
notes: up to 3 short visual oddities a careful person would notice (mixed fonts, misaligned digits, blurry edits, wrong logo). Empty if none. Never say the alert is real.
readable: false if there is no money message in the image.` },
    { inline_data: { mime_type: mime, data } },
  ], { type: "object", properties: { kind: { type: "string", enum: ["sms", "app", "receipt", "chat", "unknown"] }, sender: { type: "string" }, text: { type: "string" }, notes: { type: "array", items: { type: "string" } }, readable: { type: "boolean" } }, required: ["kind", "sender", "text", "notes", "readable"] }, 25000);
}

export function explain(lang: "en" | "pcm", verdict: string, findings: { title: string; detail: string }[]) {
  const voice = lang === "pcm" ? "Nigerian Pidgin English, respectful and calm, as a helpful neighbour would explain it to an adult. Don't use 'my pikin', 'my dear' or slang that talks down" : "plain, warm English for a shop attendant";
  return ask<{ text: string; say: string }>([{ text: `Explain this result of a fake bank alert check in ${voice}. Use 2 to 4 short sentences. Do not add facts that are not in the findings. Never say the alert is real: only the account owner can confirm money arrived.
Verdict: ${verdict}
Findings: ${findings.map((f) => `- ${f.title}: ${f.detail}`).join("\n") || "none"}
Also write "say": one polite sentence the attendant can say to the buyer while the owner confirms, in the same language.` }],
    { type: "object", properties: { text: { type: "string" }, say: { type: "string" } }, required: ["text", "say"] });
}

export type Triage = { scamType: "fake-seller" | "otp" | "investment" | "impersonation" | "link" | "other"; amount: number; toAccount: string; toBank: string; sharedSecrets: boolean; summary: string };
export function triage(story: string) {
  return ask<Triage>([{ text: `A Nigerian has been scammed and described it below. Fill in the fields from what they wrote only. Use 0 or "" when it isn't stated. summary: one neutral sentence for a police report, first person.
scamType: fake-seller (paid for goods that never came), otp (gave OTP, PIN, BVN or password), investment (ponzi, double your money, crypto, forex), impersonation (pretended to be bank, relative, official, employer), link (clicked a link or installed an app), other.
sharedSecrets: true if they gave out an OTP, PIN, password or BVN, or clicked a link or installed an app.
Story: """${story.slice(0, 2000)}"""` }],
    { type: "object", properties: { scamType: { type: "string", enum: ["fake-seller", "otp", "investment", "impersonation", "link", "other"] }, amount: { type: "number" }, toAccount: { type: "string" }, toBank: { type: "string" }, sharedSecrets: { type: "boolean" }, summary: { type: "string" } }, required: ["scamType", "amount", "toAccount", "toBank", "sharedSecrets", "summary"] });
}
