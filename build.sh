#!/usr/bin/env bash
# Rebuilds dist/index.html from the files in src/, in the order listed in build.manifest.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
grep -v '^#' build.manifest | awk 'NF{print $1}' | xargs cat > dist/index.html
echo "Built dist/index.html ($(wc -c < dist/index.html) bytes)"
