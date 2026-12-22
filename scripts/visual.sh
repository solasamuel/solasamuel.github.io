#!/bin/sh
# Runs the visual snapshot tests in the same Linux image CI uses, on x86-64
# like GitHub's runners. Pass --update-snapshots to write new baselines.
# Build the site first (npm run build).
set -e
IMAGE="mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199"
exec docker run --rm --platform linux/amd64 --ipc=host \
  -v "$(pwd)":/work -w /work \
  -v /work/node_modules \
  "$IMAGE" \
  sh -c "npm ci --ignore-scripts --no-audit --no-fund >/dev/null && npx playwright test --project=visual $*"
