# ibl.ai — Chrome Side Panel Extension

> **This tree is being replaced by `@iblai/chrome-panel`**, which lives in
> `ibl-frontend/packages/chrome-panel` and is published to npm so a customer can
> build their own branded extension without this repository. Every file under
> `src/`, `public/`, `bin/` and `brand-build.ts` is **byte-identical** to that
> package's — a fix here must be made there too, or the two will drift. The copy
> exists only because this repo's release cannot depend on a package that is not
> published yet; once it is, this directory goes and the release workflow
> installs the package instead.

A Manifest V3 Chrome extension whose **side panel** is the platform's chat and
nothing else — no tabs, no settings row, nothing above it.

- The chat is the
  [`@iblai/agent-ai`](https://github.com/iblai/iblai-web-frontend/tree/main/packages/agent-ai)
  `<agent-ai>` web component (vendored, self-registers the element), in light
  theme. The active tab's text is fed to it as context.
- **Cowork** is a mode of that chat, not a second surface. It is the same pill as
  on the desktop app; here the driver is the extension's **service worker**, which
  reads the page — every frame of it and every open shadow root, so an embedded
  chat, editor or widget is seen too — as one numbered list of elements, decides
  what to do next — one action, or several when the page cannot change between
  them, such as the fields of one form — performs them one at a time, and repeats
  until it answers. The agent deciding all that is the platform agent the chat is
  already talking to: the worker publishes what it can do as that turn's client
  tools and runs the calls that come back, so there is no model or key
  configured here and nothing but the tool results leaves the browser.
- While a run is live the **tab itself says so**: a brand-coloured ring round
  the viewport, a bar naming the action as it happens with a **Stop** in it, and
  a ring on the element about to be clicked or typed into (`src/hud.ts`, painted
  by the injected functions at the end of `src/page-scripts.ts`). The driven tab
  also goes into a Chrome tab group named _ibl.ai_ for as long as the run lasts,
  so it stays marked in the tab strip when you switch away (`src/tab-group.ts`);
  a tab you have already grouped yourself is left exactly where it is.

  Three things about it are load-bearing, and each has a test that fails without
  it:

  - The overlay is **not part of the page**. It hangs off `<html>` rather than
    `<body>`, its controls live in a **closed** shadow root, and anything
    carrying `data-ibl-agent-overlay` is skipped by the page reader and seen
    through by the hit tests — so the model never reads it, never gets a picture
    with it in, and can never click its own Stop.
  - It **gets out of the way**: hidden outright for the capture the model sees,
    and stepped aside for a trusted click that would otherwise land on the bar.
  - It **takes itself down**. The worker beats on it every two seconds; if the
    beats stop — an MV3 worker can be killed mid-run — the page clears the
    overlay by itself within fifteen seconds. The same beat is what puts it back
    after a navigation.

## Build and load

The panel is a Vite + React app; `public/` is copied into the build verbatim.

```bash
pnpm install
pnpm ext:build          # → extensions/chrome/dist
pnpm ext:watch          # rebuild on change (there is no dev server for a packaged panel)
```

`ext:build` is `bin/ibl-panel.mjs`, the one front door for every deployment —
ibl.ai's release and a client's own build run the same command:

```bash
node extensions/chrome/bin/ibl-panel.mjs build --help
node extensions/chrome/bin/ibl-panel.mjs build --profile acme --out dist-acme --zip acme.zip
```

1. Open `chrome://extensions` → enable **Developer mode**.
2. **Load unpacked** → select `extensions/chrome/dist`.
3. Click the toolbar icon to open the side panel and sign in.

## Configuration

There is nothing to configure in the UI, and one file to configure at build
time: a **deployment profile**, which holds everything that differs between
ibl.ai's extension and a client's — the app it frames, the platform hosts, the
sign-in host, the name, the icons. `IBL_BRAND` picks one:

```bash
pnpm ext:build                   # no profile: the ibl.ai build, which CI publishes
IBL_BRAND=acme pnpm ext:build    # brands/acme.json
```

A client who owns only the frontend writes one key (`mentorUrl`) and inherits
every ibl.ai host; a client who owns the whole platform adds `platformDomain`
and `authUrl`. The full field list, both examples, and the one step no profile
can remove — allow-listing a branded extension's `chromiumapp.org` redirect URI
on the `authUrl` host — are in [brands/README.md](brands/README.md).

Everything the build derives from a profile lives in `src/brand.ts`: the
manifest's whole `content_security_policy` and `host_permissions`, and each
locale's branded strings. Nothing in `public/manifest.json` has to be edited by
hand any more — a host that no wildcard covers is added to `connect-src` by
itself, and the brand's name replaces "ibl.ai" in all four locales by
substitution, so a one-key profile still ships in every language.

For the dev loop there is also `.env.local` (copy `.env.example`):

- `VITE_MENTOR_URL` — the web app the panel loads in its iframe. Unset it and
  the build points at `https://os.ibl.ai`, which is what CI publishes; set it to
  `http://localhost:3000` to develop against `pnpm dev`. The value reaches the
  manifest's `frame-src`/`child-src` the same way a profile's does.
  **A profile build ignores this file entirely**, so a `VITE_MENTOR_URL` left on
  the machine that runs a client's release cannot retarget their extension.

The resolved profile reaches the panel and the service worker through the vite
configs' `define` of `__IBL_BRAND__`, read once in `src/settings.ts` as `BRAND`
and never re-resolved — the two are separate bundles, and a second resolution is
a second place for them to disagree about which deployment they are talking to.
`brand-build.ts` asserts the resolved host is in the built code, because a
`define` that silently stopped matching would produce a manifest naming the
client's host and code still calling ibl.ai.

- The model is not configured: the first run lists what the platform can use and
  picks one (`pickModel`: Claude Sonnet, then Opus, then GPT-5, then ibl.ai Pro,
  else the first), then caches it in `chrome.storage.local`. A model from a
  provider known to read images (Anthropic, OpenAI, Google) also gets a picture
  of the tab on every step; ibl.ai Pro, a router, runs on the text alone.

There is no allow list: the agent acts on whatever page is in the active tab.
Only `http` and `https` pages can be driven at all, because `chrome.scripting`
cannot inject anywhere else. The manifest's `connect-src` allows the
platform hosts the profile resolved to — `*.iblai.app` and `*.ibl.ai` for the
ibl.ai build.

Cowork is **on when the panel opens** — driving the tab is what the panel is
for, and there is no consent dialog to dismiss: Chrome asked at install time,
and the panel states what Cowork does to the tab under its own switch. Switch it
off and that is remembered; the pill's panel is also where you switch it back on.

What the agent can do: click (or double-click, to open what one click only
selects: a file in a list), type (never into password or payment fields — it
asks you to type those), select, scroll, open a URL, go back, read the page
again, wait. Controls inside iframes (Gmail's Chat, an embedded editor) and open
shadow roots are numbered like the page's own, and an action lands in the frame
its element lives in; anything a script made focusable (a custom dropdown's
choices) is listed too. The list holds at most 200 elements per frame, what is
on screen first, and says how many more are off screen, so a compose window or
a dialog opened over a long page is never what the cap leaves out. The page
text it reads is what is on screen too: a viewer or dialog over the page marks
what it covers out of reach, and that part is left out. When the agent's model reads images it can also click or type at a point of the
picture (below), for what it can see but the list does not hold. **Approvals** in the Cowork panel decides whether it checks with
you first: _Automatic_ (the default) acts without asking, _Ask Me_ raises an
approve/deny card before a submit, a payment, a send or a delete. Neither mode
lets it type into a password or payment field — that is refused outright, in the
page, and such a field's contents are never read back either. A run takes as
many steps as it needs and stops after 200 minutes — it says so, and that a
follow-up message ("continue") picks up where it left off, since the
conversation lasts as long as the panel stays open — and **Stop** aborts it at
any time. Closing the panel drops the port that keeps the worker alive, which
ends the run. What fails on the way is tried again: a page read twice, once the
page settles (never an action, which may have landed); a model call that fails,
five times over about a minute, through the AI SDK's own retry; and a call to a
tool that does not exist, or with input that is not JSON, goes back to the
model once to fix.

**The picture.** With a model that reads images, every page read also captures
the visible part of the tab (`chrome.tabs.captureVisibleTab`), draws each listed
element's number onto that image in the worker — nothing is added to the page,
so nothing flashes — scales it to the viewport's own size (at most 1568 px on
its longer edge, past which the model's API would resize it itself) and sends
that one picture with the next model call, the latest only, never kept in the
conversation. A point on it is a point of the tab: `click_at` and `type_at`
take x and y on the picture, look at what is there (the same confirmations
apply, by that element's name, and the same refusal to type into a password or
payment field, by the field that takes the focus) and click (twice, if asked)
or type through the DevTools protocol — which reaches a cross-origin iframe too. An element
that is not on screen, inside a cross-origin iframe or scrolled out of view,
stays in the list but gets no number on the picture. No picture is taken while
the tab is not in front or while a password or payment field is on the page.

**Real clicks.** The worker attaches Chrome's debugger to the tab for every run
and clicks and types through the DevTools protocol, so the page sees the events
a real mouse and keyboard send — menus that open on the press, editors that
ignore scripted input, anything that needs a user gesture. Chrome shows its "is
debugging this browser" bar on the tab for exactly that long: the worker
detaches when the run ends. Closing the bar or opening DevTools on the tab ends
the run with a message; so does a tab DevTools already holds. Before a real
click the element is scrolled into view without animation and the point is
checked in its own frame and in every frame above it: when something lies over
it (a sticky header, a banner, a backdrop on the page around an iframe), the
click goes to the element directly and the tool result says so. Elements inside
same-origin iframes get real clicks and typing too, placed through the frame
chain; cross-origin iframes keep the scripted click.

Every action is reported as it happens, the agent's own running commentary
alongside; typed text is never shown.

Language: the agent answers in the first of Chrome's **preferred languages**
(`chrome.i18n.getAcceptLanguages`, i.e. Accept-Language — `chrome://settings/languages`),
named in the system prompt, unless you write to it in another language. The
extension's own strings — the action log, the errors — come from `_locales/` and
follow the **browser UI language** instead, which is the one thing
`chrome.i18n.getMessage` resolves against.

## Files

```
panel.html                 Vite entry: the React panel + the vendored <agent-ai> script
vite.config.ts             the panel build (root is this directory)
vite.worker.config.ts      the service worker, built separately so it is ONE file
brand-build.ts             build-time: reads a profile, writes what it implies into dist/
brands/                    the deployment profiles, one JSON file each
tsconfig.json              extension-only typecheck (pnpm typecheck runs it too)
public/manifest.json       MV3 manifest (side_panel, action, permissions, CSP, i18n)
public/_locales/           en, es, fr, zh_CN — every key in all four
public/vendor/agent-ai.umd.js  vendored @iblai/agent-ai build
src/background.ts          the worker's entry point: listeners only
src/browse-worker.ts       the port protocol and the run (this is where the loop lives)
src/browse-bridge.ts       panel-side relay between the iframe and the worker port
src/browse-protocol.ts     the port message types, shared by both ends
src/App.tsx                the panel: the chat, behind a sign-in gate
src/mentor-chat.tsx        <agent-ai> + session install + context feed + bridge
src/settings.ts            the resolved brand, the hosts it implies, the cached model
src/brand.ts               the profile: its schema, its defaults, and what it generates
src/auth.ts                chrome.identity sign-in against the auth SPA
src/mentor-frame.ts        installs the session into the mentor iframe; context feed
src/page-scripts.ts        the functions injected into the tab (snapshot, act, settle)
src/tools.ts               the agent's tools: gating, confirmations, execution, the picture
src/badges.ts              the element numbers drawn onto the capture, in the worker
src/real-input.ts          real clicks and typing through chrome.debugger
src/secret-fields.ts       the autocomplete tokens never typed into nor read back
src/agent.ts               the model loop (Vercel AI SDK, OpenAI-compatible endpoint)
src/__tests__/             vitest, with a chrome.* stub
```

## Tests

```bash
pnpm exec vitest run extensions/chrome
pnpm typecheck
```

To run the panel against the app on your own machine, see
[TESTING-LOCALLY.md](TESTING-LOCALLY.md).

## How Cowork is driven here

The pill lives in the SDK's composer (`SdkChat`, `components/chat/sdk-chat.tsx`
in the app) and reads **Cowork** on every host — what changes in the panel is the
driver, not the name. On the desktop app it is the Tauri Cua Driver; here it is
this extension's service worker, and none of the Cua Driver's install or
OS-permission calls are made. `<agent-ai enablecowork>` puts `enable-cowork=true`
on the iframe URL, which is how `hooks/use-in-extension-panel.ts` knows it is in
the panel before anything renders; an older extension, which sets no flag, is
still detected over the `MENTOR:BROWSE_HELLO`/`MENTOR:BROWSE_READY` handshake.

In the panel Cowork starts on, and its switch lives in session storage
(`ibl_cowork_panel`, the SDK's): the iframe shares the site's localStorage with
the user's ordinary tabs, so nothing the panel does reaches the same app in a
plain tab.

**A panel turn is an ordinary mentor turn.** The platform agent on the other end
of the chat socket owns the loop, and this worker only executes: the tools it
can run are published to the agent as that turn's `client_tools`, and the agent
calls them one at a time (iblai-platform#2986). Nothing here talks to
`/v1/chat/completions` any more, so there is no model to pick, no key to have,
and no second place for the reply to come from:

    chat socket → client_tool_call frame → use-extension-client-tools.ts
                → postMessage → browse-bridge.ts → chrome.runtime port
                → browse-worker.ts (chrome.scripting) → back the same way,
                  and the result is POSTed to /v1/chat/tool-results

The agent reports its own calls, so the "Used N tools" rows are the socket's,
not this worker's — the worker's `log` frames have no reader on a client-tool
call. Confirmations do: with **Approvals** = Manual the worker asks before each
risky action, and `use-extension-client-tools.ts` raises that as the same
in-thread approve/deny card the rest of the chat uses
(`components/chat/code-permission-card.tsx`), answering back over the bridge.

Switching Cowork **off** withdraws the tools rather than intercepting the turn:
the agent is simply not offered them, which is the only thing that stops it
reaching the page.

The worker's own agent loop (`agent.ts`, `prompt.ts`, and the `run` port
message) is no longer reached from the panel. It is still there, and the
recorder still uses `createBrowserTools`; removing the loop is a separate
change.

## Release

Bump `public/manifest.json`'s `version` on `main`; the
`release-chrome-extension.yml` workflow installs, builds, zips and publishes to
the Chrome Web Store (needs the `CHROME_*` repo secrets — see the workflow
header). Its steps live in `reusable-release-chrome-extension.yml`,
parameterized by deployment; the caller is only the list of deployments, so
releasing a client's listing is one more job block plus their own four Web Store
secrets, never a copy of the steps. Every deployment ships the same manifest
version, so one bump covers all of them. CI has neither `.env.local` nor `IBL_BRAND`, so what it publishes always points
at `https://os.ibl.ai`; nothing about a local dev setup can leak into a release.
Publishing a client's branded build needs their own Web Store credentials and is
not wired into this workflow yet.

## Updating the agent component

Vendor from a **published release**, not a local build:

```bash
npm pack @iblai/agent-ai@<version>     # then: tar xzf, package/dist/index.umd.js
```

Copy it over `public/vendor/agent-ai.umd.js` (the directory is prettier-ignored
so it stays as published). A local `packages/agent-ai` build is how the panel
came to run an unreleased branch bundle for two weeks — it had behaviour no
release had, so the next person to vendor from npm would have broken the panel
(iblai-web-frontend#2257).

Then update `VENDORED_VERSION` and `VENDORED_SHA256` in
`scripts/agent-ai-vendor-copy.test.ts`, which pins the bytes to that release. Also copy it byte-for-byte to `e2e/fixtures/agent-ai.umd.js` (journey 89 serves that copy; `scripts/agent-ai-vendor-copy.test.ts` fails when they differ). Vendored: `@iblai/agent-ai` 2.15.1.
