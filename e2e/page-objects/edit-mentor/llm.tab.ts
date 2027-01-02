import { Page, Locator, expect } from '@playwright/test';
import { UsersModelsDialog } from './users-models.dialog';
import { expectSaved } from '../../utils/save-wait';

/** One provider grid card as rendered by `tabs/llm-tab.tsx`. */
export interface LlmProviderCardInfo {
  /** Raw API provider key from `data-provider` (e.g. "iblai", "bedrock"). */
  provider: string;
  /** Whether the card renders in its grayed/inactive state (`data-disabled`). */
  disabled: boolean;
  /** Visible label text (the display name, e.g. "ibl.ai", "Amazon"). */
  label: string;
}

export class LlmTab {
  readonly page: Page;
  readonly dialog: Locator;

  /** Tenant-wide Users Models editor (admin-only button on this tab). */
  readonly usersModels: UsersModelsDialog;

  /** "Allow In-Chat Model Change" switch at the top of the tab (#2633). */
  readonly inChatModelChangeToggle: Locator;
  /** "Models Users Can Pick" box; only for a tenant admin with the switch on. */
  readonly usersModelsSummary: Locator;
  readonly usersModelsSummaryCount: Locator;

  readonly providerTabpanel: Locator;
  readonly searchProvidersInput: Locator;
  /** Every provider grid card (`data-testid="llm-provider-card"`), in DOM order. */
  readonly providerCards: Locator;
  /** The "LLM Selection" model-picker dialog (a separate portal) opened when a
   * provider card is clicked. */
  readonly llmSelectionDialog: Locator;
  /** The model-picker's own search box (placeholder "Search"), scoped to the dialog. */
  readonly modelSearchInput: Locator;
  /**
   * Cloud/local model rows inside the picker — buttons that render a provider
   * logo `<img>`, which excludes the dialog's own Close (X icon) button.
   */
  readonly modelRows: Locator;

  constructor(page: Page, dialog: Locator) {
    this.page = page;
    this.dialog = dialog;
    this.usersModels = new UsersModelsDialog(page, dialog);
    this.inChatModelChangeToggle = dialog.getByTestId(
      'llm-in-chat-model-change-toggle',
    );
    this.usersModelsSummary = dialog.getByTestId('users-models-summary');
    this.usersModelsSummaryCount = dialog.getByTestId(
      'users-models-summary-count',
    );
    this.providerTabpanel = dialog
      .getByRole('tabpanel', { name: /llm/i, exact: true })
      .first();
    this.searchProvidersInput = dialog.getByPlaceholder(/search providers/i);
    this.providerCards = dialog.locator('[data-testid="llm-provider-card"]');
    this.llmSelectionDialog = page.getByRole('dialog', {
      name: /llm selection/i,
    });
    this.modelSearchInput = this.llmSelectionDialog.getByPlaceholder('Search');
    this.modelRows = this.llmSelectionDialog
      .getByRole('button')
      .filter({ has: page.locator('img') });
  }

  /**
   * Returns the clickable provider card for a given provider (e.g. "OpenAI").
   * Each card renders the provider logo (alt "<Provider> logo") and the
   * provider name; clicking it opens the LLM Selection model picker.
   *
   * `exact: true` is required (issue #2502): Playwright's accessible-name
   * filter is a substring match by default, and a provider with no backend
   * logo now renders a `<span role="img" aria-label="{label} logo">`
   * placeholder — "OpenAI logo" is a substring of "Azure OpenAI logo", so a
   * loose match against "OpenAI" resolves to BOTH the OpenAI card's real
   * `<img>` and the unrelated Azure OpenAI card's placeholder span, a strict
   * mode violation. Exact matching disambiguates them.
   */
  providerCard(providerName: string): Locator {
    return this.dialog.getByRole('img', {
      name: `${providerName} logo`,
      exact: true,
    });
  }

  /**
   * Returns the provider grid card by its raw API key (`data-provider`, e.g.
   * "iblai", "bedrock", "azure_openai") rather than its display label. More
   * robust than {@link providerCard} for asserting on a specific provider's
   * disabled/graying state, since the raw key is stable while the label is a
   * translated/derived display name.
   */
  providerCardByKey(providerKey: string): Locator {
    return this.dialog.locator(
      `[data-testid="llm-provider-card"][data-provider="${providerKey}"]`,
    );
  }

  /**
   * The logo element for a provider card, resolved by raw API key. Provider
   * artwork is backend-owned (`LLMResponse.logo`): when the backend ships a
   * logo URL the card renders a real `<img>`; when it doesn't, it renders a
   * `data-testid="llm-provider-logo-placeholder"` `<span role="img">` with
   * the label's first letter instead — there is no bundled fallback image
   * any more. `getByRole('img', ...)` matches either shape since the
   * placeholder also carries `role="img"`.
   */
  providerLogo(providerKey: string): Locator {
    return this.providerCardByKey(providerKey).getByRole('img');
  }

