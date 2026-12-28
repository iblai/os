#!/usr/bin/env sh
# Pick the dev bundler, per machine.
#
#   pnpm dev                                      # Turbopack (default)
#   IBL_DEV_BUNDLER=webpack pnpm dev              # once
#   echo 'IBL_DEV_BUNDLER=webpack' >> .env.local  # for good, on this machine
#
# `next build` is always webpack, so the two can diverge: Turbopack has its own
# resolver and CJS interop, and `serverExternalPackages` already resolves
# differently under it. Switch back when chasing a bug dev shows and prod does
# not, or the reverse.
set -eu

# The shell wins, then .env.local (git-ignored), then the default. Last
# assignment in the file wins, the way dotenv resolves duplicates — appending
# the documented line to a copied .env.example must beat the blank one above it.
# An inline comment, CRLF or stray spacing must not turn into a value, or the
# check below refuses to start dev over a file dotenv itself reads fine.
if [ -z "${IBL_DEV_BUNDLER:-}" ] && [ -f .env.local ]; then
  IBL_DEV_BUNDLER=$(
    sed -n 's/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}IBL_DEV_BUNDLER=//p' .env.local 2>/dev/null |
      tail -n1 |
      tr -d '\r' |
      sed -e 's/[[:space:]]*#.*$//' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e 's/^["'"'"']//' -e 's/["'"'"']$//' ||
      true
  )
fi
BUNDLER="${IBL_DEV_BUNDLER:-turbopack}"

case "$BUNDLER" in
  turbopack) FLAG='--turbopack' ;;
  webpack) FLAG='' ;;
  *)
    echo "dev: IBL_DEV_BUNDLER is \"$BUNDLER\" — expected turbopack or webpack" >&2
    exit 1
    ;;
esac

# Polling lives in next.config.ts's webpack() hook, which Turbopack never calls,
# so a container that needs it would lose hot reload with no error.
if [ "$BUNDLER" = turbopack ] && [ "${USE_POLLING:-}" = 'true' ]; then
  echo "dev: USE_POLLING=true needs webpack's watcher — using webpack"
  BUNDLER=webpack
  FLAG=''
fi

echo "dev: $BUNDLER"
# Unquoted on purpose: empty must expand to no argument at all.
# shellcheck disable=SC2086
exec pnpm exec next dev $FLAG "$@"
