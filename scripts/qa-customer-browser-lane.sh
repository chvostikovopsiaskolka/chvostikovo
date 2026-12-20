mkdir -p "$QA_PROFILE_DIR"
qa_lane() {
  local lane="$1" ordinal="$2"
  shift 2
  if [[ "$QA_ENGINE_LANE" == "$lane" ]]; then
    "$@"
    echo "$ordinal" >> "$QA_PROFILE_DIR/passed"
  fi
}
