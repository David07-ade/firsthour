// The community warning list: account numbers that FirstHour users say they were scammed through.
// Anonymous, opt-in, one report per person per account, and a daily cap per person and per network.
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { q } from "./db";

export const nuban = (v: unknown) => (typeof v === "string" && /^\d{10}$/.test(v.replace(/\s/g, "")) ? v.replace(/\s/g, "") : null);

export async function networkId() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return createHash("sha256").update("firsthour-reports:" + ip).digest("hex").slice(0, 24); // the address itself is never stored
}

export type Lookup = { account: string; people: number; real: number; sample: number; last: string | null; kinds: Record<string, number>; banks: string[] };
export async function lookup(account: string): Promise<Lookup> {
  const [r] = await q<{ people: string; real: string; sample: string; last: string | null; kinds: Record<string, number> | null; banks: string[] | null }>(
    `select count(*) people, count(*) filter (where not sample) real, count(*) filter (where sample) sample, max(created) last,
       (select jsonb_object_agg(k, n) from (select coalesce(kind, 'other') k, count(*) n from reports where account = $1 group by 1) x) kinds,
       array_remove(array_agg(distinct bank), null) banks
     from reports where account = $1`, [account]);
  return { account, people: Number(r.people), real: Number(r.real), sample: Number(r.sample), last: r.last, kinds: r.kinds ?? {}, banks: r.banks ?? [] };
}
