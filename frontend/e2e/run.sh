#!/usr/bin/env bash
# Run the UI tests in the official Playwright image, so that browser and fonts
# (hence screenshots) are the same on every machine. The image tag follows the
# installed @playwright/test. Arguments go to `playwright test`, e.g.
# --update-snapshots.
set -euo pipefail

cd "$(dirname "$0")/.."

engine=$(command -v docker || command -v podman) || {
    echo "the UI tests need docker or podman" >&2
    exit 1
}
version=$(node -p "require('@playwright/test/package.json').version")

npx vite build --mode e2e --outDir dist-e2e --logLevel warn
# label=disable: hosts that enforce SELinux would deny access to the mount
exec "$engine" run --rm --init --ipc=host --security-opt label=disable \
    -v "$PWD:/work" -w /work \
    "mcr.microsoft.com/playwright:v$version-noble" npx playwright test "$@"
