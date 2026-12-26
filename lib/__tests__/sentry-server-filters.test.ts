import type { Event } from '@sentry/nextjs';
import { eventFiltersIntegration } from '@sentry/nextjs';
import { describe, expect, it, vi } from 'vitest';

import { SERVER_IGNORED_ERRORS } from '../sentry-server-filters';

const STREAM_ERROR = 'controller[kState].transformAlgorithm is not a function';

type Client = Parameters<
  NonNullable<ReturnType<typeof eventFiltersIntegration>['processEvent']>
>[2];

const client = { getOptions: () => ({}) } as unknown as Client;

function filter(event: Event) {
  return eventFiltersIntegration({
    ignoreErrors: SERVER_IGNORED_ERRORS,
  }).processEvent!(event, {}, client);
}

describe('SERVER_IGNORED_ERRORS', () => {
  it('drops the web-streams error a cancelled page load logs', () => {
    expect(
      filter({
        exception: { values: [{ type: 'TypeError', value: STREAM_ERROR }] },
      }),
    ).toBeNull();
  });

  it('drops the same error when it arrives as a message', () => {
    expect(filter({ message: `TypeError: ${STREAM_ERROR}` })).toBeNull();
  });

  it('keeps other server errors', () => {
    const typeError: Event = {
      exception: {
        values: [
          {
            type: 'TypeError',
            value: "Cannot read properties of undefined (reading 'id')",
          },
        ],
      },
    };
    const message: Event = { message: 'Failed to load agent' };

    expect(filter(typeError)).toBe(typeError);
    expect(filter(message)).toBe(message);
  });
});

describe('sentry.server.config', () => {
  it('passes the list to Sentry.init', async () => {
    const init = vi.fn();
    vi.doMock('@sentry/nextjs', () => ({
      init,
      captureConsoleIntegration: vi.fn(),
    }));

    await import('../../sentry.server.config');

    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({ ignoreErrors: SERVER_IGNORED_ERRORS }),
    );
    vi.doUnmock('@sentry/nextjs');
  });
});
