#!/bin/sh
# The visual snapshot tests only, in the CI's Linux image (see linux.sh).
# Pass --update-snapshots=all to write new baselines.
exec sh "$(dirname "$0")/linux.sh" --project=visual "$@"
