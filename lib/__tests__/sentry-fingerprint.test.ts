import {
  describe,
  it,
  expect,
  vi,
  beforeAll,
  beforeEach,
  afterAll,
} from 'vitest';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { ErrorEvent } from '@sentry/nextjs';
import { ApiError } from '@iblai/iblai-api';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import {
  extractLogTags,
  fingerprintFor,
  normalizeConsoleMessage,
  sentryBeforeSend,
} from '../sentry-fingerprint';

const page = vi.hoisted(() => ({
  tenant: 'acme' as string | null,
  mentorId: 'mentor-1' as string | null,
  username: 'alice' as string | null,
}));

vi.mock('@/features/utils', () => ({ getUserName: () => page.username }));
vi.mock('@/lib/utils', () => ({
  getTenantKeyFromUrl: () => page.tenant,
  getMentorIdFromUrl: () => page.mentorId,
  sessionCacheKey: (tenant: string, mentor: string) => `${tenant}:${mentor}`,
}));

// The logger keeps whatever console.error was when it loaded: in the app that
// is Sentry's wrapper, here a sink that records what Sentry would receive.
const sentryConsole = vi.fn();
const realConsoleError = console.error;

interface Logged {
  message: string;
  args: unknown[];
}

/** What Sentry's console capture sees for one console.error through the real logger. */
function logged(...args: unknown[]): Logged {
  sentryConsole.mockClear();
  console.error(...args);
  const received = sentryConsole.mock.calls[0];
  return { message: received.join(' '), args: received };
}

function setSession(sessionId: string | null) {
  localStorage.setItem(
    LOCAL_STORAGE_KEYS.SESSION_ID,
    JSON.stringify(
      sessionId ? { [`${page.tenant}:${page.mentorId}`]: sessionId } : {},
    ),
  );
}

const fetchError = (url: string, status: number, body?: unknown) =>
  JSON.stringify({
    context: 'iblFetchBaseQuery',
    url,
    body,
    params: undefined,
    error: { status, data: { detail: 'Not allowed.' } },
  });

const spendCapUrl = '/api/ai-mentor/orgs/acme/spend-caps/status/alice/';

const consoleEvent = ({ message, args }: Logged): ErrorEvent => ({
  type: undefined,
  logger: 'console',
  message,
  extra: { arguments: args },
});

