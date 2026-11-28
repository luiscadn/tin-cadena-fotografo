#!/usr/bin/env bash
# Corre la suite solo si el guard pasa, y resume por requisito de SPEC.md.
set -uo pipefail
cd "$(dirname "$0")/.."
bash qa/guard.sh || exit 1
rm -f qa/report/results.json
npx playwright test "$@"
code=$?
node qa/summary.mjs || true
exit $code
