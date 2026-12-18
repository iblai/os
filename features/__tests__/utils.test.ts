import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock config
vi.mock('@/lib/config', () => ({
  config: {
    lmsUrl: vi.fn(() => 'https://lms.example.com'),
    dmUrl: vi.fn(() => 'https://dm.example.com'),
    axdUrl: vi.fn(() => 'https://axd.example.com'),
    iblTemplateMentor: vi.fn(() => 'default-mentor'),
  },
}));

// Mock constants
vi.mock('../constants', () => ({
  SERVICES: {
    LMS: 'lms',
    DM: 'dm',
    AXD: 'axd',
  },
}));

vi.mock('@/lib/constants', () => ({
  LOCAL_STORAGE_KEYS: {
    EDX_TOKEN_KEY: 'edx_token',
    DM_TOKEN_KEY: 'dm_token',
    AXD_TOKEN_KEY: 'axd_token',
  },
  MODEL_AGENTS: [],
}));

// Create localStorage mock
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    _setStore: (newStore: Record<string, string>) => {
      store = newStore;
    },
  };
})();
vi.stubGlobal('localStorage', localStorageMock);

import {
  getServiceUrl,
  getUserName,
  getUserId,
  getUserEmail,
  getAuthHeaders,
  iblFetchBaseQuery,
} from '../utils';
import { SERVICES } from '../constants';
import { config } from '@/lib/config';
import { fingerprintFor } from '@/lib/sentry-fingerprint';
import type { BaseQueryApi } from '@reduxjs/toolkit/query';

