import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';

/**
 * Journey 112 — Certificate pages.
 *
 * A certificate earned on the platform has a page anyone with the link can
 * open and verify (`/certificates/<id>`, alias `/credentials/<id>`), rendered
 * by the SDK's PublicCertificate. The profile's Credentials cards link to it;
 * someone signed in here is taken to the same certificate inside the app
 * (`/platform/<tenant>/credentials/<id>`), where they can add it to their
 * LinkedIn profile. Needs a certificate issued to the test account; without
 * one the journey skips.
 */

const HOST = process.env.MENTOR_NEXTJS_HOST || 'http://localhost:3000';

test.describe.configure({ mode: 'serial', timeout: 300_000 });

test.describe('Journey 112: Certificate pages', () => {
  let publicUrl: string | null = null;

  test("cpg-01: a profile Credentials card links to the certificate's page, which someone signed in sees inside the app with Add to LinkedIn Profile", async ({
    page,
    profilePage,
  }) => {
    await navigateToMentorApp(page);
    await profilePage.open();
    await profilePage.switchToTab('Education');
    await profilePage.switchToSubTab('Credentials');
    await expect(
      profilePage.modal.getByTestId('profile-certificates-loading'),
    ).toHaveCount(0, { timeout: 60_000 });
    const cards = profilePage.modal.getByTestId('profile-certificate');
    if ((await cards.count()) === 0) {
      test.skip(true, 'No certificate issued to this account');
    }
    const href = await cards.first().getByRole('link').getAttribute('href');
    expect(href).toMatch(/^https?:\/\/[^/]+\/certificates\/[^/]+$/);
    publicUrl = href!;
    await profilePage.close();

    await page.goto(publicUrl, { timeout: 120_000 });
    await page.waitForURL(/\/platform\/[^/]+\/credentials\/[^/]+$/, {
      timeout: 120_000,
    });
    await expect(page.getByTestId('public-certificate')).toBeVisible({
      timeout: 120_000,
    });
    await expect(page.getByTestId('public-certificate-verified')).toHaveText(
      'Verified certificate',
    );
    await expect(page.getByTestId('add-to-linkedin')).toHaveAttribute(
      'href',
      /linkedin\.com\/profile\/add/,
    );
    // The tenant's name is printed as the issuer, unless it is a generated key.
    const platformName = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('current_tenant') ?? 'null')
          ?.platform_name ?? '',
    );
    if (platformName && !/^[a-z0-9]{32}$/i.test(platformName)) {
      await expect(page.getByTestId('certificate-issuer')).toHaveText(
        platformName,
      );
      await expect(page.getByTestId('certificate-face-verify')).toContainText(
        `${platformName} confirms`,
      );
    } else {
      await expect(page.getByTestId('certificate-issuer')).toHaveCount(0);
    }
    // Inside the app: the navbar is still there around it.
    await expect(
      page.getByRole('button', { name: 'More options' }),
    ).toBeVisible();
  });

  test('cpg-02: a visitor gets the certificate as a page of its own with share links but no LinkedIn profile button, with share metadata, also at the /credentials alias', async ({
    browser,
  }) => {
    test.skip(!publicUrl, 'No certificate issued to this account');
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const anon = await context.newPage();
    try {
      for (const url of [
        publicUrl!,
        publicUrl!.replace('/certificates/', '/credentials/'),
      ]) {
        await anon.goto(url, { timeout: 120_000 });
        await expect(anon.getByTestId('public-certificate')).toBeVisible({
          timeout: 120_000,
        });
        expect(new URL(anon.url()).pathname).toBe(new URL(url).pathname);
        await expect(
          anon.getByTestId('public-certificate-verified'),
        ).toHaveText('Verified certificate');
        await expect(anon.getByTestId('add-to-linkedin')).toHaveCount(0);
        await expect(
          anon.getByRole('link', { name: 'Share on LinkedIn' }),
        ).toHaveAttribute('href', /linkedin\.com\/sharing/);
        await expect(anon.getByTestId('certificate-face-logo')).toBeVisible();
        // The address is printed without its protocol.
        await expect(
          anon.getByTestId('certificate-face-verify').locator('p').first(),
        ).toHaveText(`Verify at ${publicUrl!.replace(/^https?:\/\//, '')}`);
        // The course opens on the LMS (SkillsAI) app, beside this one.
        const course = anon.getByTestId('certificate-course-link');
        if (await course.count()) {
          await expect(course).toHaveAttribute('href', /\/courses\/[^/]+$/);
          await expect(course).toHaveAttribute('target', '_blank');
        }

        // What LinkedIn, Facebook and X read when the link is shared.
        await expect(anon.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          publicUrl!,
        );
        await expect(anon.locator('meta[property="og:title"]')).toHaveAttribute(
          'content',
          /earned|Certificate/,
        );
        const ogImage = await anon
          .locator('meta[property="og:image"]')
          .getAttribute('content');
        expect(ogImage).toMatch(/\/opengraph-image/);
        const image = await anon.request.get(ogImage!, { timeout: 120_000 });
        expect(image.status()).toBe(200);
        expect(image.headers()['content-type']).toContain('image/png');
      }
    } finally {
      await context.close();
    }
  });

  test('cpg-03: an unknown or revoked certificate says Certificate not found and stays out of the index', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const anon = await context.newPage();
    try {
      await anon.goto(`${HOST}/certificates/does-not-exist`, {
        timeout: 120_000,
      });
      await expect(anon.getByTestId('public-certificate-state')).toContainText(
        'Certificate not found',
        { timeout: 120_000 },
      );
      await expect(anon.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        /noindex/,
      );
    } finally {
      await context.close();
    }
  });
});
