#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
xcrun simctl list devices available
printf '%s\n' 'Set SIMULATOR_ID to a test simulator UDID, then run scripts/take-screenshots.sh.' \
  'Open a screen with synthetic data and run npm run screenshots -- home.' \
  'See fastlane/screenshots/README.md for the remaining screens and language settings.'
