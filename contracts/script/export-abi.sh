#!/usr/bin/env bash
# Build contracts and export v1 ABIs as TS modules for the web app (apps/web/src/abi/v1).
# Legacy v0 ABIs in apps/web/src/abi/*.ts stay until the web app migrates (#29).
set -euo pipefail
cd "$(dirname "$0")/.."
forge build "$@"
OUT=../apps/web/src/abi/v1
mkdir -p "$OUT"
for c in ProjectFactory MilestoneEscrow; do
  printf 'export const %sAbi = %s as const;\n' "$c" "$(jq '.abi' "out/$c.sol/$c.json")" > "$OUT/$c.ts"
  echo "exported $c"
done
