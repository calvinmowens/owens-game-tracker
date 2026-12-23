# Shared paths for verify-owens-game-tracker helpers.
# Sourced by launch.sh, doctor.sh, cleanup.sh. Not executed directly.

_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$_SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$SKILL_DIR/../../.." && pwd)"
RUN_DIR="${VERIFY_RUN_DIR:-$SKILL_DIR/.run}"
STATE_FILE="$RUN_DIR/instance.json"
DEFAULT_PORT="${VERIFY_PORT:-5173}"
DEFAULT_HOST="127.0.0.1"
APP_TITLE="Owens Family Game Score Tracker"
ARTIFACTS_DIR="$SKILL_DIR/artifacts"

mkdir -p "$RUN_DIR"

json_get() {
  # json_get <file> <key> — tiny extractor, no jq required.
  local file="$1" key="$2"
  python3 - "$file" "$key" <<'PY'
import json, sys
path, key = sys.argv[1], sys.argv[2]
with open(path) as f:
    data = json.load(f)
val = data.get(key, "")
if val is None:
    val = ""
print(val)
PY
}

kill_tree() {
  # Kill a pid and every descendant. Never pkill by process name.
  local pid="$1"
  if [[ -z "$pid" || ! "$pid" =~ ^[0-9]+$ ]]; then
    return 0
  fi
  if [[ ! -d "/proc/$pid" ]]; then
    return 0
  fi
  local child
  for child in $(pgrep -P "$pid" 2>/dev/null || true); do
    kill_tree "$child"
  done
  kill "$pid" 2>/dev/null || true
}

wait_dead() {
  local pid="$1" i
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if [[ ! -d "/proc/$pid" ]]; then
      return 0
    fi
    sleep 0.2
  done
  kill -9 "$pid" 2>/dev/null || true
}

port_pids() {
  local port="$1"
  lsof -iTCP:"$port" -sTCP:LISTEN -n -P -t 2>/dev/null | sort -u || true
}

is_descendant_or_self() {
  local target="$1" ancestor="$2"
  local cur="$target"
  while [[ -n "$cur" && "$cur" != "1" ]]; do
    if [[ "$cur" == "$ancestor" ]]; then
      return 0
    fi
    cur="$(ps -o ppid= -p "$cur" 2>/dev/null | tr -d ' ' || true)"
  done
  return 1
}
