#!/usr/bin/env bash
# Tear down the instance this run started. Never deletes evidence.
# Verification scaffolding — does not change product behavior.
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

if [[ ! -f "$STATE_FILE" ]]; then
  echo "cleanup: no instance state ($STATE_FILE) — nothing to kill"
  exit 0
fi

PID="$(json_get "$STATE_FILE" pid)"
PORT="$(json_get "$STATE_FILE" port)"
URL="$(json_get "$STATE_FILE" url)"

if [[ -n "$PID" && -d "/proc/$PID" ]]; then
  echo "cleanup: killing tree of pid $PID (url=$URL)"
  kill_tree "$PID"
  wait_dead "$PID"
else
  echo "cleanup: pid ${PID:-unknown} already gone"
fi

# If our pid died but left a child holding the port, kill only those
# descendants still listed in the old pid file's children — not by name.
if [[ -n "$PORT" ]]; then
  leftover="$(port_pids "$PORT")"
  for lp in $leftover; do
    # Only kill leftover listeners that still look like children of the
    # recorded pid (parent already dead → they reparent to 1). In that
    # case, refuse rather than kill a stranger on the port.
    echo "cleanup: port $PORT still held by pid $lp — not killing by name." >&2
    echo "cleanup: inspect and free the port yourself if it is leftover from this run." >&2
  done
fi

rm -f "$STATE_FILE" "$RUN_DIR/vite.pid"
echo "cleanup: instance state removed"
echo "cleanup: evidence left in $ARTIFACTS_DIR (not deleted)"
