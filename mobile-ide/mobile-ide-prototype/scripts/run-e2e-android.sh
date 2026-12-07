#!/usr/bin/env bash
# Run Detox Android E2E inside the android-emulator-runner script block.
#
# The emulator-runner's `script:` block is piped to sh line-by-line (each line
# is its own shell invocation), so multi-line control flow and `trap` cannot
# live in the workflow directly. This wrapper holds all of that.
set -euo pipefail

cd "$(dirname "$0")/.."

# Detox runs an android.debug build; the Debug variant fetches the JS bundle
# from Metro on launch, so Metro must be reachable before `detox test` starts.
# We start Metro in DEV mode because a debug RN app requests
# `?dev=true&minify=false` by default — serving a production bundle to a
# debug app crashes at startup. Metro log is saved into ./artifacts so the
# "detox-artifacts-android" CI step uploads it alongside screenshots.
mkdir -p artifacts
nohup npx expo start --port 8081 > artifacts/metro.log 2>&1 &
METRO_PID=$!
trap 'kill "$METRO_PID" 2>/dev/null || true; adb logcat -d > artifacts/logcat.txt 2>&1 || true' EXIT

for _ in $(seq 1 60); do
  if curl -sf http://localhost:8081/status | grep -q "packager-status:running"; then
    echo "Metro is up"
    break
  fi
  sleep 2
done

if ! curl -sf http://localhost:8081/status | grep -q "packager-status:running"; then
  echo "Metro did not come up within 120s; dumping log:"
  tail -200 artifacts/metro.log
  exit 1
fi

# A cold emulator image can raise "<system app> isn't responding" ANR dialogs
# (e.g. Google Messages) that take window focus from the app under test and
# fail every Detox action. Suppress system error dialogs for the run.
adb shell settings put global hide_error_dialogs 1

npm run test:e2e:android
