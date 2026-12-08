#!/usr/bin/env bash
set -eo pipefail

report_root=${1:-runtime-report}
mkdir -p "$report_root"

run_engine() {
  local engine=$1 start=$SECONDS status=0
  RUNTIME_ENGINE="$engine" RUNTIME_REPORT_DIR="$report_root/$engine" \
    node scripts/check-web-runtime.cjs 2>&1 | sed -u "s/^/[$engine] /" | tee "$report_root/$engine.log" || status=$?
  printf '%s %d %ds\n' "$engine" "$status" "$((SECONDS-start))" > "$report_root/$engine.result" || return 1
  return "$status"
}

run_engine chromium &
chromium_pid=$!
run_engine webkit &
webkit_pid=$!
chromium_status=0
webkit_status=0
wait "$chromium_pid" || chromium_status=$?
wait "$webkit_pid" || webkit_status=$?
echo "Chromium status=$chromium_status; WebKit status=$webkit_status"

for engine in chromium webkit; do
  if [[ ! -s "$report_root/$engine.result" ]]; then
    echo "Missing browser result: $engine" >&2
    exit 1
  fi
  read -r name status elapsed < "$report_root/$engine.result"
  printf '%s result: exit=%s duration=%s\n' "$name" "$status" "$elapsed"
done
if [[ -n ${GITHUB_STEP_SUMMARY:-} ]]; then
  {
    printf '\n### Web browser runtime (%s, scope=%s)\n\n' "$report_root" "${WEB_RUNTIME_SCOPE:-full}"
    printf '| Engine | Exit status | Duration |\n| --- | ---: | ---: |\n'
    for engine in chromium webkit; do
      read -r name status elapsed < "$report_root/$engine.result"
      printf '| %s | %s | %s |\n' "$name" "$status" "$elapsed"
    done
  } >> "$GITHUB_STEP_SUMMARY"
fi
if [[ $chromium_status -ne 0 || $webkit_status -ne 0 ]]; then
  exit 1
fi
