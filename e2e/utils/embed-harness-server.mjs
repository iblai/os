#!/usr/bin/env node
/**
 * Minimal static server for the second-origin embed test harness.
 *
 * Serves exactly one static HTML page on `127.0.0.1:4599` — a different
 * origin from the mentor app (`MENTOR_NEXTJS_HOST`, typically
 * `localhost:3005`) — that iframes a URL passed via `?src=<url>`. This lets
 * embed specs exercise a REAL cross-origin iframe embed (the shape a
 * customer's website actually presents) instead of only same-origin
 * `?embed=true` navigation.
 *
 * Built for issue #2586 (SDK Chat migration, Stage 1 Tier 1) to un-skip the
 * EMBED_URL-gated tests in journey 13 when no external EMBED_URL is
 * configured. Kept deliberately generic (arbitrary `?src=`, no app-specific
 * assumptions) so issue #2590's origin-allowlist security work can reuse it
 * unchanged — e.g. to assert behavior when the EMBEDDING origin is NOT on an
 * allowlist, by pointing `?src=` at the same mentor app from a still
 * different disallowed origin.
 *
 * Usage: registered as a Playwright `webServer` entry in
 * `e2e/playwright.config.ts` (`node e2e/utils/embed-harness-server.mjs`).
 * Not gated on `MENTOR_NEXTJS_HOST` — it always starts, independent of
 * whether the app itself is dev-served or already running.
 *
 * `/real-snippet` (issue #2586, journey 82): a SECOND, generic page shape —
 * a fake "customer page" that has the REAL generated embed snippet (the
 * literal `<script>` block `getEmbedCode()` produces, injecting its own
 * floating-bubble launcher + iframe) dropped verbatim into its body, instead
 * of a synthetic `<iframe src>`. This is the actual shape a customer site
 * presents (self-injecting widget script, not a bare iframe), so it is kept
 * as a parallel, opt-in code path rather than folded into the `?src=`
 * handler above — `?src=` behaviour is untouched. The snippet text itself
 * can be large and contain characters unsafe for a query string, so it is
 * POSTed once and served back by an id rather than passed inline:
 *   1. `POST /real-snippet` with JSON `{ snippet: string }` -> `{ id }`
 *   2. `GET /real-snippet?id=<id>` -> a full HTML host page with that
 *      snippet injected into the body, alongside a decoy page composer
 *      (`#customer-page-composer`) so specs can assert the launcher never
 *      overlaps real page content.
 * Generic by design (arbitrary snippet text, no mentor-app assumptions) so
 * issue #2590's origin-allowlist work can reuse it unchanged.
 *
 * `?sandbox=<tokens>` next to `?src=` (issue #2680) puts that `sandbox`
 * attribute on the iframe, the way a customer page or an LMS wrapper that
 * sandboxes its frames does. `/frames` is the same thing for a person: one
 * page to pick the kind of frame from and try the app in it.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.EMBED_HARNESS_PORT) || 4599;
const HOST = '127.0.0.1';

const HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>E2E Embed Harness</title>
  </head>
  <body style="margin:0">
    <script>
      var params = new URLSearchParams(window.location.search);
      var src = params.get('src');
      if (src) {
        var iframe = document.createElement('iframe');
        iframe.id = 'embed-harness-iframe';
        iframe.src = src;
        iframe.style.cssText = 'width:100vw;height:100vh;border:0;display:block';
        iframe.setAttribute('allow', 'clipboard-write; microphone; camera');
        if (params.has('sandbox')) iframe.setAttribute('sandbox', params.get('sandbox'));
        document.body.appendChild(iframe);
      } else {
        document.body.textContent = 'embed harness: pass ?src=<url> to iframe a page';
      }
    </script>
  </body>
</html>`;

/**
 * `/agent-ai` (issue #2680): a customer page that loads the VENDORED
 * `<agent-ai>` web component bundle (`@iblai/agent-ai`, shipped inside the
 * Chrome extension) and renders its launcher against the app under test.
 * Query params become the element's attributes: `mentorurl`, `tenant`,
 * `mentor`; `authrelyonhost=1` makes the element take its session from the
 * host page's localStorage instead of redirecting to the login page. The bundle is served from `/vendor/agent-ai.umd.js`, read
 * from `e2e/fixtures/agent-ai.umd.js` (a byte-identical copy of the extension's
 * vendored file, pinned by `scripts/agent-ai-vendor-copy.test.ts`), because the
 * CI e2e image carries no `extensions/` folder. `EMBED_HARNESS_AGENT_AI_BUNDLE`
 * points it at another build, e.g. an SDK checkout's
 * `packages/agent-ai/dist/index.umd.js`; `?downloads=off` serves it as it was
 * before `allow-downloads` joined its sandbox, which launchers pinned to an
 * older release still are.
 */
