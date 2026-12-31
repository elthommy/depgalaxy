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

# label=disable: hosts that enforce SELinux would deny access to the mount
options=(--rm --init --ipc=host --security-opt label=disable -v "$PWD:/work" -w /work)

# The image runs as root. Rootless engines map that to the host user, but with
# regular docker the reports and screenshots would belong to root. `docker` can
# also be a podman wrapper, hence the version check.
if [[ $("$engine" --version) == Docker* ]]; then
    security=$("$engine" info --format '{{.SecurityOptions}}')
    if [[ $security != *rootless* ]]; then
        options+=(--user "$(id -u):$(id -g)" -e HOME=/tmp)
    fi
fi

npx vite build --mode e2e --outDir dist-e2e --logLevel warn
exec "$engine" run "${options[@]}" \
    "mcr.microsoft.com/playwright:v$version-noble" npx playwright test "$@"