  /**
   * Snapshots every provider card in DOM (render) order — the data needed to
   * assert the two-group ordering invariant (usable providers first, both
   * groups alphabetical by display label) without depending on which
   * providers happen to have credentials in a given environment.
   */
  async getProviderCardsInfo(): Promise<LlmProviderCardInfo[]> {
    const count = await this.providerCards.count();
    const infos: LlmProviderCardInfo[] = [];
    for (let i = 0; i < count; i++) {
      const card = this.providerCards.nth(i);
      const provider = (await card.getAttribute('data-provider')) ?? '';
      const disabled = (await card.getAttribute('data-disabled')) === 'true';
      // Issue #2502: when the backend ships no logo for a provider, the card
      // renders a `<span role="img">` PLACEHOLDER (single-letter initial)
      // INSIDE the logo wrapper, ahead of the label `<span>` in DOM order —
      // `.first()` would grab that placeholder's single letter instead of
      // the real label for any such provider. The label span is always the
      // LAST `<span>` in the card (a top-level sibling after the logo
      // wrapper closes), regardless of whether a placeholder is present.
      const label = (
        (await card.locator('span').last().textContent()) ?? ''
      ).trim();
      infos.push({ provider, disabled, label });
    }
    return infos;
  }

  /** A model row in the LLM Selection dialog by its wire key (`data-model`). */
  modelRowByName(llmName: string): Locator {
    return this.llmSelectionDialog.locator(`button[data-model="${llmName}"]`);
  }

  /** Wire keys of every model row, in render order. */
  async getModelRowOrder(): Promise<string[]> {
    return this.llmSelectionDialog
      .locator('button[data-model]')
      .evaluateAll((els) =>
        els.map((el) => el.getAttribute('data-model') ?? ''),
      );
  }

  /**
   * Select a provider and a chat model for the mentor.
   *
   * @param providerName Provider display name as shown on the LLM tab card,
   *   e.g. "OpenAI".
   * @param modelKey The model's wire key (`llm_name`), e.g. "gpt-5" — NOT the
   *   label on screen. Rows render the API's `display_name` ("GPT-5"), which is
   *   display data and free to change, so selection goes through the row's
   *   `data-model` attribute instead.
   *
   * Selecting a model saves immediately (a "LLM updated successfully" toast is
   * shown). The LLM Selection dialog stays open after the save, so this method
   * dismisses it before returning so the parent Edit Agent dialog is usable.
   */
  async selectProviderAndModel(
    providerName: string,
    modelKey: string,
  ): Promise<void> {
    // A prior selection can leave the LLM Selection dialog open (e.g. a
    // caller that peeked at its model rows before calling this method) —
    // dismiss it first so the provider-card click below isn't intercepted
    // by the dialog's interaction layer.
    let dialogOpen = false;
    try {
      await this.llmSelectionDialog.waitFor({
        state: 'visible',
        timeout: 1_000,
      });
      dialogOpen = true;
    } catch {
      dialogOpen = false;
    }
    if (dialogOpen) {
      await this.page.keyboard.press('Escape');
      await expect(this.llmSelectionDialog).not.toBeVisible({
        timeout: 5_000,
      });
    }

    const card = this.providerCard(providerName);
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.click();

    await expect(this.llmSelectionDialog).toBeVisible({ timeout: 10_000 });

    // Attribute match on the wire key. This is also exact, which still matters:
    // model keys are prefixes of one another ("gpt-5" vs "gpt-5.1",
    // "gpt-5-mini"), so a substring match would resolve to several rows.
    const modelButton = this.llmSelectionDialog.locator(
      `[data-model="${modelKey}"]`,
    );
    await expect(modelButton).toBeVisible({ timeout: 10_000 });

    // The SDK disables the active model's row (llm-provider-modal.tsx), so
    // re-selecting the current model can never click through.
    const alreadyActive = await modelButton.evaluate(
      (el) =>
        (el as HTMLButtonElement).disabled &&
        el.classList.contains('border-blue-500'),
    );
    if (alreadyActive) {
      await this.page.keyboard.press('Escape');
      await expect(this.llmSelectionDialog).not.toBeVisible({
        timeout: 10_000,
      });
      return;
    }

    await modelButton.click();

    // The selection is persisted via the edit-mentor mutation and confirmed
    // with a success toast.
    await expectSaved(this.page.getByText(/LLM updated successfully/i).first());

    // Close the model picker (it does not auto-close) so the parent dialog is
    // interactable again.
    await this.page.keyboard.press('Escape');
    await expect(this.llmSelectionDialog).not.toBeVisible({ timeout: 10_000 });
    // Small buffer for RTK Query cache invalidation.
    await this.page.waitForTimeout(500);
  }

  /**
   * Flips "Allow In-Chat Model Change" (saves immediately) and returns the
   * settings request body, or `null` when already in that state.
   */
  async setInChatModelChange(target: boolean): Promise<string | null> {
    await expect(this.inChatModelChangeToggle).toBeVisible({
      timeout: 30_000,
    });
    await expect(this.inChatModelChangeToggle).toBeEnabled({ timeout: 30_000 });
    const isChecked =
      (await this.inChatModelChangeToggle.getAttribute('aria-checked')) ===
      'true';
    if (isChecked === target) return null;
    const [request] = await Promise.all([
      this.page.waitForRequest(
        (req) =>
          ['PUT', 'PATCH'].includes(req.method()) &&
          (req.postData() ?? '').includes('enable_in_chat_llm_change'),
        { timeout: 30_000 },
      ),
      this.inChatModelChangeToggle.click(),
    ]);
    const response = await request.response();
    expect(response?.ok(), 'the setting saved').toBe(true);
    await expect(this.inChatModelChangeToggle).toHaveAttribute(
      'aria-checked',
      String(target),
      { timeout: 15_000 },
    );
    await this.page.waitForTimeout(500);
    return request.postData() ?? '';
  }
}
