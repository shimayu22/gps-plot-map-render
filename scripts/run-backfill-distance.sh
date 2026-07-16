#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${BACKFILL_PORT:-}"

if [[ -z "$PORT" ]]; then
  for candidate in 8798 8799 8800 8801 8802; do
    if ! lsof -i :"$candidate" >/dev/null 2>&1; then
      PORT="$candidate"
      break
    fi
  done
fi

PORT="${PORT:-8798}"
TARGET="${1:-}"

if [[ "$TARGET" != "--local" && "$TARGET" != "--remote" ]]; then
  echo "Usage: $0 --local|--remote" >&2
  exit 1
fi

cd "$ROOT_DIR"

npx wrangler dev -c wrangler.backfill.toml "$TARGET" --port "$PORT" --ip 127.0.0.1 &
WRANGLER_PID=$!

cleanup() {
  kill "$WRANGLER_PID" 2>/dev/null || true
  wait "$WRANGLER_PID" 2>/dev/null || true
}
trap cleanup EXIT

for _ in $(seq 1 60); do
  if curl -sf "http://127.0.0.1:${PORT}/" -o /tmp/gps-backfill-result.json; then
    cat /tmp/gps-backfill-result.json
    echo
    exit 0
  fi
  sleep 1
done

echo "バックフィル Worker の起動がタイムアウトしました" >&2
exit 1
