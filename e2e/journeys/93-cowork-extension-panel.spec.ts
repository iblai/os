import { test, expect } from '../fixtures/mentor-test';
import type { FrameLocator, Page } from '@playwright/test';
import { navigateToMentorApp } from '../utils/auth';
import { EMBED_HARNESS_URL, MENTOR_NEXTJS_HOST } from '../fixtures/test-data';
import { openLauncher } from '../utils/embed-harness-client';

/**
 * Journey 93: Cowork in the Chrome extension's side panel — the app half.
 *
 * No journey loads the extension itself. The panel declares itself with
 * `enable-cowork=true` on the app's iframe URL (`<agent-ai enablecowork>`,
 * read by `hooks/use-in-extension-panel.ts`) and everything else goes over
 * `postMessage`, so the harness's `/agent-ai` page (second origin, journey 89)
 * stands in for it: opened with that attribute, with an init script that
 * records every frame it is sent and can post worker frames back into the
 * iframe exactly as @iblai/chrome-panel's `src/browse-bridge.ts` does. It still
 * answers a `MENTOR:BROWSE_HELLO` — the handshake an extension older than the
 * flag uses — and cw-01 checks that a flagged app never sends one. The
 * worker's own behaviour (snapshots, real clicks, the picture, the cap) is
 * unit-tested in @iblai/chrome-panel, in iblai-web-frontend.
 *
 * A panel turn is an ordinary mentor turn (iblai-platform#2986): the worker's
 * tools are published to the platform agent as that turn's `client_tools` and
 * the agent calls them, so what these journeys check on the app's side is the
 * publishing, the relay of one call, and the POST of its result — not a loop
 * of the extension's own, which no longer exists.
 *
 * Chrome-only: the surface is a Chrome extension.
 */

const GOAL = 'Open the billing page for me.';
interface FakePanelWindow extends Window {
  __browseHellos?: unknown[];
  __toolRuns?: unknown[];
  __toolLists?: unknown[];
  __stops?: unknown[];
  __confirms?: unknown[];
  __browseEmit?: (payload: unknown) => void;
}

/** What the worker answers `tools:list` with, in `client_tools` shape. */
const WORKER_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'browser_click',
      description: 'Click an element on the page.',
      parameters: {
        type: 'object',
        properties: { element: { type: 'number' } },
        required: ['element'],
      },
    },
  },
];

/**
 * The panel's half of the bridge protocol, as the app can observe it. Installed
 * on the harness origin only; the app's hooks accept frames from
 * `window.parent` alone, which this page is.
 */
async function installFakePanel(page: Page): Promise<void> {
  await page.addInitScript(
    ({ harness, tools }: { harness: string; tools: unknown[] }) => {
      if (location.origin !== harness) return;
      const w = window as FakePanelWindow;
      const hellos: unknown[] = [];
      const toolRuns: unknown[] = [];
      const toolLists: unknown[] = [];
      const stops: unknown[] = [];
      const confirms: unknown[] = [];
      let app: { win: Window; origin: string } | null = null;
      w.__browseHellos = hellos;
      w.__toolRuns = toolRuns;
      w.__toolLists = toolLists;
      w.__stops = stops;
      w.__confirms = confirms;
      w.__browseEmit = (payload: unknown) =>
        app?.win.postMessage(
          { type: 'MENTOR:BROWSE_EVENT', payload },
          app.origin,
        );
      window.addEventListener('message', (event: MessageEvent) => {
        const type = (event.data as { type?: unknown } | null)?.type;
        if (
          typeof type !== 'string' ||
          !(
            type.startsWith('MENTOR:BROWSE_') || type.startsWith('MENTOR:TOOL_')
          )
        )
          return;
        app = { win: event.source as Window, origin: event.origin };
        if (type === 'MENTOR:BROWSE_HELLO') {
          hellos.push(event.data);
          app.win.postMessage({ type: 'MENTOR:BROWSE_READY' }, app.origin);
        }
        // The worker publishing what it can run; the app offers these to the
        // agent as the turn's `client_tools`.
        if (type === 'MENTOR:TOOL_LIST') {
          w.__browseEmit?.({ type: 'tools', definitions: tools });
          toolLists.push(event.data);
        }
        if (type === 'MENTOR:TOOL_RUN') toolRuns.push(event.data);
        // What the worker needs to hear to stop driving the page, and the
        // answer to a confirmation it raised.
        if (type === 'MENTOR:BROWSE_STOP') stops.push(event.data);
        if (type === 'MENTOR:BROWSE_CONFIRM') confirms.push(event.data);
      });
    },
    { harness: EMBED_HARNESS_URL, tools: WORKER_TOOLS },
  );
}

