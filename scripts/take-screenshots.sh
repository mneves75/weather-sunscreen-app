#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SIMULATOR_ID:?Set SIMULATOR_ID to the UDID of a test simulator}"
xcrun simctl list -j devices available | node -e '
  const devices = JSON.parse(require("node:fs").readFileSync(0)).devices;
  if (!Object.values(devices).flat().some(d => d.udid === process.env.SIMULATOR_ID)) {
    throw Error("Choose an available simulator");
  }
'
npm run ios:release -- --device "$SIMULATOR_ID"
echo "Use npm run screenshots for an iPhone or npm run screenshots:ipad for an iPad."
