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
nohup npx expo start --port 8081 --no-dev --minify > /tmp/metro.log 2>&1 &
METRO_PID=$!
trap 'kill "$METRO_PID" 2>/dev/null || true' EXIT

for _ in $(seq 1 60); do
  if curl -sf http://localhost:8081/status | grep -q "packager-status:running"; then
    echo "Metro is up"
    break
  fi
  sleep 2
done

if ! curl -sf http://localhost:8081/status | grep -q "packager-status:running"; then
  echo "Metro did not come up within 120s; dumping log:"
  tail -200 /tmp/metro.log
  exit 1
fi

npm run test:e2e:android
