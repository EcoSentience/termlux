#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

TARGETS=(
  src
  static
  README.md
  CONTRIBUTING.md
  SECURITY.md
  PRIVACY.md
  package.json
  vite.config.ts
  svelte.config.js
  tsconfig.json
)

PATTERNS=(
  "Sam Console"
  "\\bSam\\b"
  "mycelium"
  "EcoSentience"
  "100\\.65\\.74\\.20"
  "sam@"
  "CRON-GUIDELINES\\.md"
  "STRATEGIC-PLAN-"
  "ZAI-GUIDE\\.md"
  "field-notes"
  "funding"
  "weekly-blog"
)

if ! command -v rg >/dev/null 2>&1; then
  echo "privacy-scan: ripgrep (rg) is required" >&2
  exit 2
fi

failed=0
for pattern in "${PATTERNS[@]}"; do
  if rg --hidden --no-ignore -n -S -i --glob '!package-lock.json' --glob '!.git/**' --glob '!node_modules/**' -- "$pattern" "${TARGETS[@]}"; then
    echo "privacy-scan: matched forbidden pattern: $pattern" >&2
    failed=1
  fi
done

if [[ "$failed" -ne 0 ]]; then
  echo "privacy-scan: FAILED" >&2
  exit 1
fi

echo "privacy-scan: OK"
