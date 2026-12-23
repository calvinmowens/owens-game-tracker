#!/usr/bin/env bash
# Read-only: is this verification instance worth driving?
# Verification scaffolding — does not change product behavior.
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

fail() { echo "doctor FAIL: $*" >&2; exit 1; }
ok() { echo "doctor: $*"; }

if [[ ! -f "$STATE_FILE" ]]; then
  fail "no instance state at $STATE_FILE — run scripts/launch.sh first"
fi

PID="$(json_get "$STATE_FILE" pid)"
HOST="$(json_get "$STATE_FILE" host)"
PORT="$(json_get "$STATE_FILE" port)"
URL="$(json_get "$STATE_FILE" url)"
MODE="$(json_get "$STATE_FILE" mode)"
LOG="$(json_get "$STATE_FILE" log)"

[[ "$PID" =~ ^[0-9]+$ ]] || fail "invalid pid in state file"
[[ -d "/proc/$PID" ]] || fail "pid $PID is not running (stale state). Run scripts/cleanup.sh then scripts/launch.sh"

ok "process up  pid=$PID  $(tr '\0' ' ' < "/proc/$PID/cmdline" | head -c 120)"

listeners="$(port_pids "$PORT")"
if [[ -z "$listeners" ]]; then
  fail "nothing listening on :$PORT"
fi
owned=0
for lp in $listeners; do
  if is_descendant_or_self "$lp" "$PID" || [[ "$lp" == "$PID" ]]; then
    owned=1
  fi
done
if [[ "$owned" -ne 1 ]]; then
  fail "port $PORT is owned by pid(s) $listeners, not our tree $PID. Refuse to drive a shared instance."
fi
ok "port $PORT owned by our process tree"

body="$(mktemp)"
trap 'rm -f "$body"' EXIT
code="$(curl -sS -o "$body" -w "%{http_code}" "$URL" || true)"
[[ "$code" == "200" ]] || fail "GET $URL returned HTTP $code"
grep -q "$APP_TITLE" "$body" || fail "GET $URL body missing document title '$APP_TITLE'"
ok "HTTP 200  title present  url=$URL"

# Launch always forces demo mode. If the HTML/JS bundle was built with a
# password, that would only apply to `npm run preview` of dist/, not `npm run dev`.
ok "auth: password gate disabled (VITE_APP_PASSWORD empty at launch)"
ok "backend: $MODE (localStorage). Do not mutate Convex/prod from this instance."

if [[ -n "${VERIFY_LIVE_DOCTOR:-}" ]]; then
  echo "doctor: running live DOM check (Playwright)…"
  node "$_SCRIPT_DIR/drive.mjs" doctor --url "$URL"
fi

ok "instance is worth driving"
echo "url=$URL"
echo "pid=$PID"
echo "mode=$MODE"
echo "log=$LOG"
