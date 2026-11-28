#!/usr/bin/env bash
# Abre el tablero TDD en tmux: guard en bucle + suite de Playwright.
# Uso: qa/tdd.sh            (abre o reabre la sesión)
#      tmux attach -t tincadena-tdd
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
tmux kill-session -t tincadena-tdd 2>/dev/null || true
tmux new-session -d -s tincadena-tdd -n tdd -c "$ROOT" "while true; do clear; date '+%T'; bash qa/guard.sh; sleep 5; done"
tmux split-window -h -t tincadena-tdd:tdd -c "$ROOT" "bash qa/run.sh; exec bash"
tmux select-layout -t tincadena-tdd:tdd main-vertical
echo "tmux attach -t tincadena-tdd"