const recordedToolRuns = (page: Page) =>
  page.evaluate(() => (window as FakePanelWindow).__toolRuns ?? []);

const recordedToolLists = (page: Page) =>
  page.evaluate(() => (window as FakePanelWindow).__toolLists ?? []);

const recordedStops = (page: Page) =>
  page.evaluate(() => (window as FakePanelWindow).__stops ?? []);

const recordedConfirms = (page: Page) =>
  page.evaluate(() => (window as FakePanelWindow).__confirms ?? []);

const recordedHellos = (page: Page) =>
  page.evaluate(() => (window as FakePanelWindow).__browseHellos ?? []);

const emit = (page: Page, payload: unknown) =>
  page.evaluate(
    (frame) => (window as FakePanelWindow).__browseEmit?.(frame),
    payload,
  );

/**
 * Overwrites only the named fields on the agent's public-settings GET, against
 * the real response, so the Cowork gate (`hooks/use-client-tools-enabled.ts`)
 * sees them and everything else about the agent stays real. Registered after
 * `mockShowReasoning`, so it is this handler Playwright runs for
 * `public-settings/`; `show_reasoning` still arrives on the admin
 * `settings/` GET, which is the one a signed-in admin reads first.
 */
async function mockPublicToolSettings(
  page: Page,
  fields: Record<string, boolean>,
): Promise<void> {
  await page.route(
    '**/api/ai-mentor/orgs/*/users/*/mentors/*/public-settings/**',
    async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const response = await route.fetch();
      let json: Record<string, unknown>;
      try {
        json = await response.json();
      } catch {
        return route.continue();
      }
      await route.fulfill({ response, json: { ...json, ...fields } });
    },
  );
}

function launcherFrame(page: Page): FrameLocator {
  return page.frameLocator('agent-ai iframe');
}

async function openPanelChat(page: Page): Promise<FrameLocator> {
  await openLauncher(page, { cowork: true });
  const frame = launcherFrame(page);
  await expect(frame.locator('#chat-input-textarea')).toBeVisible({
    timeout: 60_000,
  });
  // The flag on the iframe URL is what makes the app treat this page as the panel.
  await expect(frame.getByTestId('cowork-pill')).toBeVisible({
    timeout: 15_000,
  });
  return frame;
}

async function sendGoal(frame: FrameLocator): Promise<void> {
  await frame.locator('#chat-input-textarea').fill(GOAL);
  await frame.getByRole('button', { name: 'Send message' }).click();
}

