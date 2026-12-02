# Running the extension against a local app

The panel iframes a web app. By default that is `https://os.ibl.ai`; this points
it at `pnpm dev` on your own machine instead, so a change to the app or to the
SDK can be tried in the real panel.

The platform behind it is **not** local: the agent, the chat socket and sign-in
are the deployed `iblai.app` ones, because a Cowork turn is an ordinary mentor
turn and the agent that drives the page runs there.

## Setup

```bash
# 1. the app the panel loads
echo 'VITE_MENTOR_URL=http://localhost:3000' > extensions/chrome/.env.local

# 2. build it — the origin is baked in, including the manifest's frame-src
pnpm ext:build

# 3. load it: chrome://extensions → Developer mode → Load unpacked
#    → extensions/chrome/dist
```

`.env.local` is git-ignored and CI has none, so a release always points at
`https://os.ibl.ai` — nothing about this setup can leak into one. A build for a
client's deployment is a profile rather than this file (`IBL_BRAND=<key>`, see
[brands/README.md](brands/README.md)), and a profile build ignores `.env.local`
outright.

Re-run `pnpm ext:build` after any change under `extensions/chrome/src`, then
press **Reload** on the extension card. Changing only the app needs neither:
the panel reloads the iframe with it.

## Running the app

```bash
pnpm dev                    # localhost:3000
```

If the SDK is what you are changing, build it over the installed copy first —
see [docs/local-sdk.md](../../docs/local-sdk.md):

```bash
pnpm sdk:local              # or: pnpm sdk:watch, in its own terminal
pnpm sdk:status             # should read ...+local
```

## Trying Cowork

Cowork needs the agent to allow it, so switch it on once per agent: **Edit
Agent → Settings → Capabilities → Enable Cowork**. The pill is disabled without
it and says why on hover.

1. Open any ordinary `http(s)` page — not `chrome://`, not the Web Store, which
   Chrome refuses to let any extension script.
2. Click the toolbar icon to open the panel, and sign in if asked.
3. Cowork is **on** when the panel opens. The pill's popover holds the switch
   and **Approvals**.
4. Ask for something on the page: _"What is on this page?"_, then
   _"Scroll to the bottom and tell me what the last section says."_

What should happen: the agent answers with the page's actual content, and the
tab shows a ring and a bar naming each action with a **Stop** in it.

With **Approvals = Ask Me**, a submit, payment, send or delete raises an
approve/deny card in the thread first.

## Checking it is the agent driving, not a loop here

The whole point of the current wiring is that the extension runs no agent of its
own. Three places show it:

- **The app's chat socket** (DevTools on the iframe → Network → WS): the turn's
  payload carries a `client_tools` array naming `browser_click`, `browser_type`
  and the rest, and the reply arrives as `client_tool_call` frames.
- **`POST /v1/chat/tool-results`** on the DM, once per call — the result goes
  over HTTPS, not back up the socket, because the server does not read the
  socket during a turn.
- **No request to `/v1/chat/completions`** from the service worker
  (`chrome://extensions` → the extension's **service worker** link → Network).
  One appearing there means something still takes the old path.

## When it does not work

| What you see                             | Why                                                                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel is blank                           | `VITE_MENTOR_URL` was changed without re-running `pnpm ext:build`: the origin is baked into the manifest's `frame-src`, so the iframe is blocked by CSP.                                    |
| Cowork pill disabled                     | The agent's **Enable Cowork** is off, the agent cannot call tools at all, or you are signed out. The hover text says which.                                                                 |
| Agent answers but never touches the page | The turn carried no browser tools. Check the socket payload's `client_tools`: an empty one means the panel had not answered `MENTOR:TOOL_LIST` yet (send again), or Cowork is switched off. |
| "did not answer in time"                 | The worker took longer than the agent waits (300s) — usually a confirmation nobody answered.                                                                                                |
| Sign-in loops                            | The app and the extension must name the same platform: `NEXT_PUBLIC_AUTH_URL` in the app's `.env.local` and `AUTH_URL` in `src/auth.ts` are both `https://login.iblai.app`.                 |
