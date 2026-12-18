// Small helpers for the API routes: the visitor's private workspace, ids, JSON replies and rate limits.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { q } from "./db";

export const id = (n = 10) => randomBytes(n).toString("base64url").replace(/[-_]/g, "x").slice(0, n + 4);

export async function workspace(): Promise<string> {
  const jar = await cookies();
  const have = jar.get("fh_ws")?.value;
  if (have && /^[A-Za-z0-9]{16,40}$/.test(have)) return have;
  const fresh = id(18).replace(/[^A-Za-z0-9]/g, "a");
  jar.set("fh_ws", fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return fresh;
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
export const fail = (message: string, status = 400) => json({ error: message }, status);

export async function body<T>(req: Request, max = 6_000_000): Promise<T | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > max) return null;
  try { const t = await req.text(); if (t.length > max) return null; return JSON.parse(t) as T; } catch { return null; }
}

// AI calls are free but limited, so each workspace gets a fair share and the whole site has a daily ceiling.
export async function aiAllowed(ws: string) {
  const [r] = await q<{ mine: string; all: string }>(`select count(*) filter (where ws = $1 and at > now() - interval '1 hour') mine, count(*) filter (where at > now() - interval '1 day') "all" from ai_log where at > now() - interval '1 day'`, [ws]);
  return Number(r.mine) < 40 && Number(r.all) < 1200;
}
export const aiLog = (ws: string, what: string, ok: boolean, ms: number) => q("insert into ai_log (ws, what, ok, ms) values ($1, $2, $3, $4)", [ws, what, ok, ms]).catch(() => {});
