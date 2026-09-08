#!/bin/bash
# Mirror packages/cursor-plugin/ to the public plugin repo Cursor's marketplace
# reviews. The monorepo is private and must stay that way, so this publishes a
# snapshot of this directory — never the monorepo's history.
#
#   ./scripts/publish.sh                 # dry run: show what would change
#   ./scripts/publish.sh --push          # commit and push the snapshot
#   TARGET_REPO=... ./scripts/publish.sh --push
#
# Marketplace submissions point at the PUBLIC repo URL, not this path.

set -euo pipefail

TARGET_REPO="${TARGET_REPO:-https://github.com/tormine/oneshot-cursor-plugin.git}"
TARGET_BRANCH="${TARGET_BRANCH:-main}"
PUSH=false
[ "${1:-}" = "--push" ] && PUSH=true

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$SRC"

# Fail closed: never mirror a tree the marketplace validator would reject.
echo "==> Validating plugin layout"
node scripts/validate.mjs

SRC_SHA="$(git -C "$SRC" rev-parse --short HEAD)"
# --porcelain, not `diff --quiet`: an untracked new skill is exactly the kind of
# change that must not be published from a commit that does not contain it.
if [ -n "$(git -C "$SRC" status --porcelain -- "$SRC")" ]; then
    echo "!! packages/cursor-plugin has uncommitted changes."
    echo "   Commit them first so the published snapshot maps to a real commit."
    exit 1
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "==> Cloning $TARGET_REPO"
if ! git clone --quiet --depth 1 --branch "$TARGET_BRANCH" "$TARGET_REPO" "$WORK/repo" 2>/dev/null; then
    echo "   Branch $TARGET_BRANCH not found — starting an empty tree"
    git init --quiet -b "$TARGET_BRANCH" "$WORK/repo"
    git -C "$WORK/repo" remote add origin "$TARGET_REPO"
fi

# --delete so a file removed here is removed there; the plugin tree is the
# source of truth, and a stale skill left behind would still load in Cursor.
echo "==> Syncing tree"
rsync -a --delete \
    --exclude '.git/' \
    --exclude 'node_modules/' \
    "$SRC"/ "$WORK/repo"/

cd "$WORK/repo"
if git diff --quiet && [ -z "$(git status --porcelain)" ]; then
    echo "==> Public repo already matches this tree. Nothing to publish."
    exit 0
fi

git add -A
echo ""
echo "==> Changes to publish:"
git -c color.status=always status --short
echo ""

if [ "$PUSH" != true ]; then
    echo "Dry run. Re-run with --push to publish."
    exit 0
fi

git -c user.name="${GIT_AUTHOR_NAME:-$(git -C "$SRC" config user.name)}" \
    -c user.email="${GIT_AUTHOR_EMAIL:-$(git -C "$SRC" config user.email)}" \
    commit --quiet -m "Publish cursor plugin snapshot (oneshot@${SRC_SHA})"
git push --quiet origin "$TARGET_BRANCH"

echo "==> Published to $TARGET_REPO ($TARGET_BRANCH)"
echo "    Submit that URL at https://cursor.com/marketplace/publish"
