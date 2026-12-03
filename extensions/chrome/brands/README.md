# Deployment profiles

One JSON file per deployment, holding everything that differs between ibl.ai's
own extension and a client's. `IBL_BRAND` picks one:

```bash
IBL_BRAND=acme pnpm ext:build        # brands/acme.json  → extensions/chrome/dist
IBL_BRAND=./elsewhere/acme.json pnpm ext:build
pnpm ext:build                       # no profile = the ibl.ai build, which CI publishes
```

A profile build is determined **only** by its file: `.env.local` is ignored once
`IBL_BRAND` is set, so a `VITE_MENTOR_URL` left on the machine that runs a
client's release cannot retarget their packaged extension.

Every field but `mentorUrl` is optional and falls back to ibl.ai's own value, so
the two kinds of client are the same file at two lengths.

## A client who owns only the frontend

Their app, ibl.ai's platform. Sign-in, the agent and the chat socket stay on
`iblai.app`, so there is nothing else to say:

```json
{
  "mentorUrl": "https://os.acme.com",
  "name": "Acme Assistant",
  "description": "Chat with your Acme agents from a Chrome side panel.",
  "iconsDir": "acme/icons",
  "markSvg": "acme/mark.svg"
}
```

## A client who owns the whole platform

Add the hosts. `authUrl` and `lmsUrl` are **required** as soon as `platformDomain` is set,
and neither is derived from it: a guessed `login.<domain>` that does not exist breaks
sign-in with a blank window rather than an error anyone can read.

```json
{
  "mentorUrl": "https://assistant.acme.com",
  "name": "Acme Assistant",
  "platformDomain": "acme.com",
  "authUrl": "https://login.acme.com",
  "lmsUrl": "https://learn.acme.com",
  "apiBases": ["https://platform.acme.com/dm"],
  "completionsBase": "https://platform.acme.com"
}
```

Leave `apiBases` and `completionsBase` out and they are derived the way ibl.ai
spells them — `base.manager.<domain>`, `api.<domain>/dm`, `asgi.data.<domain>`.
That is a naming convention, not a platform guarantee: a self-hosted deployment
usually answers on one host, and three derived ones would strand the panel on
404s. Name them.

## Fields

| Field             | Default                   | Notes                                                                      |
| ----------------- | ------------------------- | -------------------------------------------------------------------------- |
| `mentorUrl`       | —                         | Required. The web app the panel frames.                                    |
| `name`            | `ibl.ai`                  | Replaces "ibl.ai" in every locale's name, description and toolbar tooltip. |
| `description`     | the shipped sentence      | A string for all locales, or `{ "en": …, "fr": … }`.                       |
| `platformDomain`  | `iblai.app`               | Bare domain. Requires `authUrl`.                                           |
| `authUrl`         | `https://login.iblai.app` | Sign-in host.                                                              |
| `lmsUrl`          | —                         | Your learning site. Required with `platformDomain`, never derived from it. |
| `apiBases`        | derived                   | REST bases, tried in order.                                                |
| `completionsBase` | derived                   | The streaming host; only ASGI can stream.                                  |
| `connectSrc`      | derived                   | CSP sources for the platform's hosts, replacing `https://*.<domain>`.      |
| `iconsDir`        | ibl.ai's                  | Must contain `icon-32.png` and `icon-128.png`.                             |
| `markSvg`         | the drawn wordmark        | Shown still on the loading screen.                                         |

What the build derives from them — the manifest's whole `content_security_policy`
and `host_permissions`, and each locale's branded strings — is in `src/brand.ts`;
a host that no `connectSrc` wildcard covers is added to `connect-src` by itself,
so there is nothing left to edit by hand.

## Handing it to a client

What a client has to decide and supply — the name and icons, who owns the Web
Store listing, how their people install it, and what Google's review costs in
time — is written for them in
[docs/client-chrome-extension.md](../../../docs/client-chrome-extension.md).
Send them that; this file is the build's side of it.

A client who owns their whole platform can build it themselves with the same
command the release runs:

```bash
node extensions/chrome/bin/ibl-panel.mjs build --profile ./acme.json --zip acme.zip
```

## Before a client's first build

`chrome.identity.getRedirectURL()` is `https://<extension-id>.chromiumapp.org/`
and **every branded extension has its own id**, so the `authUrl` host has to
allow-list that redirect URI before the build can sign anyone in. For a
frontend-only client that is a change on ibl.ai's auth app, not theirs — the one
step no profile can remove.
