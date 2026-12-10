#!/usr/bin/env bash
# Run after `npm run build`. Fails if the build didn't make the files the
# phone app needs to install and work offline:
#   public/sw.js              the service worker
#   public/workbox-<id>.js    the library sw.js loads
# Both are made by next-pwa during the build (they are not in Git).
#
# Usage: bash scripts/check-service-worker.sh [public-folder]
set -euo pipefail

dir="${1:-public}"
sw="$dir/sw.js"

fail() {
  # "::error::" shows the message on the pull request in GitHub.
  echo "::error::$1"
  exit 1
}

[ -s "$sw" ] || fail "The build made no $sw, so the app can't be installed or work offline on phones. next-pwa only runs in a webpack build: if Next.js was upgraded to 16, it builds with Turbopack and next-pwa is skipped."

workbox="$(grep -oE '\./workbox-[a-z0-9]+' "$sw" | head -n 1 || true)"
[ -n "$workbox" ] || fail "$sw doesn't load a workbox file, so it isn't the service worker next-pwa makes."
[ -s "$dir/${workbox#./}.js" ] || fail "$sw loads ${workbox#./}.js, but the build didn't make $dir/${workbox#./}.js."

echo "Service worker OK: $sw ($(wc -c < "$sw") bytes) and ${workbox#./}.js"
