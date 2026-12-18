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
  kind text not null, details jsonb not null, done jsonb not null default '{}', resolved timestamptz);
create index if not exists cases_ws on cases (ws, created desc);
create table if not exists ai_log (at timestamptz not null default now(), ws text not null, what text not null, ok boolean not null, ms int not null);
create index if not exists ai_log_at on ai_log (at desc);
create table if not exists reports (id bigserial primary key, account text not null, bank text, kind text, amount numeric, ws text not null, iph text not null, case_id text, sample boolean not null default false, created timestamptz not null default now());
create unique index if not exists reports_one_per_ws on reports (account, ws);
create index if not exists reports_account on reports (account);
create index if not exists reports_iph on reports (iph, created desc);
create table if not exists requests (id text primary key, ws text not null, created timestamptz not null default now(), ref text not null, amount numeric not null, account text not null, bank text, name text, note text,
  status text not null default 'waiting', receipt text, receipt_result jsonb, paid_at timestamptz, decided_at timestamptz);
create index if not exists requests_ws on requests (ws, created desc);
`;

// The tables are made on first use. The database is reached through a pooler that hands each query to any free
// connection, so a session lock could be taken on one connection and never released on another. Instead: look first,
// and if anything is missing, create it in one transaction whose lock ends with it.
export function ready() {
  return (g.fhReady ??= (async () => {
    const [r] = (await pool.query("select to_regclass('checks') is not null and to_regclass('cases') is not null and to_regclass('ai_log') is not null and to_regclass('reports') is not null and to_regclass('requests') is not null as ok")).rows;
    if (r?.ok) return;
    await pool.query(`begin; select pg_advisory_xact_lock(424242); ${SCHEMA} commit;`);
  })().catch((e) => { g.fhReady = undefined; throw e; }));
}

export async function q<T = any>(sql: string, args: unknown[] = []): Promise<T[]> { await ready(); return (await pool.query(sql, args)).rows as T[]; }
