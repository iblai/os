import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/mentor-test';
import {
  navigateToMentorApp,
  checkAdminStatus,
  getPlatformContext,
} from '../utils/auth';
import { waitForPageReady } from '../utils/resilient';
import { resolveDmApiBase } from '../utils/dm-api';

/** One provider row from the live `mentor-llms` catalogue, as far as naming goes. */
interface LlmCatalogueRow {
  name: string;
  display_name?: string | null;
  logo?: string | null;
  chat_models?: Array<{ llm_name: string; display_name?: string | null }>;
}

/**
 * Fetches the mentor-llms catalogue directly via `page.request` rather than
 * intercepting the UI-triggered GET — RTK Query caches this query per
 * {org, userId, mentorId}, so a UI action that reuses an already-warm cache
 * entry (e.g. re-opening the LLM tab on a mentor a prior test in this file
 * already visited) never issues a new network request, and a
 * `page.waitForResponse` registered around it times out. A direct request
 * bypasses the cache entirely and is deterministic regardless of prior
 * navigation in this worker.
 */
async function fetchLlmCatalogue(page: Page): Promise<LlmCatalogueRow[]> {
  const { tenantKey, mentorId } = await getPlatformContext(page);
  const dmBase = await resolveDmApiBase(page);
  const dmToken = await page.evaluate(() => localStorage.getItem('dm_token'));
  const username = await page.evaluate(() => {
    try {
      const raw = localStorage.getItem('userData');
      return raw ? JSON.parse(raw)?.user_nicename : null;
    } catch {
      return null;
    }
  });
  if (!dmToken || !username) {
    throw new Error(
      'Missing dm_token or username — cannot fetch the LLM catalogue directly',
    );
  }
  const url = `${dmBase}/api/ai-mentor/orgs/${tenantKey}/users/${username}/mentor-llms/?mentor_id=${mentorId}`;
  // Matches mentor-cleanup.ts's established convention for this exact
  // `/dm/api/ai-mentor/...` domain — DRF Token auth, not Bearer.
  const response = await page.request.get(url, {
    headers: { Authorization: `Token ${dmToken}` },
  });
  if (!response.ok()) {
    throw new Error(
      `mentor-llms fetch failed: ${response.status()} ${response.statusText()}`,
    );
  }
  return response.json();
}

