#!/usr/bin/env bash
# Builds and serves FirstHour on port 4330 for the tests.
set -euo pipefail; cd "$(dirname "$0")"; powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort 4330 -State Listen -EA SilentlyContinue | % { Stop-Process -Id \$_.OwningProcess -Force }" || true
mkdir -p .data; npx next build > .data/build.log 2>&1 || { tail -25 .data/build.log; exit 1; }
(npx next start -p 4330 > .data/start.log 2>&1 &); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:4330 && break; sleep 1; done; echo serving
