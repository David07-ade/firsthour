#!/usr/bin/env bash
# Puts FirstHour online. Sends the database address and the Gemini key to Vercel as encrypted settings; they are never printed.
set -euo pipefail; cd "$(dirname "$0")"
db=$(grep '^DATABASE_URL=' .env.local | cut -d= -f2-); key=$(grep '^GEMINI_API_KEY=' .env.local | cut -d= -f2-)
[ -n "$db" ] && [ -n "$key" ] || { echo "DATABASE_URL or GEMINI_API_KEY is missing from .env.local"; exit 1; }
echo "1/4 project"; npx vercel project add firsthour >/dev/null 2>&1 || true
npx vercel link --yes --project firsthour >/dev/null 2>&1 || { echo "Couldn't link the firsthour project"; exit 1; }
echo "2/4 settings"; have=$(npx vercel env ls production 2>/dev/null || true)
echo "$have" | grep -q DATABASE_URL || printf '%s' "$db" | npx vercel env add DATABASE_URL --environment production --sensitive --yes >/dev/null 2>&1 || { echo "Couldn't save the database setting"; exit 1; }
echo "$have" | grep -q GEMINI_API_KEY || printf '%s' "$key" | npx vercel env add GEMINI_API_KEY --environment production --sensitive --yes >/dev/null 2>&1 || { echo "Couldn't save the Gemini setting"; exit 1; }
[ -f vercel.json ] || { echo "vercel.json is missing"; exit 1; }
echo "3/4 deploying, this takes a few minutes"; npx vercel deploy --prod --yes
echo "4/4 address"; for n in firsthour firsthour-ng firsthour-app; do npx vercel domains add $n.vercel.app firsthour >/dev/null 2>&1 && { echo "Live at https://$n.vercel.app"; break; }; done || true