describe('sentry-fingerprint', () => {
  beforeAll(async () => {
    console.error = sentryConsole;
    vi.resetModules();
    await import('../logger');
  });

  afterAll(() => {
    console.error = realConsoleError;
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 9, 30, 0));
    page.tenant = 'acme';
    page.mentorId = 'mentor-1';
    page.username = 'alice';
    setSession('11111111-2222-3333-4444-555555555555');
    return () => vi.useRealTimers();
  });

  describe('normalizeConsoleMessage', () => {
    it('drops the tenant prefix and the time, agent, username and session suffix', () => {
      const line = logged('Something broke');
      expect(line.message).toBe(
        '[ERROR] [acme] Something broke  [2026-12-07 09:30:00] [mentorId: mentor-1] [username: alice] [sessionId: 11111111-2222-3333-4444-555555555555]',
      );
      expect(normalizeConsoleMessage(line.message, line.args)).toBe(
        'Something broke',
      );
    });

    it('drops each suffix part when it is missing', () => {
      page.mentorId = null;
      page.username = null;
      setSession(null);
      const timeOnly = logged('Something broke');
      expect(timeOnly.message).toMatch(/\[\d{4}-\d\d-\d\d [\d:]{8}\]$/);
      expect(normalizeConsoleMessage(timeOnly.message, timeOnly.args)).toBe(
        'Something broke',
      );

      page.username = 'bob';
      const withUser = logged('Something broke');
      expect(normalizeConsoleMessage(withUser.message, withUser.args)).toBe(
        'Something broke',
      );
    });

    it('tells the tenant apart from a label when there is no tenant', () => {
      page.tenant = null;
      const line = logged('[ws-message] Error received:', { statusCode: 1 });
      expect(line.args[0]).toBe('[ERROR]');
      expect(normalizeConsoleMessage(line.message, line.args)).toBe(
        '[ws-message] Error received: {"statusCode":1}',
      );
    });

    it('drops only [ERROR] when the arguments are unknown', () => {
      expect(normalizeConsoleMessage('[ERROR] [acme] Something broke')).toBe(
        '[acme] Something broke',
      );
      expect(normalizeConsoleMessage('Something broke')).toBe(
        'Something broke',
      );
    });

    it('keeps only the first line of an error with a stack', () => {
      const error = new TypeError('x is undefined');
      const line = logged(error);
      expect(line.message).toContain('\n');
      expect(normalizeConsoleMessage(line.message, line.args)).toBe(
        'TypeError: x is undefined',
      );
    });

    it('replaces people, ids, emails and long numbers with placeholders', () => {
      expect(
        normalizeConsoleMessage(
          'GET /api/ai-mentor/orgs/acme/spend-caps/status/alice.smith/ failed for bob@example.com on 1795000000 ' +
            '/api/ai-mentor/orgs/acme/users/alice/mentors/0b6f3d1e-6a0f-4d4f-9a3a-2a7c9e1b5f00/settings/ ' +
            '/api/ai-mentor/orgs/acme/agents/m1/spend-caps/users/carol/ ' +
            '/api/user/v1/accounts/dave /api/profile_images/v1/erin/remove',
        ),
      ).toBe(
        'GET /api/ai-mentor/orgs/:org/spend-caps/status/:user/ failed for :email on :n ' +
          '/api/ai-mentor/orgs/:org/users/:user/mentors/:uuid/settings/ ' +
          '/api/ai-mentor/orgs/:org/agents/m1/spend-caps/users/:user/ ' +
          '/api/user/v1/accounts/:user /api/profile_images/v1/:user/remove',
      );
    });

    it('replaces edX course and block keys, also URL-encoded', () => {
      expect(
        normalizeConsoleMessage(
          '/api/course_home/progress/course-v1:Org+CS101+2024_T1 ' +
            '/courses/course-v1%3AOrg%2BCS101%2B2024_T1/about ' +
            'block-v1:Org+CS101+2024_T1+type@html+block@8f2a9c ' +
            'block-v1%3AOrg%2BCS101%2B2024_T1%2Btype%40problem%2Bblock%40ab12',
        ),
      ).toBe(
        '/api/course_home/progress/:course /courses/:course/about :block :block',
      );
    });

    it('replaces short integer ids only as a whole path segment', () => {
      expect(
        normalizeConsoleMessage(
          '/api/ai-mentor/orgs/acme/projects/12/ /api/user/v1/x/3/y',
        ),
      ).toBe('/api/ai-mentor/orgs/:org/projects/:n/ /api/user/v1/x/:n/y');
    });

    it('leaves ordinary words and numbers alone', () => {
      const text =
        'Retry 2 of 3 failed: course v1 is closed, see course-v1 docs and 2/3 blocks';
      expect(normalizeConsoleMessage(text)).toBe(text);
    });

    it('leaves endpoints named like a person alone', () => {
      expect(
        normalizeConsoleMessage(
          '/api/platform/orgs/acme/users/count /api/platform/orgs/acme/users/active/count ' +
            '/api/ai-mentor/orgs/acme/spend-caps/users/default/ /api/core/users/search/ /api/ai-mentor/orgs/acme/spend-caps/users/',
        ),
      ).toBe(
        '/api/platform/orgs/:org/users/count /api/platform/orgs/:org/users/active/count ' +
          '/api/ai-mentor/orgs/:org/spend-caps/users/default/ /api/core/users/search/ /api/ai-mentor/orgs/:org/spend-caps/users/',
      );
    });
  });

  describe('fingerprintFor', () => {
    const spendCap = (user: string) =>
      `/api/ai-mentor/orgs/acme/spend-caps/status/${user}/?mentor=${user}`;

    it('groups the same failed request for different people, sessions and times', () => {
      const first = logged(fetchError(spendCap('alice'), 401, { a: 1 }));

      vi.setSystemTime(new Date(2026, 11, 8, 17, 5, 9));
      page.username = 'bob';
      page.mentorId = 'mentor-2';
      setSession('99999999-2222-3333-4444-555555555555');
      const second = logged(fetchError(spendCap('bob'), 401, { b: 2 }));

      expect(first.message).not.toBe(second.message);
      expect(fingerprintFor(first.message, first.args)).toEqual([
        'iblFetchBaseQuery',
        '/api/ai-mentor/orgs/:org/spend-caps/status/:user/',
        '401',
      ]);
      expect(fingerprintFor(second.message, second.args)).toEqual(
        fingerprintFor(first.message, first.args),
      );
    });

    it('splits different endpoints and different statuses', () => {
      const key = (url: string, status: number) => {
        const line = logged(fetchError(url, status));
        return fingerprintFor(line.message, line.args);
      };
      const base = key(spendCap('alice'), 401);

      expect(key(spendCap('alice'), 500)).not.toEqual(base);
      expect(
        key('/api/ai-mentor/orgs/acme/users/alice/mcp-servers/', 401),
      ).not.toEqual(base);
    });

    it('marks a failed request without an address or status as unknown', () => {
      const line = logged(
        JSON.stringify({ context: 'iblFetchBaseQuery', error: {} }),
      );
      expect(fingerprintFor(line.message, line.args)).toEqual([
        'iblFetchBaseQuery',
        'unknown',
        'unknown',
      ]);
    });

    it('groups data-layer API errors by service, function and status', () => {
      const apiError = (status: number, user: string) =>
        logged(
          '[data-layer] API error:',
          'service=MentorService, fn=retrieveMentorSettings',
          JSON.stringify({
            status,
            url: `/api/ai-mentor/orgs/acme/users/${user}/mentors/m1/settings/`,
            body: { detail: `No settings for ${user}` },
          }),
        );
      const alice = apiError(404, 'alice');
      const bob = apiError(404, 'bob');

      expect(fingerprintFor(alice.message, alice.args)).toEqual([
        '[data-layer] API error: service=MentorService, fn=retrieveMentorSettings',
        '404',
      ]);
      expect(fingerprintFor(bob.message, bob.args)).toEqual(
        fingerprintFor(alice.message, alice.args),
      );
      const failed = apiError(500, 'alice');
      expect(fingerprintFor(failed.message, failed.args)).not.toEqual(
        fingerprintFor(alice.message, alice.args),
      );
    });

    describe('data-layer API errors from an unnamed function', () => {
      // How the data layer logs a failed call (buildEndpointFromService).
      const apiError = (error: unknown) =>
        logged(
          '[data-layer] API error:',
          'service=AXD, fn=anonymous',
          JSON.stringify(error, Object.getOwnPropertyNames(error)),
        );
      const failed = (template: string, user: string, status: number) => {
        const path = { org: 'acme', user_id: user, id: 12 };
        const url = template.replace(
          /\{(\w+)\}/g,
          (_, key: keyof typeof path) => String(path[key]),
        );
        return apiError(
          new ApiError(
            { method: 'GET', url: template, path },
            {
              url: `https://axd.example.com${url}?user=${user}`,
              ok: false,
              status,
              statusText: 'Not Found',
              body: { detail: `Nothing for ${user}` },
            },
            'Not Found',
          ),
        );
      };
      const projects =
        '/api/ai-mentor/orgs/{org}/users/{user_id}/projects/{id}/';

      it('keys them by the endpoint they called', () => {
        const alice = failed(projects, 'alice', 404);
        const bob = failed(projects, 'bob', 404);
        const other = failed(
          '/api/ai-mentor/orgs/{org}/users/{user_id}/mentors/',
          'alice',
          404,
        );

        expect(fingerprintFor(alice.message, alice.args)).toEqual([
          '[data-layer] API error: service=AXD, fn=anonymous',
          '/api/ai-mentor/orgs/:org/users/:user/projects/{id}/',
          '404',
        ]);
        expect(fingerprintFor(bob.message, bob.args)).toEqual(
          fingerprintFor(alice.message, alice.args),
        );
        expect(fingerprintFor(other.message, other.args)).not.toEqual(
          fingerprintFor(alice.message, alice.args),
        );
      });

      it('falls back to the address when the request is not logged', () => {
        const line = apiError({
          url: 'https://axd.example.com/api/ai-mentor/orgs/acme/users/alice/projects/12/?x=1',
          status: 500,
        });
        expect(fingerprintFor(line.message, line.args)).toEqual([
          '[data-layer] API error: service=AXD, fn=anonymous',
          'https://axd.example.com/api/ai-mentor/orgs/:org/users/:user/projects/:n/',
          '500',
        ]);
      });

      it('keys them by the whole line when nothing names the endpoint', () => {
        const line = apiError(
          new TypeError('Failed to fetch for bob@example.com'),
        );
        const key = fingerprintFor(line.message, line.args);
        expect(key).toHaveLength(1);
        expect(key[0]).toMatch(
          /^\[data-layer\] API error: service=AXD, fn=anonymous \{.*"message":"Failed to fetch for :email"/,
        );
      });
    });

    it('groups chat error frames whatever the reply and payloads were', () => {
      const frame = (error: string, statusCode?: number) =>
        logged('[ws-message] Error received:', {
          error,
          statusCode,
          fullMessage: { error, session_id: Math.random() },
          lastPayload: { prompt: error.toUpperCase() },
        });
      const a = frame('Sorry, I cannot talk about that.', 400);
      const b = frame('Our policy blocks this topic, Bob.', 400);

      expect(fingerprintFor(a.message, a.args)).toEqual([
        '[ws-message] Error received:',
        '400',
      ]);
      expect(fingerprintFor(b.message, b.args)).toEqual(
        fingerprintFor(a.message, a.args),
      );

      const noStatus = frame('Something else');
      expect(fingerprintFor(noStatus.message, noStatus.args)).toEqual([
        '[ws-message] Error received:',
      ]);
    });

    it('groups the SDK 4.4 chat error log, which carries no failure kind', () => {
      const frame = (error: string, promptLength: number) =>
        logged('[ws-message] Error received:', {
          error,
          statusCode: 400,
          type: 'error',
          lastPayload: {
            agentId: 'a1b2',
            tenant: 'acme',
            sessionId: `s-${Math.random()}`,
            promptLength,
            hasPageContent: promptLength > 10,
          },
        });
      const a = frame('Not that topic.', 5);
      const b = frame('Policy says no, Bob.', 40);

      expect(fingerprintFor(a.message, a.args)).toEqual([
        '[ws-message] Error received:',
        '400',
      ]);
      expect(fingerprintFor(b.message, b.args)).toEqual(
        fingerprintFor(a.message, a.args),
      );
    });

    it('keys chat error frames by their failure kind', () => {
      const frame = (kind: string | undefined, error: string) =>
        logged('[ws-message] Error received:', {
          error,
          statusCode: 400,
          fullMessage: { error, kind, session_id: Math.random() },
          lastPayload: { prompt: error },
        });
      const blocked = frame('innappropriate_prompt', 'Not that topic.');
      const blockedAgain = frame(
        'innappropriate_prompt',
        'Policy says no, Bob.',
      );
      const other = frame('rate_limited', 'Not that topic.');

      expect(fingerprintFor(blocked.message, blocked.args)).toEqual([
        '[ws-message] Error received:',
        'innappropriate_prompt',
        '400',
      ]);
      expect(fingerprintFor(blockedAgain.message, blockedAgain.args)).toEqual(
        fingerprintFor(blocked.message, blocked.args),
      );
      expect(fingerprintFor(other.message, other.args)).not.toEqual(
        fingerprintFor(blocked.message, blocked.args),
      );

      const bare = logged('[ws-message] Error received:', {
        error: 'x',
        fullMessage: { error: 'x' },
      });
      expect(fingerprintFor(bare.message, bare.args)).toEqual([
        '[ws-message] Error received:',
      ]);
    });

    it('reads a status nested under error or sent as status_code', () => {
      const nested = logged('[x] Failed:', { error: { status: 403 } });
      const snake = logged('[x] Failed:', { status_code: 429 });
      expect(fingerprintFor(nested.message, nested.args)).toEqual([
        '[x] Failed:',
        '403',
      ]);
      expect(fingerprintFor(snake.message, snake.args)).toEqual([
        '[x] Failed:',
        '429',
      ]);
    });

    it('falls back to the normalised message when the JSON does not parse', () => {
      const brokenFetch = logged('{"context":"iblFetchBaseQuery","url":');
      expect(fingerprintFor(brokenFetch.message, brokenFetch.args)).toEqual([
        '{"context":"iblFetchBaseQuery","url":',
      ]);

      const brokenLabel = logged('[x] Failed: {not json} for bob@example.com');
      expect(fingerprintFor(brokenLabel.message, brokenLabel.args)).toEqual([
        '[x] Failed: {not json} for :email',
      ]);
    });
  });

  describe('extractLogTags', () => {
    it('reads the tenant, agent, username and session', () => {
      const line = logged('Something broke');
      expect(extractLogTags(line.message, line.args)).toEqual({
        tenant: 'acme',
        mentorId: 'mentor-1',
        username: 'alice',
        sessionId: '11111111-2222-3333-4444-555555555555',
      });
    });

    it('leaves out what the line does not carry', () => {
      page.tenant = null;
      page.mentorId = null;
      page.username = null;
      const line = logged('Something broke');
      expect(extractLogTags(line.message, line.args)).toEqual({});
    });
  });

  describe('sentryBeforeSend', () => {
    it('sets the fingerprint and tags of a console message, keeping its text', () => {
      const line = logged(fetchError(spendCapUrl, 401));
      const event = consoleEvent(line);
      event.tags = { tenant: 'from-scope', release: 'x' };

      const sent = sentryBeforeSend(event);

      expect(sent?.message).toBe(line.message);
      expect(sent?.fingerprint).toEqual([
        'iblFetchBaseQuery',
        '/api/ai-mentor/orgs/:org/spend-caps/status/:user/',
        '401',
      ]);
      expect(sent?.tags).toEqual({
        tenant: 'from-scope',
        release: 'x',
        mentorId: 'mentor-1',
        username: 'alice',
        sessionId: '11111111-2222-3333-4444-555555555555',
      });
      expect(event.fingerprint).toBeUndefined();
    });

    it('works without the console arguments', () => {
      const sent = sentryBeforeSend({
        type: undefined,
        logger: 'console',
        message: '[ERROR] Something broke',
      });
      expect(sent?.fingerprint).toEqual(['Something broke']);
    });

    it("drops RTK Query's bare copy of a failed request", () => {
      const bare = logged({ status: 401, data: { detail: 'Not allowed.' } });
      expect(sentryBeforeSend(consoleEvent(bare))).toBeNull();

      const statusOnly = logged({ status: 'FETCH_ERROR' });
      expect(sentryBeforeSend(consoleEvent(statusOnly))).toBeNull();
    });

    it('keeps anything more than a bare status and data', () => {
      const lines = [
        logged({ status: 401, data: {}, other: 1 }),
        logged({ data: {} }),
        logged([{ status: 401 }]),
        logged(fetchError(spendCapUrl, 401)),
        logged('[x] Failed:', { status: 401, data: {} }),
      ];
      for (const line of lines) {
        expect(sentryBeforeSend(consoleEvent(line))?.fingerprint).toEqual(
          fingerprintFor(line.message, line.args),
        );
      }
    });

    it('fingerprints a console message carrying a synthetic stack', () => {
      // What attachStacktrace adds: @sentry/browser eventFromString, then
      // captureConsole's own mechanism merged in.
      const line = logged(fetchError(spendCapUrl, 401));
      const sent = sentryBeforeSend({
        ...consoleEvent(line),
        exception: {
          values: [
            {
              value: line.message,
              stacktrace: { frames: [] },
              mechanism: {
                type: 'auto.core.capture_console',
                handled: true,
                synthetic: true,
              },
            },
          ],
        },
      });
      expect(sent?.fingerprint).toEqual(
        fingerprintFor(line.message, line.args),
      );
    });

    it('leaves a console event with a real error untouched', () => {
      const line = logged(new TypeError('x is undefined'));
      const event: ErrorEvent = {
        ...consoleEvent(line),
        exception: {
          values: [
            {
              type: 'TypeError',
              value: 'x is undefined',
              mechanism: { type: 'auto.core.capture_console', handled: true },
            },
          ],
        },
      };
      expect(sentryBeforeSend(event)).toBe(event);
    });

    it('leaves every other event untouched', () => {
      const line = logged('Something broke');
      const exception: ErrorEvent = {
        ...consoleEvent(line),
        exception: { values: [{ type: 'Error', value: 'x' }] },
      };
      const notConsole: ErrorEvent = { ...consoleEvent(line), logger: 'app' };
      const noMessage: ErrorEvent = { type: undefined, logger: 'console' };
      const bareNotConsole: ErrorEvent = {
        ...consoleEvent(logged({ status: 401, data: {} })),
        logger: 'app',
      };

      for (const event of [exception, notConsole, noMessage, bareNotConsole]) {
        expect(sentryBeforeSend(event)).toBe(event);
      }
    });
  });
  describe('fixed words after /orgs/…/users/', () => {
    // A new endpoint such as `/orgs/{org}/users/invite/` would otherwise read
    // as a username and merge into the per-user endpoint's issue.
    function sdkSource(): string {
      const iblaiJs = realpathSync(
        createRequire(import.meta.url).resolve('@iblai/iblai-js/data-layer'),
      );
      const require = createRequire(iblaiJs);
      return [
        require.resolve('@iblai/data-layer'),
        createRequire(import.meta.url).resolve('@iblai/iblai-api'),
      ]
        .map((file) => readFileSync(file, 'utf8'))
        .join('\n');
    }

    it('keeps every fixed word the SDK calls after users/', () => {
      const paths = new Set(
        [
          ...sdkSource().matchAll(
            /\/orgs\/(?:\{[^}]+\}|\$\{[^}]+\})\/(?:[\w-]+\/)*users\/[a-zA-Z][\w-]*/g,
          ),
        ].map((match) => match[0]),
      );
      const words = [...paths].map((path) => path.split('/users/')[1]);

      expect(words).toContain('count');
      for (const path of paths) {
        const url = `/api${path.replace(/\{[^}]+\}|\$\{[^}]+\}/g, 'acme')}/`;
        const word = path.split('/users/')[1];
        expect(normalizeConsoleMessage(url), path).toContain(`/users/${word}/`);
      }
    });
  });
});
