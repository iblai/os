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
if [ -z "${IBL_DEV_BUNDLER:-}" ] && [ -f .env.local ]; then
  IBL_DEV_BUNDLER=$(grep '^IBL_DEV_BUNDLER=' .env.local 2>/dev/null | tail -n1 | cut -d= -f2- | tr -d '"'"'"'' || true)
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

echo "dev: $BUNDLER"
# Unquoted on purpose: empty must expand to no argument at all.
# shellcheck disable=SC2086
exec pnpm exec next dev $FLAG "$@"
