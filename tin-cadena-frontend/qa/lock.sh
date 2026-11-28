#!/usr/bin/env bash
# Congela las pruebas: guarda el SHA-256 de cada archivo de qa/e2e y de la especificación.
# Solo debe ejecutarlo una persona (o el master tras revisar), nunca el agente que implementa.
set -euo pipefail
cd "$(dirname "$0")"
{ shasum -a 256 SPEC.md CONTRACT.md; find e2e -type f -name '*.ts' | sort | xargs shasum -a 256; } > tests.lock
echo "🔒 $(wc -l < tests.lock | tr -d ' ') archivos congelados en qa/tests.lock"
