#!/usr/bin/env bash
# Builds store-ready packages into ./dist (requires: zip)
set -euo pipefail
cd "$(dirname "$0")"
VER=$(grep -m1 '"version"' manifest.json | sed -E 's/.*"([0-9.]+)".*/\1/')
RUNTIME="_locales background.js content editor fonts icons/icon.svg icons/icon16.png icons/icon32.png icons/icon48.png icons/icon128.png popup utils"
rm -rf dist && mkdir -p dist/chromium dist/firefox
mkdir -p dist/chromium/icons dist/firefox/icons
for d in $RUNTIME; do
  case "$d" in icons/*) cp "$d" dist/chromium/icons/; cp "$d" dist/firefox/icons/;; *) cp -r "$d" dist/chromium/; cp -r "$d" dist/firefox/;; esac
done
cp manifest.json dist/chromium/manifest.json
cp manifest-firefox.json dist/firefox/manifest.json
(cd dist/chromium && zip -qr "../iShot-chromium-edge-chrome-v$VER.zip" .)
(cd dist/firefox && zip -qr "../iShot-firefox-v$VER.zip" .)
echo "Built v$VER -> dist/"
