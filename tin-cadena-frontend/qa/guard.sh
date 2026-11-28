#!/usr/bin/env bash
# Verifica que nadie modificó, borró ni agregó pruebas desde el último lock.
set -uo pipefail
cd "$(dirname "$0")"
[ -f tests.lock ] || { echo "✗ no existe qa/tests.lock"; exit 2; }
fail=0
shasum -a 256 -c tests.lock --quiet || fail=1
extra=$(comm -13 <(awk '{print $2}' tests.lock | sort) <(find e2e -type f -name '*.ts' | sort))
[ -n "$extra" ] && { echo "✗ pruebas nuevas sin aprobar:"; echo "$extra"; fail=1; }
grep -nE "test\.(skip|fixme|only)\(" e2e/*.ts | grep -v "isMobile\|project\|viewport" && { echo "✗ skip/only/fixme sospechoso"; fail=1; }
[ $fail -eq 0 ] && echo "✓ pruebas intactas ($(wc -l < tests.lock | tr -d ' ') archivos)" || echo "✗ GUARD FALLÓ: las pruebas fueron alteradas"
exit $fail
