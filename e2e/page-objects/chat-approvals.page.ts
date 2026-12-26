import { Page, Locator, Route, expect } from '@playwright/test';

export type ChatApprovalsMode = 'Ask Me' | 'Automatic';

/**
 * Page object for the chat's human-in-the-loop surfaces: the per-chat
 * Approvals switch beside the composer, the approval and question cards a
 * paused turn shows in the conversation, and the composer's waiting state.
 *
 * Test ids come from the SDK's `interrupt-cards` and `chat-approvals-control`
 * components; the cards are resolved inside their `interrupt-cards` group.
 */
export class ChatApprovalsPage {
  readonly page: Page;

  readonly modeButton: Locator;
  readonly cards: Locator;
  readonly allowButton: Locator;
  readonly alwaysAllowButton: Locator;
  readonly denyButton: Locator;
  readonly denyMessage: Locator;
  readonly denyConfirmButton: Locator;
  readonly denyBackButton: Locator;
  readonly sendButton: Locator;
  readonly allowAllButton: Locator;
  readonly errorLine: Locator;
  readonly unknownLine: Locator;
  readonly composerAwaiting: Locator;
  /** None while an answer is being sent: the cards disable every control until it lands. */
  readonly openControls: Locator;

  constructor(page: Page) {
    this.page = page;

    this.modeButton = page.getByTestId('chat-approvals-button');
    this.cards = page.getByTestId('interrupt-cards');
    this.allowButton = this.cards.getByTestId('interrupt-allow');
    this.alwaysAllowButton = this.cards.getByTestId('interrupt-always-allow');
    this.denyButton = this.cards.getByTestId('interrupt-deny');
    this.denyMessage = this.cards.getByTestId('interrupt-deny-message');
    this.denyConfirmButton = this.cards.getByTestId('interrupt-deny-confirm');
    this.denyBackButton = this.cards.getByTestId('interrupt-deny-back');
    this.sendButton = this.cards.getByTestId('interrupt-send');
    this.allowAllButton = this.cards.getByTestId('interrupt-allow-all');
    this.errorLine = this.cards.getByTestId('interrupt-error');
    this.unknownLine = this.cards.getByTestId('interrupt-unknown');
    this.composerAwaiting = page.getByTestId('composer-awaiting-input');
    this.openControls = this.cards.locator(
      'button:enabled, input:enabled, textarea:enabled',
    );
  }

  questionGroup(questionId: string): Locator {
    return this.cards.getByTestId(`interrupt-question-${questionId}`);
  }

  /** The first question group on screen, whatever the model named it. */
  get firstQuestion(): Locator {
    return this.cards.locator('[data-testid^="interrupt-question-"]').first();
  }

  /** The `index`-th option (radio or checkbox) of the first question. */
  firstQuestionOption(index: number): Locator {
    return this.firstQuestion
      .locator('[data-testid^="interrupt-option-"]')
      .nth(index);
  }

  async waitForCards(timeout = 180_000): Promise<void> {
    await expect(this.cards.first()).toBeVisible({ timeout });
  }

  async waitForApprovalCard(timeout = 180_000): Promise<void> {
    await this.waitForCards(timeout);
    await expect(this.allowButton.first()).toBeVisible({ timeout: 10_000 });
  }

  async waitForQuestionCard(timeout = 180_000): Promise<void> {
    await this.waitForCards(timeout);
    await expect(this.firstQuestion).toBeVisible({ timeout: 10_000 });
  }

  async expectNoCards(timeout = 60_000): Promise<void> {
    await expect(this.cards).toHaveCount(0, { timeout });
  }

  /** Approves every request on screen. One request is sent by its Allow; several are marked, then sent together. */
  async allowEverything(): Promise<void> {
    if (!(await this.sendButton.isVisible())) {
      await this.allowButton.first().click();
      return;
    }
    if (await this.allowAllButton.isVisible()) {
      await this.allowAllButton.click();
    } else {
      for (const allow of await this.allowButton.all()) {
        if (await allow.isEnabled()) await allow.click();
      }
    }
    await expect(this.sendButton).toBeEnabled({ timeout: 10_000 });
    await this.sendButton.click();
  }

  /** Denies the request on screen without a message. */
  async denyWithoutMessage(): Promise<void> {
    await this.denyButton.first().click();
    await this.denyConfirmButton.first().click();
  }

  /**
   * Waits until the turn has ended, answering with `answer` each further
   * request it makes on the way (a model may ask more than once in one turn).
   * With `answer` null, any request fails the test: the turn was meant to run
   * without asking. A card whose answer is still being sent stays on screen
   * with every control disabled; it is waited out, not answered again. A
   * waiting turn keeps Stop on screen, so the turn has ended once Stop and the
   * cards have both been gone for three checks in a row.
   */
  async finishTurn(
    stopButton: Locator,
    answer: (() => Promise<void>) | null,
    timeout = 420_000,
  ): Promise<void> {
    await expect(stopButton.or(this.cards).first()).toBeVisible({
      timeout: 60_000,
    });
    const deadline = Date.now() + timeout;
    let quiet = 0;
    while (Date.now() < deadline) {
      if (await this.cards.first().isVisible()) {
        quiet = 0;
        if (await this.unknownLine.isVisible()) {
          throw new Error('The turn asked something the cards cannot show');
        }
        if ((await this.openControls.count()) === 0) {
          await this.page.waitForTimeout(1_000);
          continue;
        }
        if (!answer) {
          throw new Error(
            `The turn asked first, but it should have run without asking: ${await this.cards.first().innerText()}`,
          );
        }
        await answer();
        await expect(this.openControls).toHaveCount(0, { timeout: 30_000 });
        continue;
      }
      quiet = (await stopButton.isVisible()) ? 0 : quiet + 1;
      if (quiet >= 3) return;
      await this.page.waitForTimeout(1_000);
    }
    throw new Error(`The turn did not end within ${timeout} ms`);
  }

  modeOption(mode: ChatApprovalsMode): Locator {
    return this.page.getByTestId(
      `chat-approvals-option-${mode === 'Ask Me' ? 'manual' : 'auto'}`,
    );
  }

  async chooseMode(mode: ChatApprovalsMode): Promise<void> {
    await expect(this.modeButton).toBeVisible({ timeout: 30_000 });
    await this.modeButton.click();
    await this.modeOption(mode).click();
    await expect(this.modeButton).toHaveAccessibleName(
      new RegExp(`Approvals: ${mode}`),
    );
  }

  /**
   * Forces `human_in_the_loop_enabled` in the agent's settings and public
   * settings responses, so the control's gate can be driven without the
   * organization flag. Keeps the rest of the real payload.
   */
  async mockHumanInTheLoopFlag(enabled: boolean): Promise<void> {
    const patch = async (route: Route) => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      let json: Record<string, unknown>;
      try {
        json = await response.json();
      } catch {
        await route.continue();
        return;
      }
      json.human_in_the_loop_enabled = enabled;
      await route.fulfill({ response, json });
    };
    await this.page.route(
      '**/api/ai-mentor/orgs/*/users/*/mentors/*/settings/**',
      patch,
    );
    await this.page.route(
      '**/api/ai-mentor/orgs/*/users/*/mentors/*/public-settings/**',
      patch,
    );
  }
}
