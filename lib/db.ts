import { Pool } from "pg";

const g = globalThis as unknown as { fhPool?: Pool; fhReady?: Promise<void> };
export const pool = g.fhPool ??= new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false }, max: 12, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 });

const SCHEMA = `
create table if not exists checks (
  id text primary key, ws text not null, created timestamptz not null default now(),
  source text not null, input text not null, ctx jsonb not null, result jsonb not null, ai jsonb not null default '{}',
  owner_token text unique not null, owner_answer text, owner_at timestamptz, note text);
create index if not exists checks_ws on checks (ws, created desc);
create table if not exists cases (
  id text primary key, ws text not null, created timestamptz not null default now(),
  kind text not null, details jsonb not null, done jsonb not null default '{}');
create index if not exists cases_ws on cases (ws, created desc);
create table if not exists ai_log (at timestamptz not null default now(), ws text not null, what text not null, ok boolean not null, ms int not null);
create index if not exists ai_log_at on ai_log (at desc);
`;

export function ready() {
  return (g.fhReady ??= (async () => {
    const c = await pool.connect();
    try { await c.query("select pg_advisory_lock(424242)"); await c.query(SCHEMA); } finally { await c.query("select pg_advisory_unlock(424242)").catch(() => {}); c.release(); }
  })().catch((e) => { g.fhReady = undefined; throw e; }));
}

export async function q<T = any>(sql: string, args: unknown[] = []): Promise<T[]> { await ready(); return (await pool.query(sql, args)).rows as T[]; }
