#!/usr/bin/env sh
# Edit the SDK, see it in the app — no second command.
#
#   pnpm sdk:watch
#
# Runs the SDK's own rollup watcher (which rebuilds only what changed) and
# copies each finished build into node_modules. Next.js then reloads, because
# it already transpiles these packages.
#
# Types are NOT rebuilt: they cost ~25s a pass and only matter when a prop or
# export changes. Run `pnpm sdk:local` after a `dts-next` build for those.
set -eu

if [ -z "${SDK:-}" ] && [ -f .env.local ]; then
  SDK=$(grep -m1 '^IBL_SDK_PATH=' .env.local 2>/dev/null | cut -d= -f2- | tr -d '"'\''' || true)
fi
SDK="${SDK:-../ibl-frontend}"
[ -d "$SDK/packages" ] || {
  echo "sdk:watch: no packages/ under $SDK"
  echo "sdk:watch: set IBL_SDK_PATH in .env.local, or pass SDK=<path>"
  exit 1
}

APP=$(pwd)
WATCHED="$SDK/packages/web-containers/dist/esm"

echo "sdk:watch: watching $SDK"
echo "sdk:watch: types are not rebuilt here — see the note in this script"
echo ""

# The rollup watcher owns the rebuild; this script only notices the result.
(
  cd "$SDK/packages/web-containers"
  NODE_OPTIONS=--max-old-space-size=8192 STEP=esm pnpm exec rollup -c -w
) &
ROLLUP=$!
trap 'kill "$ROLLUP" 2>/dev/null || true' EXIT INT TERM

# Polled rather than evented: fswatch and inotify are not installed on every
# machine, and a 2s poll costs nothing against a build measured in seconds.
STAMP=""
while kill -0 "$ROLLUP" 2>/dev/null; do
  sleep 2
  [ -d "$WATCHED" ] || continue
  CURRENT=$(find "$WATCHED" -type f -name '*.js' -newermt '-10 seconds' 2>/dev/null | wc -l | tr -d ' ')
  [ "$CURRENT" = "0" ] && continue
  NOW=$(date +%s)
  # One sync per burst: a rebuild writes hundreds of files.
  [ -n "$STAMP" ] && [ $((NOW - STAMP)) -lt 6 ] && continue
  STAMP=$NOW
  (cd "$APP" && SDK="$SDK" sh scripts/use-local-sdk.sh >/dev/null 2>&1) \
    && echo "sdk:watch: synced at $(date +%H:%M:%S)" \
    || echo "sdk:watch: sync failed"
done