export const AGENT_AI_BUNDLE =
  process.env.EMBED_HARNESS_AGENT_AI_BUNDLE ||
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../fixtures/agent-ai.umd.js',
  );

function agentAiPageHtml() {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Customer Page (agent-ai launcher)</title>
  </head>
  <body style="margin:0;font-family:sans-serif">
    <main style="padding:24px"><h1>Acme Customer Site</h1></main>
    <script src="/vendor/agent-ai.umd.js"></script>
    <script>
      var params = new URLSearchParams(window.location.search);
      var el = document.createElement('agent-ai');
      el.style.cssText = 'display:block;width:100vw;height:80vh';
      ['mentorurl', 'tenant', 'mentor'].forEach(function (k) {
        if (params.get(k)) el.setAttribute(k, params.get(k));
      });
      if (params.get('authrelyonhost')) el.setAttribute('authrelyonhost', '');
      if (params.get('enablecowork')) el.setAttribute('enablecowork', '');
      if (params.get('showuserprofile'))
        el.setAttribute('showuserprofile', '');
      if (params.get('extraparams'))
        el.setAttribute('extraparams', params.get('extraparams'));
      document.body.appendChild(el);
    </script>
  </body>
</html>`;
}

const SANDBOX_BASE = 'allow-scripts allow-same-origin allow-forms';

/**
 * The frames a download has to survive (issue #2680). `wrapper` puts the
 * sandbox on a frame in between and frames the app without one, as an LMS
 * wrapper does: sandbox flags are inherited.
 */
export const FRAME_SETUPS = [
  {
    id: 'plain',
    label: 'Plain frame (no sandbox)',
    expect:
      'The file is saved in the frame, in every browser. No window opens.',
  },
  {
    id: 'launcher',
    label: 'Our launcher (sandbox with allow-downloads)',
    sandbox: `${SANDBOX_BASE} allow-popups allow-popups-to-escape-sandbox allow-downloads`,
    expect:
      'The file is saved. Chrome and Edge save it in the frame; Firefox and Safari save it through a small window that closes on its own.',
  },
  {
    id: 'agent-ai',
    label: 'Our launcher, as agent-ai builds it',
    launcher: true,
    expect:
      'The file is saved. Chrome and Edge save it in the frame; Firefox and Safari save it through a small window that closes on its own.',
  },
  {
    id: 'agent-ai-before-downloads',
    label: 'Our launcher before October 2026 (no allow-downloads)',
    launcher: true,
    withoutDownloads: true,
    expect:
      'The file is saved through a small window that closes on its own, in every browser.',
  },
  {
    id: 'no-downloads',
    label: 'Downloads blocked, new windows allowed',
    sandbox: `${SANDBOX_BASE} allow-popups allow-popups-to-escape-sandbox`,
    expect:
      'The file is saved through a small window that closes on its own, in every browser.',
  },
  {
    id: 'wrapper',
    label: 'Downloads blocked by a wrapper frame (LMS style)',
    sandbox: `${SANDBOX_BASE} allow-popups allow-popups-to-escape-sandbox`,
    wrapper: true,
    expect:
      'The file is saved through a small window that closes on its own, in every browser.',
  },
  {
    id: 'windows-sandboxed',
    label: 'Downloads blocked, new windows stay sandboxed',
    sandbox: `${SANDBOX_BASE} allow-popups`,
    expect:
      'Nothing can be saved, and no browser reports an export. Chrome and Edge say downloads are blocked on this page; Firefox and Safari ask you to check that your file was saved.',
  },
  {
    id: 'nothing',
    label: 'Downloads and new windows blocked',
    sandbox: SANDBOX_BASE,
    expect:
      'Nothing can be saved, and no browser reports an export. Chrome and Edge say downloads are blocked on this page; Firefox and Safari ask you to check that your file was saved.',
  },
];

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

function framesPageHtml() {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Framed App Test Page</title>
    <style>
      body { margin: 0; font: 14px system-ui, sans-serif; color: #1f2937; display: flex; flex-direction: column; height: 100vh; }
      form { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; padding: 12px 16px; border-bottom: 1px solid #e5e7eb; background: #f9fafb; }
      label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
      input, select, button { font: inherit; height: 36px; padding: 0 10px; border: 1px solid #d1d5db; border-radius: 6px; box-sizing: border-box; }
      input { width: 460px; max-width: 80vw; }
      button { background: #2563eb; color: #fff; border-color: #2563eb; cursor: pointer; }
      #about { padding: 8px 16px; border-bottom: 1px solid #e5e7eb; }
      #about code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; }
      #stage { flex: 1; min-height: 0; }
      #stage iframe { width: 100%; height: 100%; border: 0; display: block; }
    </style>
  </head>
  <body>
    <form id="controls">
      <label>App Address
        <input id="src" name="src" placeholder="http://localhost:3000/platform/<organization>/<agent>?embed=true" />
      </label>
      <label>Frame
        <select id="setup" name="setup">
          ${FRAME_SETUPS.map((s) => `<option value="${s.id}">${escapeAttr(s.label)}</option>`).join('')}
        </select>
      </label>
      <button type="submit">Load</button>
    </form>
    <div id="about"></div>
    <div id="stage"></div>
    <script>
      var SETUPS = ${JSON.stringify(FRAME_SETUPS)};
      var params = new URLSearchParams(window.location.search);
      var src = params.get('src') || '';
      var setup = SETUPS.find(function (s) { return s.id === params.get('setup'); }) || SETUPS[0];
      document.getElementById('src').value = src;
      document.getElementById('setup').value = setup.id;
      document.getElementById('setup').onchange = function () { document.getElementById('controls').submit(); };
      var about = document.getElementById('about');
      var attr = document.createElement('code');
      attr.textContent = setup.sandbox
        ? (setup.wrapper ? 'wrapper frame: ' : '') + 'sandbox="' + setup.sandbox + '"'
        : 'no sandbox attribute';
      about.append(attr, ' Expected on Export: ' + setup.expect);
      var agent = new RegExp('/platform/([^/?#]+)/([^/?#]+)').exec(src);
      if (src && setup.launcher && !agent) {
        document.getElementById('stage').textContent = 'The launcher needs an agent address: <app>/platform/<organization>/<agent>.';
        document.getElementById('stage').style.padding = '16px';
      } else if (src && setup.launcher) {
        var bundle = document.createElement('script');
        bundle.src = '/vendor/agent-ai.umd.js' + (setup.withoutDownloads ? '?downloads=off' : '');
        bundle.onload = function () {
          var launcher = document.createElement('agent-ai');
          launcher.id = 'embed-harness-launcher';
          launcher.style.cssText = 'display:block;width:100%;height:100%';
          launcher.setAttribute('mentorurl', new URL(src).origin);
          launcher.setAttribute('tenant', agent[1]);
          launcher.setAttribute('mentor', agent[2]);
          launcher.setAttribute('authrelyonhost', '');
          document.getElementById('stage').appendChild(launcher);
          var built = launcher.shadowRoot && launcher.shadowRoot.querySelector('iframe');
          attr.textContent = 'agent-ai: sandbox="' + (built ? built.getAttribute('sandbox') : 'no frame found') + '"';
        };
        document.head.appendChild(bundle);
      } else if (src) {
        var frame = document.createElement('iframe');
        frame.id = 'embed-harness-iframe';
        frame.setAttribute('allow', 'clipboard-write; microphone; camera');
        if (setup.sandbox) frame.setAttribute('sandbox', setup.sandbox);
        frame.src = setup.wrapper ? '/frames/wrapper?src=' + encodeURIComponent(src) : src;
        document.getElementById('stage').appendChild(frame);
      } else {
        document.getElementById('stage').textContent = 'Enter the address of the app page to frame, then Load.';
        document.getElementById('stage').style.padding = '16px';
      }
    </script>
  </body>
</html>`;
}