test.describe('Journey 93: Cowork in the extension panel', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'The side panel is a Chrome extension surface',
  );

  test.beforeEach(async ({ page, chatPage }) => {
    await navigateToMentorApp(page);
    // The action list and the rows render only for an agent that shows its
    // reasoning; the mentor settings are patched rather than edited.
    await chatPage.mockShowReasoning(true);
    // The panel's Cowork is the agent's client tools, so Enable Cowork alone
    // decides (`hooks/use-client-tools-enabled.ts`) and the pill stays off
    // without it — along with the tools, and the confirmation they raise.
    await mockPublicToolSettings(page, {
      enable_client_tools: true,
    });
    await installFakePanel(page);
  });

  // cw-01: declared the panel by its iframe URL, the app shows Cowork switched
  // on, with its disclosure note and Approvals = Automatic, in the popover
  // behind the pill — and never asks over postMessage.
  test('the Cowork pill is on inside the panel and its popover says what it does', async ({
    page,
  }) => {
    const frame = await openPanelChat(page);
    await expect(frame.getByTestId('cowork-pill')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await frame.getByTestId('cowork-pill').click();
    const panel = frame.getByTestId('cowork-panel');
    await expect(panel.getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(frame.getByTestId('cowork-tab-note')).toContainText('picture');
    await expect(
      panel.getByRole('radio', { name: 'Automatic' }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(await recordedHellos(page)).toEqual([]);
  });

  // cw-02: the app asks the worker what it can run and offers exactly that to
  // the agent, as the turn's `client_tools` — nothing is declared in the app,
  // so a published schema cannot drift from the tool behind it.
  test("a panel turn carries the worker's tools to the agent", async ({
    page,
    chatPage,
  }) => {
    await mockPublicToolSettings(page, {
      can_use_tools: true,
      enable_client_tools: true,
    });
    const socket = await chatPage.mockChatWebSocket();
    const frame = await openPanelChat(page);

    // Asked for on mount, and the turn can only carry what has come back — so
    // wait for the panel to have answered rather than racing the round trip.
    await expect
      .poll(async () => (await recordedToolLists(page)).length, {
        timeout: 15_000,
      })
      .toBeGreaterThan(0);

    await sendGoal(frame);
    const payload = await socket.waitForClientMessage(30_000);
    const names = (
      (payload.client_tools as { function?: { name?: string } }[]) ?? []
    ).map((tool) => tool.function?.name);
    expect(names).toContain('browser_click');
    // The rich-UI tools render in the chat itself and ride along on every
    // surface, so the agent gets both sets in one list.
    expect(names).toContain('ui_chart');
  });

  // cw-03: one call the agent made, end to end on the app's side — relayed to
  // the panel as a `MENTOR:TOOL_RUN` carrying the call's own id, and the
  // worker's answer POSTed to the tool-results endpoint rather than sent back
  // over the socket (the server does not read it during a turn).
  test('a client_tool_call is run by the panel and its result is posted', async ({
    page,
    chatPage,
  }) => {
    await mockPublicToolSettings(page, {
      can_use_tools: true,
      enable_client_tools: true,
    });
    const posted: Record<string, unknown>[] = [];
    await page.route('**/v1/chat/tool-results', async (route) => {
      posted.push(route.request().postDataJSON());
      await route.fulfill({ status: 200, json: { ok: true } });
    });
    const socket = await chatPage.mockChatWebSocket();
    const frame = await openPanelChat(page);
    await sendGoal(frame);
    await socket.waitForClientMessage(30_000);

    socket.send({ generation_id: 'gen-1' });
    socket.send({
      type: 'client_tool_call',
      value: {
        id: 'call_1',
        name: 'browser_click',
        arguments: { element: 2 },
        generation_id: 'gen-1',
      },
    });

    await expect
      .poll(async () => (await recordedToolRuns(page)).length, {
        timeout: 30_000,
      })
      .toBe(1);
    expect((await recordedToolRuns(page))[0]).toMatchObject({
      type: 'MENTOR:TOOL_RUN',
      callId: 'call_1',
      name: 'browser_click',
      arguments: { element: 2 },
    });

    await emit(page, {
      type: 'tool:result',
      callId: 'call_1',
      ok: true,
      output: 'Clicked [2] button "Pay"',
    });

    await expect.poll(() => posted.length, { timeout: 30_000 }).toBe(1);
    expect(posted[0]).toMatchObject({
      generation_id: 'gen-1',
      tool_call_id: 'call_1',
      output: 'Clicked [2] button "Pay"',
      is_error: false,
    });
  });

  // cw-07: Stop has to reach the extension. The calls are there — one is
  // running against the page and the rest are queued behind it — so settling
  // the chat's own promises tells the agent and nothing else.
  test('Stop tells the panel to drop what it is holding', async ({
    page,
    chatPage,
  }) => {
    await mockPublicToolSettings(page, {
      can_use_tools: true,
      enable_client_tools: true,
    });
    const socket = await chatPage.mockChatWebSocket();
    const frame = await openPanelChat(page);
    await expect
      .poll(async () => (await recordedToolLists(page)).length, {
        timeout: 15_000,
      })
      .toBeGreaterThan(0);

    await sendGoal(frame);
    // The session the app opened, carried back on every frame: without it the
    // turn never becomes a streaming assistant message, so the card — which
    // mounts inside that message and is filtered by its id — has nowhere to
    // appear. Journey 68 streams the same way.
    const clientMessage = await socket.waitForClientMessage(30_000);
    const sid =
      typeof clientMessage.session_id === 'string'
        ? clientMessage.session_id
        : '';
    socket.send({ generation_id: 'gen-1', session_id: sid });
    // A word of the answer, so the turn is a streaming assistant message. The
    // card mounts inside one and only while it streams; a turn that carries a
    // tool call and no content never gives it anywhere to appear.
    socket.send({ data: 'Opening the billing page.', session_id: sid });
    socket.send({
      type: 'client_tool_call',
      value: {
        id: 'call_1',
        name: 'browser_click',
        arguments: { element: 2 },
        generation_id: 'gen-1',
      },
      session_id: sid,
    });
    await expect
      .poll(async () => (await recordedToolRuns(page)).length, {
        timeout: 30_000,
      })
      .toBe(1);

    await frame.locator('.chat-stop-streaming-button').click();

    await expect
      .poll(async () => (await recordedStops(page)).length, { timeout: 15_000 })
      .toBeGreaterThan(0);
  });

  // cw-08: with Approvals = Ask Me the worker asks before a risky action, and
  // that question is the same in-thread card the rest of the chat uses. An
  // unanswered one holds the worker's queue until the call's deadline.
  // Parked, not deleted: the app side is right and the harness cannot stage it.
  // The hook raises the request — with no call waiting it answers the worker
  // itself, and the panel records nothing of the sort here. The card mounts
  // inside a streaming assistant message and is filtered by that message's id,
  // and no scripted frame produces one: the bubble stays on "Thinking…" even
  // when a content delta is sent, while the `client_tool_call` frame IS applied
  // (the panel records the run). The worker's half of this is covered by
  // @iblai/chrome-panel's own tests.
  test.fixme(
    'a confirmation the worker raises is answered from the chat',
    async ({ page, chatPage }) => {
      await mockPublicToolSettings(page, {
        can_use_tools: true,
        enable_client_tools: true,
      });
      const socket = await chatPage.mockChatWebSocket();
      const frame = await openPanelChat(page);
      await expect
        .poll(async () => (await recordedToolLists(page)).length, {
          timeout: 15_000,
        })
        .toBeGreaterThan(0);

      await sendGoal(frame);
      await socket.waitForClientMessage(30_000);
      socket.send({ generation_id: 'gen-1' });
      socket.send({
        type: 'client_tool_call',
        value: {
          id: 'call_1',
          name: 'browser_click',
          arguments: { element: 2 },
          generation_id: 'gen-1',
        },
      });
      await expect
        .poll(async () => (await recordedToolRuns(page)).length, {
          timeout: 30_000,
        })
        .toBe(1);

      // The worker asking, as it does when Approvals is Ask Me.
      await emit(page, {
        type: 'confirm',
        id: 4,
        description: 'Click [2] button "Pay now"',
      });

      // Which of the two failures this is, when it is one: with no call waiting
      // the hook answers the worker itself rather than raising anything, and the
      // panel records that answer. An empty list here means the card was never
      // raised; an `ok: false` means it was refused.
      await page.waitForTimeout(3_000);
      expect(
        await recordedConfirms(page),
        'the worker was answered without a card being raised',
      ).toEqual([]);

      const card = frame.getByTestId('code-permission-cards');
      await expect(card).toContainText('Pay now', { timeout: 15_000 });
      await frame.getByRole('button', { name: 'Allow' }).click();

      await expect
        .poll(async () => (await recordedConfirms(page)).length, {
          timeout: 15_000,
        })
        .toBe(1);
      expect((await recordedConfirms(page))[0]).toMatchObject({
        type: 'MENTOR:BROWSE_CONFIRM',
        id: 4,
        ok: true,
      });
    },
  );

  // cw-04: an agent that would make the backend refuse a tool-carrying turn
  // leaves the SWITCH locked with the reason, and the pill reading off but
  // still opening — Approvals and Record a skill are behind it and need
  // nothing Cowork needs. Hiding either would leave the user with nothing to
  // read: the chatbox is Cowork's only surface.
  //
  // One reason, not three. In the panel Cowork IS the turn's client tools, so
  // the agent's `enable_client_tools` is what decides — `can_use_tools` and a
  // signed-out caller are refused by the backend but are not on the pill.
  // cw-11: `can_use_tools` has no switch of its own — it is set as a side
  // effect of saving the agent — so an agent configured before that save has
  // Enable Cowork on and the flag off. Gating on it locked those agents out of
  // Cowork while their settings screen plainly read on.
  test('the pill is on for an agent that has Enable Cowork but not can_use_tools', async ({
    page,
  }) => {
    await mockPublicToolSettings(page, {
      can_use_tools: false,
      enable_client_tools: true,
    });
    const frame = await openPanelChat(page);
    const pill = frame.getByTestId('cowork-pill');
    await expect(pill).toBeEnabled();
    await expect(pill).toHaveAttribute('aria-pressed', 'true');

    await pill.click();
    await expect(
      frame.getByTestId('cowork-panel').getByRole('switch'),
    ).toBeEnabled();
    await expect(frame.getByTestId('cowork-switch-locked')).toBeHidden();
  });

  test('the Cowork switch is locked with its reason when Enable Cowork is off', async ({
    page,
  }) => {
    await mockPublicToolSettings(page, {
      can_use_tools: true,
      enable_client_tools: false,
    });
    const frame = await openPanelChat(page);
    const pill = frame.getByTestId('cowork-pill');
    await expect(pill).toBeEnabled();
    await expect(pill).toHaveAttribute('aria-pressed', 'false');
    await expect(pill).toHaveAttribute(
      'title',
      'Cowork is turned off for this agent. An admin can switch on Enable Cowork in the agent’s settings.',
    );

    await pill.click();
    const panel = frame.getByTestId('cowork-panel');
    await expect(panel.getByRole('switch')).toBeDisabled();
    await expect(frame.getByTestId('cowork-switch-locked')).toBeVisible();
  });
});
