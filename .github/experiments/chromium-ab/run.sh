#!/usr/bin/env bash
set -euo pipefail
export WEB_RUNTIME_SCOPE=full WEB_SITE=chvostikovo WEB_BASE_URL=http://127.0.0.1:9064
harness="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
stage="$(cd "$harness/../../.." && pwd)/benchmark-results"
mkdir -p "$stage/A" "$stage/B"
test "$(node -p "require('playwright/package.json').version")" = 1.56.1
# Place the generated runner next to the original for unchanged relative imports.
runner="$(pwd)/scripts/.chromium-ab-generated.cjs"
node "$harness/generate.cjs" scripts/check-web-runtime.cjs "$runner"
node --check "$runner"
python3 -m http.server 9064 --bind 127.0.0.1 --directory benchmark-site > "$stage/preview-${PHASE:?}.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; rm -f "$runner"' EXIT
for i in {1..20}; do curl -fsS "$WEB_BASE_URL/" >/dev/null 2>&1 && break; sleep .2; done
curl -fsS "$WEB_BASE_URL/" >/dev/null
run_engine() {
 local arm=$1 engine=$2 phase=$3 script=$4 start=$SECONDS rc=0
 RUNTIME_ENGINE="$engine" QA_CHROMIUM_EXPERIMENT_PART="$phase" RUNTIME_REPORT_DIR="$stage/$arm/$phase" \
   node --require "$harness/isolate.cjs" "$script" > "$stage/$arm/$phase.log" 2>&1 || rc=$?
 printf '%s %d %d\n' "$phase" "$rc" "$((SECONDS-start))" > "$stage/$arm/$phase.status"
 return "$rc"
}
case "${PHASE:?}" in
 whole) run_engine A chromium whole "$runner" ;;
 prefix|body) run_engine B chromium "$PHASE" "$runner" ;;
 webkit) run_engine A webkit webkit scripts/check-web-runtime.cjs ;;
 *) exit 2 ;;
esac
