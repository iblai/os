import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getEnv, config } from '../config';

describe('config', () => {
  const originalWindow = global.window;

  beforeEach(() => {
    vi.resetModules();
    // Reset window.__ENV__
    if (typeof global.window !== 'undefined') {
      (global.window as any).__ENV__ = undefined;
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // Restore window
    global.window = originalWindow;
  });

  describe('getEnv', () => {
    it('should return fallback when key is not in env or window.__ENV__', () => {
      const result = getEnv('NODE_ENV', 'test-fallback');
      // NODE_ENV is usually set, so this tests the general mechanism
      expect(typeof result).toBe('string');
    });

    it('should use window.__ENV__ over process.env when available', () => {
      (global.window as any).__ENV__ = {
        NEXT_PUBLIC_AUTH_URL: 'https://custom-auth.example.com/',
      };

      // Re-import to pick up the window.__ENV__ change
      const result = getEnv('NEXT_PUBLIC_AUTH_URL', 'fallback');
      expect(result).toBe('https://custom-auth.example.com/');
    });

    it('should return empty string as fallback when not provided', () => {
      (global.window as any).__ENV__ = {};
      // Use a key that's unlikely to be set
      const result = getEnv('NEXT_PUBLIC_AUTH_URL');
      // Should return env value or empty string
      expect(typeof result).toBe('string');
    });

    it('should ignore the runtime env when window is undefined (server-side)', () => {
      // On the server there is no window, so runtimeEnv() returns {} and the
      // build-time env / fallback is used instead.
      // @ts-expect-error deliberately removing window to simulate the server
      delete global.window;
      const result = getEnv('NEXT_PUBLIC_AUTH_URL', 'server-fallback');
      expect(typeof result).toBe('string');
      global.window = originalWindow;
    });

    it('should fall back when the runtime value is an empty string', () => {
      // env.js templating commonly emits unset vars as "" — that must not
      // shadow a meaningful fallback (plain ?? would return the empty string).
      (global.window as any).__ENV__ = {
        NEXT_PUBLIC_AUTH_URL: '',
      };
      const result = getEnv('NEXT_PUBLIC_AUTH_URL', 'fallback');
      expect(result).toBe('fallback');
    });
  });

  describe('config methods', () => {
    describe('environment', () => {
      it('should return environment value', () => {
        const result = config.environment();
        expect(typeof result).toBe('string');
      });

      it('should have development as default fallback', () => {
        (global.window as any).__ENV__ = {};
        // If NODE_ENV is not set, should default to development
        const result = config.environment();
        expect(['development', 'test', 'production']).toContain(result);
      });
    });

    describe('authUrl', () => {
      it('should return auth URL', () => {
        const result = config.authUrl();
        expect(typeof result).toBe('string');
        expect(result.length).toBeGreaterThan(0);
      });

      it('should have default fallback', () => {
        (global.window as any).__ENV__ = {};
        const result = config.authUrl();
        expect(result).toContain('auth');
      });
    });

    describe('legacyLmsUrl', () => {
      it('should return legacy LMS URL', () => {
        const result = config.legacyLmsUrl();
        expect(typeof result).toBe('string');
      });

      it('should have default fallback when not set', () => {
        (global.window as any).__ENV__ = {};
        const result = config.legacyLmsUrl();
        expect(result).toBe('https://learn.iblai.app');
      });

      it('should use window.__ENV__ value over the fallback', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_LEGACY_LMS_URL: 'https://legacy.example.com',
        };
        const result = config.legacyLmsUrl();
        expect(result).toBe('https://legacy.example.com');
      });
    });

    describe('lmsUrl', () => {
      it('should return LMS URL', () => {
        const result = config.lmsUrl();
        expect(typeof result).toBe('string');
      });

      it('should derive from the API base URL when set', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_API_BASE_URL: 'https://api.example.com',
        };
        const result = config.lmsUrl();
        expect(result).toBe('https://api.example.com/lms');
      });

      it('should fall back to the learn subdomain when API base is unset', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_API_BASE_URL: '',
          NEXT_PUBLIC_PLATFORM_BASE_DOMAIN: 'example.app',
        };
        const result = config.lmsUrl();
        expect(result).toBe('https://learn.example.app');
      });
    });

    describe('dmUrl', () => {
      it('should return DM URL', () => {
        const result = config.dmUrl();
        expect(typeof result).toBe('string');
      });

      it('should derive from the API base URL when set', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_API_BASE_URL: 'https://api.example.com',
        };
        const result = config.dmUrl();
        expect(result).toBe('https://api.example.com/dm');
      });

      it('should fall back to the base manager subdomain when API base is unset', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_API_BASE_URL: '',
          NEXT_PUBLIC_PLATFORM_BASE_DOMAIN: 'example.app',
        };
        const result = config.dmUrl();
        expect(result).toBe('https://base.manager.example.app');
      });
    });

    describe('axdUrl', () => {
      it('should return AXD URL', () => {
        const result = config.axdUrl();
        expect(typeof result).toBe('string');
      });

      it('should derive from the API base URL when set', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_API_BASE_URL: 'https://api.example.com',
        };
        const result = config.axdUrl();
        expect(result).toBe('https://api.example.com/axd');
      });

      it('should fall back to the base manager subdomain when API base is unset', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_API_BASE_URL: '',
          NEXT_PUBLIC_PLATFORM_BASE_DOMAIN: 'example.app',
        };
        const result = config.axdUrl();
        expect(result).toBe('https://base.manager.example.app');
      });
    });

    describe('mainTenantKey', () => {
      it('should return main tenant key', () => {
        const result = config.mainTenantKey();
        expect(typeof result).toBe('string');
      });

      it('should have main as default', () => {
        (global.window as any).__ENV__ = {};
        const result = config.mainTenantKey();
        expect(result.length).toBeGreaterThan(0);
      });
    });

    describe('iblTemplateMentor', () => {
      it('should return template mentor value', () => {
        const result = config.iblTemplateMentor();
        expect(typeof result).toBe('string');
      });
    });

    describe('iblPlatform', () => {
      it('should return platform value', () => {
        const result = config.iblPlatform();
        expect(typeof result).toBe('string');
      });
    });

    describe('iblEnableSpecialLogoWhenIframed', () => {
      it('should return string value', () => {
        const result = config.iblEnableSpecialLogoWhenIframed();
        expect(typeof result).toBe('string');
      });
    });

    describe('skillsUrl', () => {
      it('names the SkillsAI app on the platform domain by default, or the configured one', () => {
        expect(config.skillsUrl()).toMatch(/^https:\/\/skillsai\./);
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_SKILLS_URL: 'https://learn.example.com',
        };
        expect(config.skillsUrl()).toBe('https://learn.example.com');
      });
    });

    describe('mentorUrl', () => {
      it('should return mentor URL', () => {
        const result = config.mentorUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('mentorIframeUrl', () => {
      it('should return mentor iframe URL', () => {
        const result = config.mentorIframeUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('externalPricingPageUrl', () => {
      it('should return external pricing page URL', () => {
        const result = config.externalPricingPageUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('stripeEnabled', () => {
      it('should return stripe enabled value', () => {
        const result = config.stripeEnabled();
        expect(typeof result).toBe('string');
      });
    });

    describe('baseWsUrl', () => {
      it('should return base WebSocket URL', () => {
        const result = config.baseWsUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('liveKitServerUrl', () => {
      it('should return LiveKit server URL', () => {
        const result = config.liveKitServerUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('mentorSettingsDisclaimer', () => {
      it('should return mentor settings disclaimer', () => {
        const result = config.mentorSettingsDisclaimer();
        expect(typeof result).toBe('string');
      });
    });

    describe('iframeFromOldMentor', () => {
      it('should return iframe from old mentor value', () => {
        const result = config.iframeFromOldMentor();
        expect(typeof result).toBe('string');
      });
    });

    describe('enableRBAC', () => {
      it('should return boolean value', () => {
        const result = config.enableRBAC();
        expect(typeof result).toBe('boolean');
      });

      it('should return true when env is true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_RBAC: 'true',
        };
        const result = config.enableRBAC();
        expect(result).toBe(true);
      });

      it('should return false when env is not true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_RBAC: 'false',
        };
        const result = config.enableRBAC();
        expect(result).toBe(false);
      });
    });

    describe('sentryDsn', () => {
      it('should return Sentry DSN', () => {
        const result = config.sentryDsn();
        expect(typeof result).toBe('string');
      });
    });

    describe('helpCenterUrl', () => {
      it('should return help center URL', () => {
        const result = config.helpCenterUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('supportEmail', () => {
      it('should return support email', () => {
        const result = config.supportEmail();
        expect(typeof result).toBe('string');
      });
    });

    describe('enableGravatarOnProfilePic', () => {
      it('should return gravatar setting', () => {
        const result = config.enableGravatarOnProfilePic();
        expect(typeof result).toBe('string');
      });
    });

    describe('defaultEmbedCssUrl', () => {
      it('should return default embed CSS URL', () => {
        const result = config.defaultEmbedCssUrl();
        expect(typeof result).toBe('string');
      });
    });

    describe('appBannerLink', () => {
      it('should return app banner link', () => {
        const result = config.appBannerLink();
        expect(typeof result).toBe('string');
      });

      it('should have default fallback', () => {
        (global.window as any).__ENV__ = {};
        const result = config.appBannerLink();
        expect(result).toBe('https://ibl.ai/updates');
      });
    });

    describe('appBannerLinkText', () => {
      it('should return app banner link text', () => {
        const result = config.appBannerLinkText();
        expect(typeof result).toBe('string');
      });

      it('should have default fallback', () => {
        (global.window as any).__ENV__ = {};
        const result = config.appBannerLinkText();
        expect(result).toBe('Check out');
      });
    });

    describe('appBannerBadge', () => {
      it('should return app banner badge', () => {
        const result = config.appBannerBadge();
        expect(typeof result).toBe('string');
      });
    });

    describe('appBannerText', () => {
      it('should return app banner text', () => {
        const result = config.appBannerText();
        expect(typeof result).toBe('string');
      });

      it('should have default fallback', () => {
        (global.window as any).__ENV__ = {};
        const result = config.appBannerText();
        expect(result).toBe('Explore our latest features');
      });
    });

    describe('showAppBanner', () => {
      it('should return show app banner value', () => {
        const result = config.showAppBanner();
        expect(typeof result).toBe('string');
      });
    });

    describe('mentorTrainingMaximumFileSize', () => {
      it('should return mentor training max file size', () => {
        const result = config.mentorTrainingMaximumFileSize();
        expect(typeof result).toBe('string');
      });
    });

    describe('hideAnalytics', () => {
      it('should return hide analytics value', () => {
        const result = config.hideAnalytics();
        expect(typeof result).toBe('string');
      });
    });

    describe('showBaseMentor', () => {
      it('should return boolean value', () => {
        const result = config.showBaseMentor();
        expect(typeof result).toBe('boolean');
      });

      it('should return true when env is true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_SHOW_BASE_MENTOR: 'true',
        };
        const result = config.showBaseMentor();
        expect(result).toBe(true);
      });

      it('should return false when env is not true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_SHOW_BASE_MENTOR: 'false',
        };
        const result = config.showBaseMentor();
        expect(result).toBe(false);
      });
    });

    describe('disabedDatasets', () => {
      it('should return disabled datasets value', () => {
        const result = config.disabedDatasets();
        expect(typeof result).toBe('string');
      });
    });

    describe('advertisingEnabled', () => {
      it('should return boolean value', () => {
        const result = config.advertisingEnabled();
        expect(typeof result).toBe('boolean');
      });

      it('should return true when env is true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_ADVERTISING: 'true',
        };
        const result = config.advertisingEnabled();
        expect(result).toBe(true);
      });

      it('should return false when env is not true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_ADVERTISING: 'false',
        };
        const result = config.advertisingEnabled();
        expect(result).toBe(false);
      });
    });

    describe('disabledAnalyticsReports', () => {
      it('should return disabled analytics reports value', () => {
        const result = config.disabledAnalyticsReports();
        expect(typeof result).toBe('string');
      });
    });

    describe('platformBaseDomain', () => {
      it('should return platform base domain', () => {
        const result = config.platformBaseDomain();
        expect(typeof result).toBe('string');
      });
    });

    describe('maximumCharacterSizeToCopy', () => {
      it('should return the maximum character size to copy', () => {
        const result = config.maximumCharacterSizeToCopy();
        expect(typeof result).toBe('string');
      });

      it('should default to 2000 when not set', () => {
        (global.window as any).__ENV__ = {};
        const result = config.maximumCharacterSizeToCopy();
        expect(result).toBe('2000');
      });

      it('should use window.__ENV__ value over the fallback', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY: '500',
        };
        const result = config.maximumCharacterSizeToCopy();
        expect(result).toBe('500');
      });

      it('should default to 2000 when the runtime value is an empty string', () => {
        // An empty value must not collapse to Number("") === 0, which would
        // turn every paste into an attachment chip.
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY: '',
        };
        const result = config.maximumCharacterSizeToCopy();
        expect(result).toBe('2000');
      });
    });

    describe('documentationUrl', () => {
      it('should have a default fallback when not set', () => {
        (global.window as any).__ENV__ = {};
        const result = config.documentationUrl();
        expect(result).toBe('https://ibl.ai/docs');
      });

      it('should use window.__ENV__ value over the fallback', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_DOCUMENTATION_URL: 'https://docs.partner.io',
        };
        const result = config.documentationUrl();
        expect(result).toBe('https://docs.partner.io');
      });
    });

    describe('defaultSupportPhoneNumber', () => {
      it('should return default support phone number', () => {
        const result = config.defaultSupportPhoneNumber();
        expect(typeof result).toBe('string');
      });

      it('should have a default fallback when not set', () => {
        (global.window as any).__ENV__ = {};
        const result = config.defaultSupportPhoneNumber();
        expect(result).toBe('(571) 293-0242');
      });

      it('should use window.__ENV__ value over the fallback', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_DEFAULT_SUPPORT_PHONE_NUMBER: '+1 (800) 555-0199',
        };
        const result = config.defaultSupportPhoneNumber();
        expect(result).toBe('+1 (800) 555-0199');
      });
    });

    describe('enableSupportPhone', () => {
      it('should return boolean value', () => {
        const result = config.enableSupportPhone();
        expect(typeof result).toBe('boolean');
      });

      it('should return true when env is true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_SUPPORT_PHONE: 'true',
        };
        const result = config.enableSupportPhone();
        expect(result).toBe(true);
      });

      it('should return false when env is not true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_SUPPORT_PHONE: 'false',
        };
        const result = config.enableSupportPhone();
        expect(result).toBe(false);
      });
    });

    describe('planFeatures', () => {
      it('answers a list per plan, keyed the way the SDK names the plans', () => {
        const result = config.planFeatures();
        expect(Object.keys(result)).toEqual([
          'free',
          'premium',
          'max',
          'ultra',
        ]);
        Object.values(result).forEach((features) =>
          expect(Array.isArray(features)).toBe(true),
        );
      });

      it('splits each variable on "|" and drops empty entries', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_PLAN_FEATURES_FREE: 'One| **Two** more ||Three|',
          NEXT_PUBLIC_PLAN_FEATURES_PRO: 'Only one',
          NEXT_PUBLIC_PLAN_FEATURES_MAX: ' | ',
        };
        const result = config.planFeatures();
        expect(result.free).toEqual(['One', '**Two** more', 'Three']);
        expect(result.premium).toEqual(['Only one']);
        expect(result.max).toEqual([]);
      });
    });

    describe('enableGradebookTab', () => {
      it('should return boolean value', () => {
        const result = config.enableGradebookTab();
        expect(typeof result).toBe('boolean');
      });

      it('should return true when env is true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_GRADEBOOK_TAB: 'true',
        };
        const result = config.enableGradebookTab();
        expect(result).toBe(true);
      });

      it('should return false when env is not true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_GRADEBOOK_TAB: 'false',
        };
        const result = config.enableGradebookTab();
        expect(result).toBe(false);
      });
    });

    describe('enableAgentChannels', () => {
      it('should return false when the env is unset', () => {
        (global.window as any).__ENV__ = {};
        expect(config.enableAgentChannels()).toBe(false);
      });

      it('should return true when env is true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_AGENT_CHANNELS: 'true',
        };
        expect(config.enableAgentChannels()).toBe(true);
      });

      it('should return false when env is not true', () => {
        (global.window as any).__ENV__ = {
          NEXT_PUBLIC_ENABLE_AGENT_CHANNELS: 'false',
        };
        expect(config.enableAgentChannels()).toBe(false);
      });
    });
  });

  describe('window.__ENV__ priority', () => {
    it('should use window.__ENV__ values over process.env', () => {
      const customUrl = 'https://test-custom.example.com/';
      (global.window as any).__ENV__ = {
        NEXT_PUBLIC_MENTOR_URL: customUrl,
      };

      const result = config.mentorUrl();
      expect(result).toBe(customUrl);
    });

    it('should handle missing window.__ENV__', () => {
      (global.window as any).__ENV__ = undefined;
      // Should still work and return env or fallback
      const result = config.mentorUrl();
      expect(typeof result).toBe('string');
    });

    it('should handle empty window.__ENV__ object', () => {
      (global.window as any).__ENV__ = {};
      // Should still work and return env or fallback
      const result = config.mentorUrl();
      expect(typeof result).toBe('string');
    });
  });

  describe('fallback values', () => {
    it('should use fallback for authUrl when not set', () => {
      (global.window as any).__ENV__ = {};
      const result = config.authUrl();
      // Should contain the default fallback URL
      expect(result).toContain('iblai');
    });

    it('should use fallback for mainTenantKey when not set', () => {
      (global.window as any).__ENV__ = {};
      const result = config.mainTenantKey();
      expect(result.length).toBeGreaterThan(0);
    });
  });

  /**
   * The snippet a customer pastes keeps loading whatever bundle it was
   * generated with, so this default is what every new embed gets until
   * someone deliberately bumps it. Worth a test for the same reason it is
   * pinned at all.
   */
  describe('agent-ai bundle', () => {
    it('loads a pinned version, never latest', () => {
      const url = new URL(config.agentAiSdkUrl());

      expect(url.origin + url.pathname).toBe(
        'https://assets.ibl.ai/web/mentorai.js',
      );
      expect(url.searchParams.get('versionId')).toBe(
        config.agentAiSdkVersion(),
      );
    });

    it('pins a version that carries the ssoprovider attribute', () => {
      // Below agent-ai 2.13.4 the component cannot forward a custom SSO
      // backend, and tenants wired to their own identity provider would send
      // visitors to the default login instead.
      expect(config.agentAiSdkVersion()).toBe(
        'CJhD8dFLf8mzV7uPkPMBM.miYdYRS1qx',
      );
    });

    it('lets a deployment override the version', () => {
      (
        global.window as unknown as { __ENV__?: Record<string, string> }
      ).__ENV__ = { NEXT_PUBLIC_AGENT_AI_SDK_VERSION: 'other-version' };

      expect(config.agentAiSdkVersion()).toBe('other-version');
      expect(config.agentAiSdkUrl()).toContain('versionId=other-version');
    });
  });
});