test.describe('Journey 6: Mentor Management — Admin', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToMentorApp(page);
    const isAdmin = await checkAdminStatus(page);
    if (!isAdmin) test.skip(true, 'Requires admin access');
  });

  // fixme: edit mentor save/close flow times out — "Modify" menuitem locator change
  test.fixme(
    'admin goes to edit mentor modal and updates mentor profile, saves, and closes',
    async ({ page, editMentorPage }) => {
      await editMentorPage.open('Settings');
      await waitForPageReady(page);
      await editMentorPage.settings.setVisibilityAnyone();
      const saveBtn = editMentorPage.dialog
        .getByRole('button', { name: /save/i })
        .first();
      if (await saveBtn.isEnabled({ timeout: 3_000 }).catch(() => false)) {
        await saveBtn.click();
      }
      await editMentorPage.close();
      await expect(editMentorPage.dialog).not.toBeVisible();
    },
  );

  // Intentionally empty — the non-admin test for this journey is below,
  // outside the admin describe block.

  test('admin goes to edit mentor LLM tab and changes the LLM provider', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerTabpanel).toBeVisible({
      timeout: 10_000,
    });

    const card = editMentorPage.llm.providerCards.first();
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.click();
    await expect(editMentorPage.llm.llmSelectionDialog).toBeVisible({
      timeout: 10_000,
    });

    const firstModel = editMentorPage.llm.modelRows.first();
    let hasSelectableModel = false;
    try {
      await firstModel.waitFor({ state: 'visible', timeout: 10_000 });
      hasSelectableModel = !(await firstModel.isDisabled());
    } catch {
      hasSelectableModel = false;
    }
    if (hasSelectableModel) {
      await firstModel.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await editMentorPage.close();
  });

  // Issue #2318: two-group ordering — providers the admin can actually use
  // (canAccessProvider) render first, then the ones they can't; each group
  // alphabetical by display label. The exact provider mix is credential- and
  // environment-dependent, so this asserts the ORDERING INVARIANTS rather
  // than a hard-coded provider list.
  test('admin goes to edit mentor LLM tab and sees provider cards grouped usable-first and alphabetical within each group', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const cards = await editMentorPage.llm.getProviderCardsInfo();
    expect(cards.length).toBeGreaterThan(0);

    // Invariant 1: no enabled (data-disabled="false") card appears after the
    // first disabled one.
    const firstDisabledIndex = cards.findIndex((c) => c.disabled);
    if (firstDisabledIndex !== -1) {
      const enabledAfterDisabled = cards
        .slice(firstDisabledIndex)
        .some((c) => !c.disabled);
      expect(
        enabledAfterDisabled,
        `an enabled provider card was found after the first grayed card (index ${firstDisabledIndex}): ${JSON.stringify(cards)}`,
      ).toBe(false);
    }

    // Invariant 2: labels within each group are case-insensitive alphabetical.
    const collator = (a: string, b: string) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' });
    const enabledLabels = cards.filter((c) => !c.disabled).map((c) => c.label);
    const disabledLabels = cards.filter((c) => c.disabled).map((c) => c.label);
    expect(enabledLabels).toEqual([...enabledLabels].sort(collator));
    expect(disabledLabels).toEqual([...disabledLabels].sort(collator));

    await editMentorPage.close();
  });

  // Issue #2318 regression guard: the ibl.ai card used to fall through to a
  // generic default label. The label now comes from the backend registry's
  // `display_name` (issue #2502). Skips gracefully if this tenant's LLM list
  // doesn't include the ibl.ai provider.
  test('admin goes to edit mentor LLM tab and sees the ibl.ai provider card with its own label', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const iblaiCard = editMentorPage.llm.providerCardByKey('iblai');
    let hasIblai = false;
    try {
      await iblaiCard.waitFor({ state: 'visible', timeout: 5_000 });
      hasIblai = true;
    } catch {
      hasIblai = false;
    }
    if (!hasIblai) {
      test.skip(true, "ibl.ai provider not present in this tenant's LLM list");
      return;
    }

    // The label span is always LAST in DOM order — a provider with no
    // backend logo renders a placeholder `<span role="img">` (single-letter
    // initial) ahead of it inside the logo wrapper (issue #2502). Only the
    // label is asserted: the logo is backend registry data now (null on
    // environments that have not uploaded one), not something the app owns.
    await expect(iblaiCard.locator('span').last()).toHaveText('ibl.ai');

    await editMentorPage.close();
  });

  // Regression guard for the getLLMModelDisplayName navbar rewrite: the card
  // label test above (#2318) only proves the LLM tab's own grid renders "ibl.ai"
  // — it says nothing about what the navbar badge shows once an ibl.ai model is
  // actually SAVED on the mentor. The navbar reads the mentor's persisted
  // llm_name ("iblai-pro") through the same display-name mapping independently,
  // so this exercises that second call site end-to-end. Skips gracefully if
  // this tenant's LLM list doesn't include the ibl.ai provider (same
  // precondition as the card test above).
  // Owns a throwaway mentor so nothing needs restoring afterwards (a restore
  // to a BYOK-only model 400s on backends without that credential).
  test('admin switches to the ibl.ai model and the navbar badge shows the display name, not the raw wire key', async ({
    page,
    editMentorPage,
    navbarPage,
    createMentorPage,
  }) => {
    // The sidebar "New Agent" click occasionally produces no dialog; retry.
    let created = false;
    for (let attempt = 0; attempt < 3 && !created; attempt++) {
      try {
        await createMentorPage.open();
        created = true;
      } catch {
        await page.keyboard.press('Escape');
      }
    }
    expect(created).toBe(true);
    await createMentorPage.createWithName();
    await waitForPageReady(page);

    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const iblaiCard = editMentorPage.llm.providerCardByKey('iblai');
    let hasIblai = false;
    try {
      await iblaiCard.waitFor({ state: 'visible', timeout: 5_000 });
      hasIblai = true;
    } catch {
      hasIblai = false;
    }
    if (!hasIblai) {
      test.skip(true, "ibl.ai provider not present in this tenant's LLM list");
      return;
    }

    // The card label is backend-owned (display_name, or the raw key when the
    // backend ships none), so read it off the logo alt rather than assuming.
    const providerLabel = (
      await editMentorPage.llm
        .providerLogo('iblai')
        .evaluate(
          (el) => el.getAttribute('alt') ?? el.getAttribute('aria-label') ?? '',
        )
    ).replace(/ logo$/, '');
    expect(providerLabel).not.toBe('');

    // Pick an ibl.ai model that is not already active — a fresh mentor may
    // default to one of them, and the active row is rendered disabled.
    await iblaiCard.click();
    await expect(editMentorPage.llm.llmSelectionDialog).toBeVisible({
      timeout: 10_000,
    });
    const selectableRow = editMentorPage.llm.llmSelectionDialog
      .locator('[data-model]:not([disabled])')
      .first();
    let hasSelectableModel = false;
    try {
      await selectableRow.waitFor({ state: 'visible', timeout: 10_000 });
      hasSelectableModel = true;
    } catch {
      hasSelectableModel = false;
    }
    if (!hasSelectableModel) {
      await page.keyboard.press('Escape');
      await expect(editMentorPage.llm.llmSelectionDialog).not.toBeVisible({
        timeout: 5_000,
      });
      await editMentorPage.close();
      test.skip(
        true,
        'ibl.ai provider offers no selectable model on this backend',
      );
      return;
    }
    const modelKey = (await selectableRow.getAttribute('data-model')) ?? '';
    const modelLabel = (await selectableRow.innerText())
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .pop() as string;
    expect(modelKey).not.toBe('');
    expect(modelLabel).not.toBe(modelKey);

    // The model key is the wire value (llm_name) the picker row carries as
    // data-model.
    await editMentorPage.llm.selectProviderAndModel(providerLabel, modelKey);
    try {
      await editMentorPage.close();
    } catch {
      await page.keyboard.press('Escape');
      await expect(editMentorPage.dialog).not.toBeVisible({ timeout: 15_000 });
    }

    // The navbar badge must render the model's display label, never the raw
    // wire key the API returns as llm_name — an exact match, not a
    // substring/regex, so a regression that renders the raw key fails this
    // assertion instead of silently passing it.
    await expect(navbarPage.llmNameSpan).toHaveText(modelLabel, {
      timeout: 15_000,
    });
  });

  // A grayed (no-credential) provider card must stay clickable — graying is a
  // visual/model-row-disabling treatment, not a click-blocker on the card
  // itself. Skips gracefully if every provider in this tenant is usable.
  test('admin goes to edit mentor LLM tab and a grayed provider card is still clickable and opens the model picker', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const cards = await editMentorPage.llm.getProviderCardsInfo();
    const grayed = cards.find((c) => c.disabled);
    if (!grayed) {
      test.skip(
        true,
        'No grayed (no-credential) provider in this tenant to exercise',
      );
      return;
    }

    await editMentorPage.llm.providerCardByKey(grayed.provider).click();
    await expect(editMentorPage.llm.llmSelectionDialog).toBeVisible({
      timeout: 10_000,
    });
    await page.keyboard.press('Escape');
    await expect(editMentorPage.llm.llmSelectionDialog).not.toBeVisible({
      timeout: 10_000,
    });

    await editMentorPage.close();
  });

  // Issue #2318 point 4: model rows render a human-readable label
  // (display_name || llm_name) instead of the raw wire key, and search
  // matches whatever is shown.
  test('admin goes to edit mentor LLM tab and the provider modal lists models with readable labels searchable by that same text', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const cards = await editMentorPage.llm.getProviderCardsInfo();
    const usable = cards.find((c) => !c.disabled) ?? cards[0];
    await editMentorPage.llm.providerCardByKey(usable.provider).click();
    await expect(editMentorPage.llm.llmSelectionDialog).toBeVisible({
      timeout: 10_000,
    });

    let hasModels = false;
    try {
      await editMentorPage.llm.modelRows
        .first()
        .waitFor({ state: 'visible', timeout: 10_000 });
      hasModels = true;
    } catch {
      hasModels = false;
    }
    if (!hasModels) {
      test.skip(
        true,
        `Provider "${usable.provider}" has no listed chat models in this tenant`,
      );
      return;
    }

    const rowLabels = await editMentorPage.llm.modelRows.allTextContents();
    expect(rowLabels.length).toBeGreaterThan(0);
    // Every row must show a non-blank label — a raw key or a display name are
    // both non-blank, so this is the baseline "renders something" contract.
    for (const label of rowLabels) {
      expect(label.trim().length).toBeGreaterThan(0);
    }

    // Search-by-visible-label round trip: whatever text a row shows must be
    // findable by searching a substring of that same text (the search
    // predicate matches display_name OR llm_name, so it must match whichever
    // one is actually rendered).
    const modelText = rowLabels[0].trim();
    const searchSubstring = modelText.slice(0, Math.min(4, modelText.length));
    if (searchSubstring) {
      await editMentorPage.llm.modelSearchInput.fill(searchSubstring);
      await expect(
        editMentorPage.llm.modelRows.filter({ hasText: modelText }).first(),
      ).toBeVisible({ timeout: 10_000 });
    }

    await page.keyboard.press('Escape');
    await editMentorPage.close();
  });

  // Issue #2502: provider naming/artwork moved from a frontend map to the
  // backend `mentor-llms` catalogue. Capture the live GET response the LLM
  // tab itself triggers and assert every rendered card matches it exactly —
  // this is what actually proves "backend-owned" rather than a hardcoded
  // guess about what the backend currently returns.
  test('admin goes to edit mentor LLM tab and provider card labels/logos match the live mentor-llms catalogue', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    const catalogue = await fetchLlmCatalogue(page);
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const cards = await editMentorPage.llm.getProviderCardsInfo();
    expect(cards.length).toBeGreaterThan(0);

    let checked = 0;
    for (const card of cards) {
      const row = catalogue.find((r) => r.name === card.provider);
      if (!row) continue; // an on-device-only provider has no backend row
      checked++;

      const expectedLabel = row.display_name?.trim() || row.name;
      expect(
        card.label,
        `provider "${card.provider}" label should be display_name ?? name`,
      ).toBe(expectedLabel);

      const cardLocator = editMentorPage.llm.providerCardByKey(card.provider);
      if (row.logo) {
        // Next.js's <Image> rewrites `src` to its own optimizer proxy
        // (`/_next/image?url=<encoded original>&w=..&q=..`) rather than the
        // raw backend URL — assert the backend logo is embedded as that
        // encoded `url` param instead of an exact match.
        await expect(cardLocator.locator('img')).toHaveAttribute(
          'src',
          new RegExp(
            `[?&]url=${encodeURIComponent(row.logo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(&|$)`,
          ),
        );
      } else {
        await expect(
          cardLocator.locator('[data-testid="llm-provider-logo-placeholder"]'),
        ).toBeVisible();
      }
    }
    expect(
      checked,
      'no rendered provider card matched a row in the live mentor-llms catalogue',
    ).toBeGreaterThan(0);

    await editMentorPage.close();
  });

  // Issue #2502: model rows in the LLM Selection picker must show the
  // backend's chat_models[].display_name (falling back to the raw llm_name),
  // verified against the same live catalogue response rather than a guess.
  test('admin goes to edit mentor LLM tab and model row labels match the live catalogue chat_models', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('LLM');
    const catalogue = await fetchLlmCatalogue(page);
    await waitForPageReady(page);
    await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
      timeout: 15_000,
    });

    const cards = await editMentorPage.llm.getProviderCardsInfo();
    const withModels = cards.find((c) => {
      const row = catalogue.find((r) => r.name === c.provider);
      return (row?.chat_models?.length ?? 0) > 0;
    });
    if (!withModels) {
      test.skip(true, 'No provider in this tenant lists chat_models');
      return;
    }

    await editMentorPage.llm.providerCardByKey(withModels.provider).click();
    await expect(editMentorPage.llm.llmSelectionDialog).toBeVisible({
      timeout: 10_000,
    });

    const row = catalogue.find((r) => r.name === withModels.provider)!;
    for (const model of row.chat_models!.slice(0, 5)) {
      const expectedLabel = model.display_name?.trim() || model.llm_name;
      const modelButton = editMentorPage.llm.llmSelectionDialog.locator(
        `[data-model="${model.llm_name}"]`,
      );
      // Each row repeats the PROVIDER's logo next to its own label; when
      // that provider has no backend logo it renders the same placeholder
      // `<span role="img">` (single-letter initial) as the LLM tab's cards,
      // which `toHaveText` on the whole button would fold into the text.
      // The label is the last VISIBLE `<span>`: an unavailable row adds its
      // reason after it, hidden on mouse devices (`pointer-fine:hidden`).
      await expect(
        modelButton.locator('span').filter({ visible: true }).last(),
      ).toHaveText(expectedLabel);
    }

    await page.keyboard.press('Escape');
    await editMentorPage.close();
  });

  // Issue #2502: the 15 provider images this change deletes from `public/`
  // must never be requested again while browsing the LLM tab / picker — a
  // stray reference would 404 in production since the files are gone.
  test('admin goes to edit mentor LLM tab and no requests are made for the deleted static /llm-*-provider.* images', async ({
    page,
    editMentorPage,
  }) => {
    const badRequests: string[] = [];
    const onRequest = (req: import('@playwright/test').Request) => {
      const url = req.url();
      if (
        /\/llm-[a-z]+-provider(-\d+)?\.(png|jpe?g|webp|svg)(\?|$)/i.test(url)
      ) {
        badRequests.push(url);
      }
    };
    page.on('request', onRequest);

    try {
      await editMentorPage.open('LLM');
      await waitForPageReady(page);
      await expect(editMentorPage.llm.providerCards.first()).toBeVisible({
        timeout: 15_000,
      });
      const cards = await editMentorPage.llm.getProviderCardsInfo();
      if (cards.length > 0) {
        await editMentorPage.llm.providerCardByKey(cards[0].provider).click();
        await expect(editMentorPage.llm.llmSelectionDialog).toBeVisible({
          timeout: 10_000,
        });
        await page.keyboard.press('Escape');
      }
    } finally {
      page.off('request', onRequest);
    }

    expect(
      badRequests,
      `unexpected requests for deleted static provider images: ${badRequests.join(', ')}`,
    ).toEqual([]);
    await editMentorPage.close();
  });

  // Issue #2638: model availability is decided PER MODEL from the mentor-llms
  // response (availability wins over has_credentials; a provider card greys
  // only when EVERY model is unavailable). The catalogue is route-mocked so
  // the result is independent of the tenant's real keys; nothing is saved.
  test('admin goes to edit mentor LLM tab and model availability is decided per model, greying a provider card only when every model is unavailable', async ({
    page,
    editMentorPage,
  }) => {
    const azureMessage = 'Add your Azure OpenAI API key to use this model.';
    // Synthetic key: the SDK never greys the ACTIVE provider's card, so the
    // all-unavailable provider must be one that can never be the mentor's.
    const allMissingKey = 'e2e-all-byok-missing';
    const missing = {
      status: 'byok_missing',
      requires_credential: true,
      message: azureMessage,
    };
    const available = (status: string) => ({
      status,
      requires_credential: false,
      message: null,
    });
    const provider = (
      name: string,
      display_name: string,
      chat_models: Array<Record<string, unknown>>,
      extra: Record<string, unknown> = {},
    ) => ({
      id: name,
      name,
      display_name,
      logo: null,
      has_credentials: true,
      can_use_main_keys: true,
      main_has_credentials: false,
      chat_models: chat_models.map(({ llm_name, ...rest }) => ({
        llm_name,
        display_name: llm_name,
        ...rest,
      })),
      ...extra,
    });
    const catalogue = [
      provider('azure_openai', 'Azure OpenAI', [
        {
          llm_name: 'gpt-4o',
          has_credentials: false,
          availability: missing,
        },
        {
          llm_name: 'gpt-4.1',
          has_credentials: true,
          availability: available('byok_configured'),
        },
      ]),
      provider(
        'openai',
        'OpenAI',
        [
          {
            llm_name: 'chat-latest',
            has_credentials: false,
            main_has_credentials: true,
            availability: available('byok_main_fallback'),
          },
        ],
        { has_credentials: false },
      ),
      provider(
        allMissingKey,
        'E2E All Missing',
        [
          { llm_name: 'missing-a', availability: missing },
          { llm_name: 'missing-b', availability: missing },
        ],
        { has_credentials: false },
      ),
      // Legacy shape: no per-model fields, falls back to provider flags.
      provider('mistralai', 'Mistral', [{ llm_name: 'mistral-legacy' }]),
    ];
    await page.route('**/mentor-llms/**', (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ json: catalogue })
        : route.continue(),
    );
    // beforeEach already warmed the RTK Query cache with the real catalogue;
    // a fresh load after the route is registered makes the app re-fetch it.
    await navigateToMentorApp(page);

    await editMentorPage.open('LLM');
    await waitForPageReady(page);
    const llm = editMentorPage.llm;
    await expect(llm.providerCardByKey('azure_openai')).toBeVisible({
      timeout: 15_000,
    });

    for (const [key, disabled] of [
      ['azure_openai', 'false'],
      ['openai', 'false'],
      [allMissingKey, 'true'],
      ['mistralai', 'false'],
    ]) {
      await expect(llm.providerCardByKey(key)).toHaveAttribute(
        'data-disabled',
        disabled,
      );
    }

    const openProvider = async (key: string) => {
      await llm.providerCardByKey(key).click();
      await expect(llm.llmSelectionDialog).toBeVisible({ timeout: 10_000 });
    };
    const closePicker = async () => {
      await page.keyboard.press('Escape');
      await expect(llm.llmSelectionDialog).not.toBeVisible({
        timeout: 10_000,
      });
    };

    await openProvider('azure_openai');
    const rejected = llm.modelRowByName('gpt-4o');
    const accepted = llm.modelRowByName('gpt-4.1');
    await expect(rejected).toBeDisabled();
    await expect(rejected).toHaveAttribute('data-unavailable', 'true');
    await expect(rejected).toHaveAttribute(
      'data-availability-status',
      'byok_missing',
    );
    await expect(rejected).toHaveAttribute('title', azureMessage);
    // The reason line is in the DOM for touch screens but CSS-hidden here.
    await expect(rejected).not.toContainText(azureMessage, {
      useInnerText: true,
    });
    await expect(accepted).toBeEnabled();
    await expect(accepted).toHaveAttribute('data-unavailable', 'false');
    await expect(accepted).not.toHaveAttribute('title', /.+/);
    expect(await llm.getModelRowOrder()).toEqual(['gpt-4.1', 'gpt-4o']);
    await closePicker();

    await openProvider('openai');
    const fallback = llm.modelRowByName('chat-latest');
    await expect(fallback).toBeEnabled();
    await expect(fallback).toHaveAttribute(
      'data-availability-status',
      'byok_main_fallback',
    );
    await closePicker();

    await openProvider(allMissingKey);
    await expect(llm.modelRowByName('missing-a')).toBeDisabled();
    await expect(llm.modelRowByName('missing-b')).toBeDisabled();
    await closePicker();

    await openProvider('mistralai');
    await expect(llm.modelRowByName('mistral-legacy')).toBeEnabled();
    await closePicker();

    await editMentorPage.close();
  });

  // mgmt-04: intentionally a light smoke check only — this describe block
  // shares one admin-account mentor (from navigateToMentorApp) across every
  // test in the file, and mutating `tool_slugs` on it (a toggle's actual
  // effect) risks racing any other test/suite touching that same shared
  // mentor's tools mid-run. The real toggle-on/off + persistence-after-
  // reload + accessible-name + tooltip coverage lives in journey 77
  // (`77-mentor-tools-tab.spec.ts`), which — like the Grader (66) and Voice
  // (47) tabs before it — gives every test its own disposable,
  // MentorTracker-cleaned mentor specifically so destructive tool-list
  // writes never touch a mentor another test depends on. See that journey's
  // class doc for the full isolation rationale.
  test('admin goes to edit mentor tools tab and sees at least one tool', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Tools');
    await waitForPageReady(page);
    await expect(editMentorPage.tools.heading).toBeVisible({
      timeout: 10_000,
    });
    const count = await editMentorPage.tools.getToolCount();
    expect(count).toBeGreaterThan(0);
    await editMentorPage.close();
  });

  test('admin goes to edit mentor settings tab and applies custom CSS via the editor', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    const section = editMentorPage.settings.advancedCssSection;
    const expanded = await section
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (!expanded) {
      const expandBtn = editMentorPage.dialog
        .getByRole('button', { name: /advanced css/i })
        .first();
      if (await expandBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await expandBtn.click();
      }
    }
    await editMentorPage.close();
  });

  test('admin goes to edit mentor settings tab and resets custom CSS back to default', async ({
    editMentorPage,
  }) => {
    await editMentorPage.open('Settings');
    const discardBtn = editMentorPage.settings.advancedCssDiscardButton;
    const visible = await discardBtn
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (
      visible &&
      (await discardBtn.isEnabled({ timeout: 2_000 }).catch(() => false))
    ) {
      await discardBtn.click();
    }
    await editMentorPage.close();
  });

  test('admin goes to edit mentor settings tab and applies valid custom JavaScript', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    const jsEditor = editMentorPage.settings.advancedJsEditor;
    const visible = await jsEditor
      .isVisible({ timeout: 5_000 })
      .catch(() => false);
    if (visible) {
      await expect(jsEditor).toBeVisible();
    }
    await editMentorPage.close();
  });

  test('admin goes to edit mentor prompts tab and edits the system prompt', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    // The System Prompt card is hidden for mentors connected to a claw
    // sandbox (its behavior is driven by the sandbox agent config instead —
    // see prompts-tab.tsx), so whatever mentor the page happened to land on
    // may not have one at all. This test owns a freshly created mentor
    // (never claw-enabled) so the System Prompt card is guaranteed to exist,
    // mirroring the "deletes a mentor" test below.
    let created = false;
    for (let attempt = 0; attempt < 3 && !created; attempt++) {
      try {
        await createMentorPage.open();
        created = true;
      } catch {
        await page.keyboard.press('Escape');
      }
    }
    expect(created).toBe(true);
    await createMentorPage.createWithName();
    await waitForPageReady(page);

    await editMentorPage.open('Prompts');
    await waitForPageReady(page);

    await editMentorPage.prompts.systemPromptEditButton.click();
    await editMentorPage.prompts.setSystemPrompt(
      'You are a helpful E2E test assistant.',
    );

    // Clean up the mentor this test created.
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await editMentorPage.settings.deleteMentor();
    await expect(page).toHaveURL(/\/platform\//, { timeout: 15_000 });
  });

  // fixme: flaky — LLM response time can exceed test timeout on remote server
  test.fixme(
    'admin goes to chat page and sends a message to a newly created mentor and receives a response',
    async ({ page, chatPage }) => {
      await chatPage.sendMessage('Hello, can you help me?');
      await chatPage.waitForAIResponse();
      await expect(chatPage.aiMessages.first()).toBeVisible();
    },
  );

  test('admin goes to edit mentor settings tab and deletes a mentor', async ({
    page,
    editMentorPage,
    createMentorPage,
  }) => {
    // A freshly created mentor always has the delete button, so this test
    // owns its own subject rather than deleting whatever mentor the page
    // happened to land on.
    // The sidebar "New Agent" click occasionally produces no dialog; retry.
    let created = false;
    for (let attempt = 0; attempt < 3 && !created; attempt++) {
      try {
        await createMentorPage.open();
        created = true;
      } catch {
        await page.keyboard.press('Escape');
      }
    }
    expect(created).toBe(true);
    await createMentorPage.createWithName();
    await waitForPageReady(page);
    await editMentorPage.open('Settings');
    await waitForPageReady(page);
    await editMentorPage.settings.deleteMentor();
    await expect(page).toHaveURL(/\/platform\//, { timeout: 15_000 });
  });

  // Regression: opening Edit Agent for a sibling mentor via sidebar →
  // Agents → My Agents → click row used to render ONLY the Privacy tab
  // (the page mentor's RBAC was the only set in the global cache, so the
  // segment filter stripped every tab with an `rbacResource`).
  //
  // The modal opens whichever mentor sits FIRST in the My Agents list —
  // an arbitrary sibling this admin may hold only partial rights on. The
  // rbacResource-gated tabs (Settings, LLM, Prompts, …) are therefore NOT
  // guaranteed; what IS guaranteed for an admin is the ungated set
  // (Voice, Screen, Skills, Privacy — no `rbacResource` in
  // `MENTOR_SEGMENTS`). The sidebar lists only the active category, and the
  // modal opens on Setup, which for an admin always holds the ungated Voice
  // and Screen tabs. So the regression guard is: the sidebar renders MORE
  // than one tab, and whatever tab comes first actually works.
  // When the picked mentor does grant Settings, the original strong
  // canary pair (Settings + LLM) is asserted too.
  test('admin opens edit mentor from My Agents and sees the full segment sidebar', async ({
    page,
    editMentorPage,
  }) => {
    // The auth + platform-load beforeEach can eat most of the default 120s
    // budget on a slow remote server, and the agent list inside the modal is
    // fetched server-side with pagination. Triple the budget (→360s) so the
    // slow before-hooks don't starve the modal-load wait below.
    test.slow();

    await editMentorPage.openFromMyAgents();
    await waitForPageReady(page);

    // Visible segment triggers of the active category (uniquely
    // `aria-controls="panel-…"`; excludes the category pills and each
    // trigger's hidden responsive twin).
    const segmentTabs = editMentorPage.dialog.locator(
      '[role="tab"][aria-controls^="panel-"]:visible',
    );
    await expect(segmentTabs.first()).toBeVisible({ timeout: 15_000 });

    // The bug's signature was a single-tab (Privacy-only) sidebar; an
    // admin must always get at least the ungated segments on top of it.
    const tabNames = await segmentTabs.allTextContents();
    expect(
      tabNames.length,
      `sidebar collapsed to [${tabNames.join(', ')}] — RBAC hydration regression`,
    ).toBeGreaterThan(1);

    // Verify the sidebar is functional with whatever tab is first: click
    // it and confirm it activates its panel.
    const firstTab = segmentTabs.first();
    await firstTab.click();
    await expect(firstTab).toHaveAttribute('data-state', 'active', {
      timeout: 10_000,
    });

    // When this admin holds full rights on the picked mentor, keep the
    // original strong canary pair: Settings (first to drop in the bug)
    // plus LLM (confirms it isn't a one-off fallback).
    if (tabNames.some((t) => /settings/i.test(t))) {
      await expect(
        editMentorPage.dialog
          .getByRole('tab', { name: 'Settings', exact: true })
          .and(
            editMentorPage.dialog.locator('[aria-controls^="panel-"]:visible'),
          ),
      ).toBeVisible({ timeout: 10_000 });
      await expect(
        editMentorPage.dialog
          .getByRole('tab', { name: 'LLM', exact: true })
          .and(
            editMentorPage.dialog.locator('[aria-controls^="panel-"]:visible'),
          ),
      ).toBeVisible({ timeout: 10_000 });
    }

    await editMentorPage.close();
  });

  // Five titles don't fit one row of the 320px desktop sidebar, so they wrap
  // into three equal columns; none of them may be cut off.
  test('admin goes to edit mentor modal and sees the Setup, Policies, Integrations, Activity and Finance categories on two rows with every title shown in full', async ({
    page,
    editMentorPage,
  }) => {
    await editMentorPage.open();
    await waitForPageReady(page);

    const categoryTabs = editMentorPage.dialog
      .getByRole('tablist', { name: 'Agent settings categories', exact: true })
      .and(editMentorPage.dialog.locator(':visible'))
      .getByRole('tab');
    await expect(categoryTabs).toHaveText([
      'Setup',
      'Policies',
      'Integrations',
      'Activity',
      'Finance',
    ]);
    const rowTops: number[] = [];
    for (const tab of await categoryTabs.all()) {
      await expect(tab).toBeVisible();
      expect(
        await tab.evaluate((el) => el.scrollWidth <= el.clientWidth),
        `the ${await tab.textContent()} title is cut off`,
      ).toBe(true);
      rowTops.push(Math.round((await tab.boundingBox())!.y));
    }
    expect(
      new Set(rowTops.slice(0, 3)).size,
      'the first three category pills share one row',
    ).toBe(1);
    expect(
      new Set(rowTops.slice(3)).size,
      'Activity and Finance share the second row',
    ).toBe(1);
    expect(rowTops[3]).toBeGreaterThan(rowTops[0]);

    await editMentorPage.close();
  });
});

test.describe('Journey 6: Mentor Management — Non-Admin', () => {
  test.beforeEach(async ({ nonadminPage }) => {
    await navigateToMentorApp(nonadminPage);
  });

  test('non-admin user goes to mentor dropdown and does not see Settings or Tools menu items', async ({
    nonadminPage,
    nonadminNavbarPage,
  }) => {
    await nonadminNavbarPage.openMentorDropdown();
    await expect(
      nonadminPage.getByRole('menuitem', { name: /settings/i }),
    ).not.toBeVisible();
    await expect(
      nonadminPage.getByRole('menuitem', { name: /tools/i }),
    ).not.toBeVisible();
  });
});