function framesWrapperHtml(src) {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Wrapper Frame</title></head>
  <body style="margin:0">
    <iframe id="embed-harness-inner-iframe" src="${escapeAttr(src)}" allow="clipboard-write; microphone; camera" style="width:100vw;height:100vh;border:0;display:block"></iframe>
  </body>
</html>`;
}

/** In-memory store for POSTed real-snippet payloads. Never persisted. */
const snippetStore = new Map();

function realSnippetPageHtml(snippet) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Customer Page (real embed snippet)</title>
  </head>
  <body style="margin:0;font-family:sans-serif">
    <main style="padding:24px;max-width:760px">
      <h1>Acme Customer Site</h1>
      <p>This page simulates a real customer website that pasted the ibl.ai
      embed snippet into its own HTML. The snippet below injects its own
      floating launcher bubble and (on first click) its chat iframe.</p>
      <!-- A decoy composer, like a real page's own content, to prove the
           launcher bubble never overlaps genuine page UI. -->
      <textarea
        id="customer-page-composer"
        placeholder="This textarea belongs to the HOST page, not the chat"
        style="position:fixed;left:16px;bottom:16px;width:260px;height:60px"
      ></textarea>
    </main>
    ${snippet ?? ''}
  </body>
</html>`;
}

export function startEmbedHarnessServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);

    if (url.pathname === '/real-snippet' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        let snippet = '';
        try {
          snippet = JSON.parse(body)?.snippet ?? '';
        } catch {
          // Malformed body — fall through with an empty snippet; the GET
          // side will render the "missing snippet" placeholder.
        }
        const id = `s${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
        snippetStore.set(id, snippet);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id }));
      });
      return;
    }

    if (url.pathname === '/real-snippet' && req.method === 'GET') {
      const id = url.searchParams.get('id');
      const snippet = id ? snippetStore.get(id) : undefined;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(
        realSnippetPageHtml(
          snippet ??
            '<p data-testid="real-snippet-missing">No snippet registered for this id.</p>',
        ),
      );
      return;
    }

    if (url.pathname === '/vendor/agent-ai.umd.js') {
      if (!fs.existsSync(AGENT_AI_BUNDLE)) {
        res.writeHead(404);
        res.end('agent-ai bundle not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
      const bundle = fs.readFileSync(AGENT_AI_BUNDLE, 'utf8');
      res.end(
        url.searchParams.get('downloads') === 'off'
          ? bundle.replaceAll(' allow-downloads', '')
          : bundle,
      );
      return;
    }

    if (url.pathname === '/frames') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(framesPageHtml());
      return;
    }

    if (url.pathname === '/frames/wrapper') {
      const src = url.searchParams.get('src') ?? '';
      if (!/^https?:\/\//i.test(src)) {
        res.writeHead(400);
        res.end('pass ?src=<http(s) url>');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(framesWrapperHtml(src));
      return;
    }

    if (url.pathname === '/agent-ai') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(agentAiPageHtml());
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML);
  });
  return new Promise((resolve) => {
    server.listen(PORT, HOST, () => resolve(server));
  });
}

// The `postRealSnippetUrl` client helper used to live here, but this file is
// unambiguously ESM (the `.mjs` extension) and is only ever meant to be run
// directly by Node as the Playwright `webServer` process — `.spec.ts` files
// compile to CommonJS, and `require()`-ing an `.mjs` module throws
// ("exports is not defined in ES module scope"). The helper now lives in
// `embed-harness-client.ts` instead; import it from there.

// Allow running directly (`node embed-harness-server.mjs`), which is how
// Playwright's `webServer.command` invokes it.
if (import.meta.url === `file://${process.argv[1]}`) {
  startEmbedHarnessServer().then(() => {
    // eslint-disable-next-line no-console
    console.log(`[embed-harness] listening on http://${HOST}:${PORT}`);
  });
}
