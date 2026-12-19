// Google Gemini, used for three jobs: reading a screenshot, explaining a verdict in plain English or Pidgin,
// and turning "what happened" into the fields of a scam report. The verdict itself never comes from the AI.
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const URL = (m: string) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
export async function ask<T>(parts: Part[], schema: object, timeoutMs = 20000, models: [string, number][] = MODELS.map((m) => [m, timeoutMs])): Promise<T> {
  const key = process.env.GEMINI_API_KEY; if (!key) throw new Error("no key");
  let last: unknown;
  for (const [m, ms] of models) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), ms);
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

export type Lang = "en" | "pcm" | "yo" | "ha" | "ig";
export const LANGS: Record<Lang, { name: string; voice: string }> = {
  en: { name: "English", voice: "plain, warm English for a shop attendant" },
  pcm: { name: "Pidgin", voice: "Nigerian Pidgin English, respectful and calm, as a helpful neighbour would explain it to an adult. Don't use 'my pikin', 'my dear' or slang that talks down" },
  yo: { name: "Yorùbá", voice: "Yoruba, with correct tone marks, simple everyday words, respectful (use 'ẹ' for the listener)" },
  ha: { name: "Hausa", voice: "Hausa, simple everyday words, respectful" },
  ig: { name: "Igbo", voice: "Igbo, with correct diacritics, simple everyday words, respectful" },
};
// Yorùbá and Igbo written without their tone marks or dots are wrong, not just plain, so such answers are thrown back.
// One marked letter isn't enough: real Yorùbá carries tone marks throughout, so at least 1 letter in 12 must be marked.
const MARKS: Partial<Record<Lang, { re: RegExp; share: number }>> = { yo: { re: /[ẹọṣàáèéìíòóùúńḿ]|[\u0300\u0301\u0323]/gi, share: 1 / 12 }, ig: { re: /[ịọụṅ]|[\u0323\u0307]/gi, share: 1 / 25 } };
export function marked(lang: Lang, t: string) { const m = MARKS[lang]; if (!m) return true; const letters = (t.normalize("NFC").match(/\p{L}/gu) ?? []).length; const hits = (t.normalize("NFD").match(m.re) ?? []).length; return letters > 0 && hits / letters >= m.share; }
export async function explain(lang: Lang, verdict: string, findings: { title: string; detail: string }[]) {
  const parts = [{ text: `Explain this result of a fake bank alert check in ${LANGS[lang].voice}. Use 2 short, simple sentences, at most 35 words in total, the words an ordinary shop attendant uses every day. Keep amounts as written (like ₦85,000). Do not add facts that are not in the findings. Never say the alert is real: only the account owner can confirm money arrived.
Verdict: ${verdict}
Findings: ${findings.map((f) => `- ${f.title}: ${f.detail}`).join("\n") || "none"}
Also write "say": one polite sentence the attendant can say to the buyer while the owner confirms, in the same language.` }];
  const schema = { type: "object", properties: { text: { type: "string" }, say: { type: "string" } }, required: ["text", "say"] };
  // Yorùbá, Hausa and Igbo read much better from the larger model, so try it first and fall back if it's busy or slow.
  const order: [string, number][] = lang === "yo" || lang === "ha" || lang === "ig" ? [["gemini-flash-latest", 9000], ...MODELS.map((m): [string, number] => [m, 15000]), ["gemini-flash-latest", 20000]] : MODELS.map((m): [string, number] => [m, 20000]);
  let last: unknown;
  for (const m of order) {
    try {
      const r = await ask<{ text: string; say: string }>(parts, schema, m[1], [m]);
      if (!marked(lang, r.text + " " + r.say)) { last = new Error("missing tone marks"); continue; }
      return r;
    } catch (e) { last = e; }
  }
  throw last instanceof Error ? last : new Error("AI unavailable");
}

// Read text aloud. Returns a WAV file. The voice models are slower than text, so this has its own longer timeout.
const TTS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
export async function speak(text: string): Promise<Buffer> {
  const key = process.env.GEMINI_API_KEY; if (!key) throw new Error("no key");
  let last: unknown;
  for (const m of TTS) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 40000);
    try {
      const r = await fetch(URL(m), { method: "POST", signal: ac.signal, headers: { "x-goog-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: "Read this aloud in a calm, kind, reassuring voice, at an easy pace:\n" + text }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } }) });
      if (!r.ok) { last = new Error(`${m} ${r.status}`); continue; }
      const j = await r.json(); const p = j.candidates?.[0]?.content?.parts?.find((x: { inlineData?: unknown }) => x.inlineData)?.inlineData as { mimeType: string; data: string } | undefined;
      if (!p) { last = new Error("no audio"); continue; }
      const raw = Buffer.from(p.data, "base64");
      if (/wav/i.test(p.mimeType)) return raw;
      const rate = Number(/rate=(\d+)/.exec(p.mimeType)?.[1] ?? 24000);
      return wav(raw, rate);
    } catch (e) { last = e; } finally { clearTimeout(to); }
  }
  throw last instanceof Error ? last : new Error("voice unavailable");
}
function wav(pcm: Buffer, rate: number) {
  const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]);
}

export type Triage = { scamType: "fake-seller" | "otp" | "investment" | "impersonation" | "link" | "other"; amount: number; toAccount: string; toBank: string; sharedSecrets: boolean; summary: string };
export function triage(story: string) {
  return ask<Triage>([{ text: `A Nigerian has been scammed and described it below. Fill in the fields from what they wrote only. Use 0 or "" when it isn't stated. summary: one neutral sentence for a police report, first person.
scamType: fake-seller (paid for goods that never came), otp (gave OTP, PIN, BVN or password), investment (ponzi, double your money, crypto, forex), impersonation (pretended to be bank, relative, official, employer), link (clicked a link or installed an app), other.
sharedSecrets: true if they gave out an OTP, PIN, password or BVN, or clicked a link or installed an app.
Story: """${story.slice(0, 2000)}"""` }],
    { type: "object", properties: { scamType: { type: "string", enum: ["fake-seller", "otp", "investment", "impersonation", "link", "other"] }, amount: { type: "number" }, toAccount: { type: "string" }, toBank: { type: "string" }, sharedSecrets: { type: "boolean" }, summary: { type: "string" } }, required: ["scamType", "amount", "toAccount", "toBank", "sharedSecrets", "summary"] });
}
