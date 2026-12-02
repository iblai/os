#!/usr/bin/env sh
# Run an unreleased SDK build against this app.
#
#   pnpm sdk:local                 # uses IBL_SDK_PATH from .env.local
#   SDK=../my-sdk pnpm sdk:local   # or point at it directly
#
# Copies each package's built dist over the installed copy. node_modules only —
# package.json and the lockfile keep their published version, so there is no dev
# reference to strip before committing and the pre-commit guard stays quiet.
#
# Undo with: pnpm install --force
set -eu

# Each developer keeps their own checkout somewhere different, so the path is
# configuration, not a constant. `.env.local` is already git-ignored.
if [ -z "${SDK:-}" ] && [ -f .env.local ]; then
  SDK=$(grep -m1 '^IBL_SDK_PATH=' .env.local 2>/dev/null | cut -d= -f2- | tr -d '"'"'"'' || true)
fi
SDK="${SDK:-../ibl-frontend}"
[ -d "$SDK/packages" ] || {
  echo "sdk:local: no packages/ under $SDK"
  echo "sdk:local: set IBL_SDK_PATH in .env.local, or pass SDK=<path>"
  exit 1
}

copied=0
for pkg in web-utils data-layer web-containers mcp iblai-js; do
  src="$SDK/packages/$pkg/dist"
  [ -d "$src" ] || continue

  # Every installed copy of the package, wherever pnpm placed it. Hoisted and
  # nested copies both get the build, so the app cannot resolve a stale one.
  for dest in node_modules/.pnpm/@iblai+$pkg@*/node_modules/@iblai/$pkg; do
    [ -d "$dest" ] || continue
    rm -rf "$dest/dist"
    # -R, not a symlink: rollup's preserveModules puts bundled dependencies in
    # dist/esm/node_modules, and anything that packs the tree drops that name.
    cp -R "$src" "$dest/dist"
    # Stamp the installed version so `pnpm list` and a grep can tell this is a
    # working-tree build, not the release it claims to be. The app's own
    # package.json is untouched, so there is still nothing to undo.
    node -e '
      const fs = require("fs");
      const file = process.argv[1] + "/package.json";
      const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
      if (!pkg.version.endsWith("+local")) {
        pkg.version += "+local";
        fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
      }
    ' "$dest"

    copied=$((copied + 1))
    echo "sdk:local: $pkg -> $dest"
  done
done

[ "$copied" -gt 0 ] || { echo "sdk:local: nothing copied — is the SDK built?"; exit 1; }
echo ""
echo "sdk:local: $copied copies updated, versioned +local."
echo "sdk:local: check with  pnpm sdk:status"
echo "sdk:local: undo with   pnpm install --force"
