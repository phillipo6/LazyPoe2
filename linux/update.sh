#!/usr/bin/env bash
# Brings the newest upstream version into this branch, then checks that it works on Linux.
# Upstream's files are never changed here, so the merge itself has nothing to conflict with; but the
# README, which is our own: merge-attributes keeps it.
# Takes a branch (origin/beta) or a release (v0.3.46); .github/workflows/linux-update.yml gives it the latter.
set -euo pipefail
cd "$(dirname "$0")/.."

upstream=${1:-origin/main}

if [ -n "$(git status --porcelain)" ]; then
  echo "There are uncommitted changes: commit or stash them first." >&2
  exit 1
fi
if [[ $upstream =~ ^v[0-9] ]]; then
  git fetch --no-tags origin tag "$upstream"
else
  git fetch "${upstream%%/*}"
fi
git -c core.attributesFile="$PWD/linux/merge-attributes" -c merge.ours.driver=true merge --no-edit "$upstream"

changed=$(git diff --name-only "$upstream" -- . ':!linux' ':!README.md' ':!.github/workflows/linux-*.yml')
if [ -n "$changed" ]; then
  echo "These files outside linux/ differ from upstream's:" >&2
  echo "$changed" >&2
  exit 1
fi

node linux/sync.mjs
linux/models.sh
npm install --no-audit --no-fund
npx vue-tsc --noEmit
npx vite build --config linux/vite.config.ts
npx vitest run linux/web
# USERPROFILE: Windows has it, and the app sets it itself when it starts.
# Without the one test that ends on a broken "C:\..." path: here that is a mere file name.
if ! (cd linux && USERPROFILE="$HOME" PATH="$PWD/test-bin:$PATH" cargo test --workspace -- --skip settings::update_tests::anyone_with_a_trace_of_lazypoe2_keeps_the_full_view_and_is_not_new); then
  cat >&2 <<'HELP'

The merge is done, but the new version doesn't build or pass its tests on Linux yet.
"unresolved import" or "no method named": upstream uses a Windows call that has no stand-in.
Add it in linux/crates (see "When an update doesn't compile" in linux/README.md).
HELP
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Done. Left to commit:"
  git status --short
else
  echo "Done: up to date with $upstream."
fi
