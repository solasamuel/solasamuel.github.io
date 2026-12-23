#!/bin/sh
# Runs the browser tests in the same Linux image CI uses, on x86-64 like
# GitHub's runners. Arguments go to `playwright test` unchanged, for example
# --project=visual or -g "home|about". Build the site first (npm run build).
set -e
# The linux/amd64 image of mcr.microsoft.com/playwright:v1.66.1-noble, pinned by
# its own digest. (CI pins the multi-platform digest of the same tag; pinning
# the single-platform one here avoids a Docker Desktop clash on Apple silicon
# when the arm64 variant is already stored under the multi-platform digest.)
IMAGE="mcr.microsoft.com/playwright@sha256:6e4815b5ff11cda4a541946976a4d75be8ad3aa034198628327e1e251067d79e"
exec docker run --rm --platform linux/amd64 --ipc=host \
  -v "$(pwd)":/work -w /work \
  -v /work/node_modules \
  "$IMAGE" \
  sh -c 'npm ci --ignore-scripts --no-audit --no-fund >/dev/null && exec npx playwright test "$@"' sh "$@"
