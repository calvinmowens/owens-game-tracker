#!/usr/bin/env bash
# Start a disposable demo-mode Vite instance for verification.
# Verification scaffolding — does not change product behavior.
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

PORT="${VERIFY_PORT:-$DEFAULT_PORT}"
HOST="${VERIFY_HOST:-$DEFAULT_HOST}"
LOG_FILE="$RUN_DIR/vite.log"
PID_FILE="$RUN_DIR/vite.pid"

if [[ -f "$STATE_FILE" ]]; then
  existing_pid="$(json_get "$STATE_FILE" pid || true)"
  if [[ -n "$existing_pid" && -d "/proc/$existing_pid" ]]; then
    echo "verify-owens-game-tracker: instance already running (pid $existing_pid)." >&2
    echo "Run scripts/doctor.sh, or scripts/cleanup.sh if this run started it." >&2
    exit 1
  fi
  rm -f "$STATE_FILE" "$PID_FILE"
fi

listeners="$(port_pids "$PORT")"
if [[ -n "$listeners" ]]; then
  echo "verify-owens-game-tracker: port $PORT is already in use by pid(s): $listeners" >&2
  echo "Pick another port: VERIFY_PORT=5174 $0" >&2
  echo "Do not double-drive a shared instance." >&2
  exit 1
fi

if [[ ! -d "$REPO_ROOT/node_modules" ]]; then
  echo "verify-owens-game-tracker: node_modules missing. From repo root: npm install" >&2
  exit 1
fi

: >"$LOG_FILE"

# Force demo mode even if the checkout has .env.local with Convex / password.
# Vite does not overwrite env vars already set in the process.
export VITE_CONVEX_URL=""
export VITE_APP_PASSWORD=""

cd "$REPO_ROOT"
# npm is the process we own; vite is its child. Cleanup kills this tree by pid.
setsid npm run dev -- --host "$HOST" --port "$PORT" --strictPort >>"$LOG_FILE" 2>&1 < /dev/null &
NPM_PID=$!
echo "$NPM_PID" >"$PID_FILE"

ready=0
for i in $(seq 1 50); do
  if [[ ! -d "/proc/$NPM_PID" ]]; then
    echo "verify-owens-game-tracker: vite exited during startup. Log:" >&2
    cat "$LOG_FILE" >&2
    rm -f "$PID_FILE"
    exit 1
  fi
  if grep -qE "Local:[[:space:]]+http://" "$LOG_FILE" 2>/dev/null; then
    if curl -fsS "http://${HOST}:${PORT}/" | grep -q "$APP_TITLE"; then
      ready=1
      break
    fi
  fi
  sleep 0.2
done

if [[ "$ready" -ne 1 ]]; then
  echo "verify-owens-game-tracker: timed out waiting for http://${HOST}:${PORT}/" >&2
  echo "Log:" >&2
  cat "$LOG_FILE" >&2
  kill_tree "$NPM_PID"
  wait_dead "$NPM_PID"
  rm -f "$PID_FILE"
  exit 1
fi

python3 - "$STATE_FILE" "$NPM_PID" "$HOST" "$PORT" "$LOG_FILE" "$REPO_ROOT" <<'PY'
import json, sys, time
path, pid, host, port, log, root = sys.argv[1:]
url = f"http://{host}:{port}/"
with open(path, "w") as f:
    json.dump({
        "pid": int(pid),
        "host": host,
        "port": int(port),
        "url": url,
        "log": log,
        "repo": root,
        "mode": "local-demo",
        "startedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "passwordGate": False,
        "convex": False,
    }, f, indent=2)
    f.write("\n")
print(url)
PY

echo "verify-owens-game-tracker: ready  pid=$NPM_PID  url=http://${HOST}:${PORT}/"
echo "Usable empty state: demo localStorage seed (games + Jenna/Calvin, zero scores)."
echo "Confirm with: scripts/doctor.sh && node scripts/drive.mjs doctor"
