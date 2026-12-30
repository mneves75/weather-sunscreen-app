#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export EXPO_NO_TELEMETRY=1
case "${1:-check}" in
  install) npm ci --ignore-scripts --no-audit --no-fund ;;
  web) exec npm run web ;;
  check)
    npm run typecheck
    npm run test:ci
    ;;
  browser)
    npm run export:web
    npm run measure:web
    ;;
  *) echo 'Usage: ./init.sh [install|check|web|browser]' >&2; exit 2 ;;
esac
