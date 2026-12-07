# Testing an unreleased SDK against this app

The chat, the agent settings and most of the UI live in `@iblai/iblai-js`
(the `ibl-frontend` repo). This runs the app against a local checkout of it, so
a change can be tried here before it is merged and released.

Nothing in `package.json` or the lockfile changes: the built SDK is copied over
the installed one inside `node_modules`. There is no dev reference to strip
before committing, and `.husky/pre-commit` refuses one if a `yalc:`, `link:` or
`file:` reference ever does appear.

## One-time setup

```bash
# the SDK, wherever you keep it
git clone git@ibl_connection:iblai/ibl-frontend.git ../ibl-frontend
cd ../ibl-frontend && pnpm install

# first full build — slow (~10 min), and the heap flag is not optional:
# rollup runs out of memory on web-containers without it
NODE_OPTIONS=--max-old-space-size=8192 pnpm --filter "@iblai/iblai-js..." build

# point this app at it (.env.local is git-ignored)
echo 'IBL_SDK_PATH=../ibl-frontend' >> .env.local
```

## Copy the whole SDK, or nothing

`pnpm sdk:local` copies the built `dist` of **every** package that has one. A
package you have not rebuilt since you last pulled is therefore copied STALE,
over a newer published copy — and the app then fails to import whatever that
package has gained since, with

    Attempted import error: 'X' is not exported from '@iblai/web-utils'

Build the packages, not just the one you changed:

```bash
NODE_OPTIONS=--max-old-space-size=8192 pnpm --filter "@iblai/iblai-js..." build
```

Or `pnpm install --force` to put the published copies back and start again.

## Day to day

Two terminals:

```bash
pnpm sdk:watch    # rebuilds the SDK on save, copies it into node_modules
pnpm dev
```

Edit a file in the SDK, save, and the app reloads with it.

### When you change a type

`sdk:watch` deliberately does **not** rebuild type definitions — each pass costs
about 25 seconds and most edits do not need one. After adding a prop, an export
or a schema field:

```bash
cd ../ibl-frontend/packages/web-containers
STEP=dts-next pnpm exec rollup -c
cd - && pnpm sdk:local
```

Otherwise `tsc` keeps checking against the old shape.

## Commands

|                        |                                                                 |
| ---------------------- | --------------------------------------------------------------- |
| `pnpm sdk:local`       | copy the current SDK build in once                              |
| `pnpm sdk:watch`       | rebuild and copy on every save                                  |
| `pnpm sdk:status`      | `3.1.0+local` is your build; plain `3.1.0` is the published one |
| `pnpm install --force` | back to the published SDK                                       |

`+local` is appended to the **installed** copy's version inside `node_modules`.
Your own `package.json` keeps the published version — that is the point. It is
semver build metadata, so nothing resolves differently; it exists only so you
can tell which code you are running.

## The build steps

The SDK's rollup config is split, and `STEP` picks one:

| `STEP`                        | Builds                                    | Needed when    |
| ----------------------------- | ----------------------------------------- | -------------- |
| `esm`                         | the JavaScript the app runs               | any change     |
| `dts-next`                    | `dist/next/index.d.ts`, what `tsc` checks | a type changes |
| `cjs`, `dts-index`, `dts-sso` | other entry points                        | releases       |

Running every step takes about ten minutes; `esm` alone takes about seventy
seconds. That split is the whole reason this loop is usable.

## Things that will catch you out

- **Any `pnpm install` silently reverts it.** If a change you made stops
  appearing, check `pnpm sdk:status` first.
- **`web-utils` builds separately.** The chat hooks (`use-chat-v2.ts`,
  `use-advanced-chat.ts`) live there, so a web-containers-only rebuild leaves
  you testing stale chat code with nothing to say so:
  ```bash
  pnpm --filter @iblai/web-utils exec rollup -c
  ```
- **Never run `pnpm build` while `pnpm dev` is running.** They share `.next`,
  and the production build reads files the dev server is rewriting — the
  symptom is phantom "Cannot find module for page" errors for routes that
  plainly exist. `rm -rf .next` and rebuild.
- **Hard-reload the browser** after a sync; the old SDK bundle is cached.

## Why not yalc, or `npm link`

Both were tried here and both broke:

- **yalc** copies the package but drops `dist/esm/node_modules`, where rollup's
  `preserveModules` puts bundled dependencies — nothing named `node_modules`
  survives packing. The package half-loads and fails on an import.
- **`link:`** makes `node_modules/@iblai/iblai-js` a symlink. Webpack resolves
  it to its real path outside the project, which takes it out of
  `transpilePackages`, pulls in a second copy of React, and breaks every hook.

Copying the built `dist` over the installed copy avoids both, and because it
touches only `node_modules`, the working tree stays clean.

## If the two repos ever merge

None of this would be needed in a single workspace. This is the cost of the
split, and it is worth revisiting if it keeps costing time.
