#!/usr/bin/env bash
set -euo pipefail

TARGET_DIR=".agents/plugins/pstack"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

git clone --quiet --depth 1 --filter=blob:none --sparse https://github.com/cursor/plugins.git "$TMP_DIR/plugins"
git -C "$TMP_DIR/plugins" sparse-checkout set pstack
mkdir -p "$(dirname "$TARGET_DIR")"
rm -rf "$TARGET_DIR"
cp -a "$TMP_DIR/plugins/pstack" "$TARGET_DIR"
