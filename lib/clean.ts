import { SCAM_TYPES, type Details } from "./recover";

const str = (v: unknown, n = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : undefined);
export function clean(d: any): Details {
  const amount = typeof d?.amount === "number" && isFinite(d.amount) && d.amount > 0 && d.amount < 1e12 ? Math.round(d.amount * 100) / 100 : undefined;
  const at = typeof d?.at === "string" && !isNaN(Date.parse(d.at)) && Math.abs(Date.parse(d.at) - Date.now()) < 400 * 864e5 ? new Date(d.at).toISOString() : undefined;
  return { name: str(d?.name), phone: str(d?.phone, 30), email: str(d?.email, 80), bank: str(d?.bank, 40), account: str(d?.account, 20), amount, at,
    toBank: str(d?.toBank, 40), toAccount: str(d?.toAccount, 20), toName: str(d?.toName), session: str(d?.session, 40), knowsRecipient: d?.knowsRecipient === true,
    scamType: d?.scamType in SCAM_TYPES ? d.scamType : undefined, story: str(d?.story, 1500), sharedSecrets: d?.sharedSecrets === true };
}
