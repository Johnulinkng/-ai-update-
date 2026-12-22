#!/usr/bin/env bash
set -euo pipefail
: > retry.tmp
warn() {
  echo "::warning::$1"
  echo "- $1" >> retry.tmp
}
if [[ "$RETRY" != true || "$DAILY" == true || "$MONTHLY" == true ]]; then
  node scripts/refresh-benchmarks.mjs || warn "Benchmark refresh unavailable. Retained previous snapshot."
fi
if [[ "$DAILY" == true || "$MONTHLY" == true ]]; then
  if bash scripts/start-editor.sh; then
    if [[ "$DAILY" == true ]]; then
      python3 scripts/discover.py &
      discovery=$!
      python3 scripts/scan-models.py > scan.tmp || warn "Model discovery failed."
      wait "$discovery" || warn "Feed discovery failed."
      python3 -u scripts/cloud.py daily || warn "Some daily editions remain missing."
    fi
    if [[ "$MONTHLY" == true ]]; then
      python3 -u scripts/cloud.py monthly || warn "Monthly review is incomplete."
    fi
  else
    warn "Inference service failed. No substitute articles generated."
  fi
fi