describe('features/utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock._setStore({});
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('getServiceUrl', () => {
    it('should return LMS URL for LMS service', () => {
      const url = getServiceUrl(SERVICES.LMS);
      expect(url).toBe('https://lms.example.com');
    });

    it('should return DM URL for DM service', () => {
      const url = getServiceUrl(SERVICES.DM);
      expect(url).toBe('https://dm.example.com');
    });

    it('should return AXD URL for AXD service', () => {
      const url = getServiceUrl(SERVICES.AXD);
      expect(url).toBe('https://axd.example.com');
    });

    it('should return DM URL for unknown service (default)', () => {
      // @ts-expect-error - testing unknown service
      const url = getServiceUrl('unknown');
      expect(url).toBe('https://dm.example.com');
    });
  });

  describe('getUserName', () => {
    it('should return user_nicename from localStorage', () => {
      const userData = { user_nicename: 'testuser', user_id: 123 };
      localStorageMock._setStore({ userData: JSON.stringify(userData) });

      const username = getUserName();
      expect(username).toBe('testuser');
    });

    it('should return undefined when no user data', () => {
      const username = getUserName();
      expect(username).toBeUndefined();
    });

    it('should return null when userData is invalid JSON', () => {
      localStorageMock._setStore({ userData: 'invalid-json' });

      // The implementation catches JSON parse errors and returns null
      expect(getUserName()).toBeNull();
    });
  });

  describe('getUserId', () => {
    it('should return user_id from localStorage', () => {
      const userData = { user_nicename: 'testuser', user_id: 123 };
      localStorageMock._setStore({ userData: JSON.stringify(userData) });

      const userId = getUserId();
      expect(userId).toBe(123);
    });

    it('should return undefined when no user data', () => {
      const userId = getUserId();
      expect(userId).toBeUndefined();
    });
  });

  describe('getUserEmail', () => {
    it('should return user_email from localStorage', () => {
      const userData = {
        user_nicename: 'testuser',
        user_id: 123,
        user_email: 'test@example.com',
      };
      localStorageMock._setStore({ userData: JSON.stringify(userData) });

      const email = getUserEmail();
      expect(email).toBe('test@example.com');
    });

    it('should return undefined when no user data', () => {
      const email = getUserEmail();
      expect(email).toBeUndefined();
    });
  });

  describe('user getters without usable storage', () => {
    afterEach(() => {
      vi.stubGlobal('localStorage', localStorageMock);
    });

    it('return null when userData is invalid JSON', () => {
      localStorageMock._setStore({ userData: 'invalid-json' });
      expect(getUserId()).toBeNull();
      expect(getUserEmail()).toBeNull();
    });

    it('return null when localStorage cannot be read', () => {
      vi.stubGlobal('localStorage', {});
      expect(getUserName()).toBeNull();
      expect(getUserId()).toBeNull();
      expect(getUserEmail()).toBeNull();
    });
  });

  /**
   * What an endpoint is allowed to send. `prepareHeaders` spreads exactly
   * this onto the outgoing request, so an empty object means no credentials
   * leave the browser.
   */
  describe('getAuthHeaders', () => {
    beforeEach(() => {
      localStorageMock._setStore({
        edx_token: 'edx-jwt-value',
        dm_token: 'dm-token-value',
        axd_token: 'axd-token-value',
      });
    });

    // The LMS answers a stale or absent JWT with a 401 rather than ignoring
    // it, and this endpoint is read to build a sign-in screen — so the caller
    // may legitimately have no session at all.
    it('sends nothing for getIntegratedSsoProviders', () => {
      expect(getAuthHeaders(SERVICES.LMS, 'getIntegratedSsoProviders')).toEqual(
        {},
      );
    });

    it('still sends the edX JWT for other LMS endpoints', () => {
      expect(getAuthHeaders(SERVICES.LMS, 'getUserTenants')).toEqual({
        Authorization: 'JWT edx-jwt-value',
      });
    });

    it('still sends the DM token for DM endpoints', () => {
      expect(getAuthHeaders(SERVICES.DM, 'getSomething')).toEqual({
        Authorization: 'Token dm-token-value',
      });
    });

    // AXD-marked endpoints are Data Manager endpoints, and the DM accepts the
    // DM token on all of them (iblai-platform#3086).
    it('sends the DM token for AXD endpoints', () => {
      expect(getAuthHeaders(SERVICES.AXD, 'getTenantMetadata')).toEqual({
        Authorization: 'Token dm-token-value',
      });
    });

    // The exemption is by endpoint, not by service: another service must not
    // inherit it just because the names happen to collide.
    it('exempts only the named endpoint, whatever the service', () => {
      expect(getAuthHeaders(SERVICES.DM, 'getIntegratedSsoProviders')).toEqual(
        {},
      );
      expect(
        getAuthHeaders(SERVICES.LMS, 'getIntegratedSsoProvidersExtra'),
      ).toEqual({
        Authorization: 'JWT edx-jwt-value',
      });
    });

    it('sends the DM token for an unknown service', () => {
      expect(getAuthHeaders('other' as SERVICES)).toEqual({
        Authorization: 'Token dm-token-value',
      });
    });

    it('authenticates when the endpoint name is unknown', () => {
      expect(getAuthHeaders(SERVICES.LMS)).toEqual({
        Authorization: 'JWT edx-jwt-value',
      });
    });
  });

  describe('iblFetchBaseQuery', () => {
    const url = '/api/ai-mentor/orgs/acme/spend-caps/status/alice/';
    const api = {
      signal: new AbortController().signal,
      abort: vi.fn(),
      dispatch: vi.fn(),
      getState: vi.fn(),
      extra: undefined,
      endpoint: 'getSpendCapStatus',
      type: 'query',
    } as unknown as BaseQueryApi;
    const query = async () =>
      iblFetchBaseQuery({ url, service: SERVICES.DM }, api, {});
    const respond = (status: number, body: unknown) =>
      vi.stubGlobal(
        'fetch',
        vi.fn(
          async () =>
            new Response(JSON.stringify(body), {
              status,
              headers: { 'content-type': 'application/json' },
            }),
        ),
      );
    let consoleError: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      vi.stubGlobal('localStorage', localStorageMock);
    });

    it('logs a failed request once, with its address and status', async () => {
      respond(401, { detail: 'Not allowed.' });

      await expect(query()).rejects.toThrow(new Error('Not allowed.'));

      expect(consoleError).toHaveBeenCalledTimes(1);
      expect(JSON.parse(consoleError.mock.calls[0][0] as string)).toEqual({
        context: 'iblFetchBaseQuery',
        url,
        status: 401,
        error: 'Not allowed.',
      });
    });

    it('throws the same errors as before', async () => {
      respond(500, { message: 'Down for maintenance.' });
      await expect(query()).rejects.toThrow(new Error('Down for maintenance.'));

      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('Bad gateway', { status: 502 })),
      );
      await expect(query()).rejects.toThrow(new Error('Bad gateway'));

      respond(500, { detail: '' });
      await expect(query()).rejects.toThrow(new Error('Unknown server error'));

      respond(500, { unexpected: true });
      await expect(query()).rejects.toThrow(new Error('Unknown server error'));
    });

    it('keys different statuses on the same address apart', async () => {
      const keyFor = async (status: number) => {
        respond(status, { detail: 'x' });
        consoleError.mockClear();
        await query().catch(() => {});
        return fingerprintFor(consoleError.mock.calls[0][0] as string);
      };
      const unauthorized = await keyFor(401);

      expect(unauthorized).toEqual([
        'iblFetchBaseQuery',
        '/api/ai-mentor/orgs/:org/spend-caps/status/:user/',
        '401',
      ]);
      expect(await keyFor(500)).not.toEqual(unauthorized);
    });

    it('logs an error that never reached the server once, and rethrows it', async () => {
      const broken = new TypeError('no address');
      vi.mocked(config.dmUrl).mockImplementationOnce(() => {
        throw broken;
      });

      await expect(query()).rejects.toBe(broken);

      expect(consoleError).toHaveBeenCalledTimes(1);
      expect(JSON.parse(consoleError.mock.calls[0][0] as string)).toMatchObject(
        { context: 'iblFetchBaseQuery', url, error: 'TypeError: no address' },
      );
    });

    it('rethrows whatever else was thrown, logged as it is', async () => {
      vi.mocked(config.dmUrl).mockImplementationOnce(() => {
        throw 'plain';
      });

      await expect(query()).rejects.toBe('plain');
      expect(JSON.parse(consoleError.mock.calls[0][0] as string).error).toBe(
        'plain',
      );
    });

    it('returns the data of a successful request', async () => {
      respond(200, { ok: true });
      await expect(query()).resolves.toEqual({ data: { ok: true } });
      expect(consoleError).not.toHaveBeenCalled();
    });
  });
});
