#!/usr/bin/env bash
set -euo pipefail

revision=${1:?Expected the build commit}
main=${2:?Expected the current main commit}
# Keep these Git pathspecs in sync with the sandbox-image workflow's push paths.
paths=(daemon shared core/sandbox-image .github/workflows/sandbox-image.yml .github/scripts/check-sandbox-revision.sh)

if ! git merge-base --is-ancestor "$revision" "$main"; then
  echo "::error::The sandbox build commit is no longer on main."
  exit 1
fi

newer=$(git log -1 --full-history --diff-merges=first-parent --format=%H "$revision..$main" -- "${paths[@]}")
if [[ -n "$newer" ]]; then
  echo "::error::Sandbox inputs changed after the build commit ($newer). Publish from the newer revision."
  exit 1
fi
