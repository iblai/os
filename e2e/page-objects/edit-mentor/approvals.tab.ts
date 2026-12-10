import { Page, Locator, expect } from '@playwright/test';

export type ApprovalsMode = 'Automatic' | 'Ask Me';

/**
 * Page object for the Approvals tab inside the Edit Agent modal.
 *
 * Rendered by the SDK's `AgentApprovalsTab`. Every change saves at once (a
 * PUT to `/mentors/<id>/settings/` plus a refetch), one save at a time, so
 * each setter waits for the control to settle before it returns.
 */
export class ApprovalsTab {
  readonly page: Page;
  readonly dialog: Locator;

  readonly infoBox: Locator;
  readonly modeSelect: Locator;
  readonly modeHelp: Locator;
  readonly allowUserChangeSwitch: Locator;
  readonly addToolButton: Locator;
  readonly addToolDialog: Locator;
  readonly deleteDialog: Locator;
  readonly deleteConfirmButton: Locator;
  readonly toolSelect: Locator;
  readonly commandPatternInput: Locator;
  readonly connectorSelect: Locator;
  readonly addConfirmButton: Locator;
  readonly addCancelButton: Locator;

  constructor(page: Page, dialog: Locator) {
    this.page = page;
    this.dialog = dialog;

    this.infoBox = dialog.getByTestId('approvals-info-box');
    this.modeSelect = dialog.getByTestId('approvals-mode-select');
    this.modeHelp = dialog.getByTestId('approvals-mode-help');
    this.allowUserChangeSwitch = dialog.getByTestId(
      'approvals-allow-user-change',
    );
    this.addToolButton = dialog.getByRole('button', {
      name: 'Add Action',
      exact: true,
    });
    // Portalled outside the Edit Agent dialog; resolved by role and name.
    this.addToolDialog = page.getByRole('dialog', {
      name: 'Add Action',
      exact: true,
    });
    this.deleteDialog = page.getByRole('dialog', {
      name: 'Delete Action',
      exact: true,
    });
    this.deleteConfirmButton = this.deleteDialog.getByTestId(
      'approvals-delete-confirm',
    );
    this.toolSelect = this.addToolDialog.getByTestId('approvals-tool-name');
    this.commandPatternInput = this.addToolDialog.getByLabel(
      'Command Pattern',
      { exact: true },
    );
    this.connectorSelect = this.addToolDialog.getByTestId(
      'approvals-connector',
    );
    this.addConfirmButton = this.addToolDialog.getByRole('button', {
      name: 'Add',
      exact: true,
    });
    this.addCancelButton = this.addToolDialog.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.infoBox).toBeVisible({ timeout: 30_000 });
    await expect(this.modeSelect).toBeVisible({ timeout: 30_000 });
  }

  async selectedMode(): Promise<string> {
    return ((await this.modeSelect.textContent()) ?? '').trim();
  }

  async selectMode(mode: ApprovalsMode): Promise<void> {
    await expect(this.modeSelect).toBeEnabled({ timeout: 30_000 });
    await this.modeSelect.click();
    await this.page.getByRole('option', { name: mode, exact: true }).click();
    await expect(this.modeSelect).toContainText(mode, { timeout: 30_000 });
    await expect(this.modeSelect).toBeEnabled({ timeout: 30_000 });
  }

  async isUserChangeAllowed(): Promise<boolean> {
    return (
      (await this.allowUserChangeSwitch.getAttribute('aria-checked')) === 'true'
    );
  }

  async setUserChangeAllowed(on: boolean): Promise<void> {
    const want = String(on);
    const sw = this.allowUserChangeSwitch;
    await expect(sw).toBeEnabled({ timeout: 30_000 });
    if ((await sw.getAttribute('aria-checked')) === want) return;
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', want, { timeout: 30_000 });
    await expect(sw).toBeEnabled({ timeout: 30_000 });
  }

  /** The row of the "Allowed Without Asking" table for a raw tool name (`write_file`), not its plain label. */
  toolRow(toolName: string): Locator {
    return this.dialog.locator(
      `[data-testid="approvals-allowed-row"][data-tool="${toolName}"]`,
    );
  }

  /** `tool` is the plain label shown in the picker ("Save a File"), or the app's own name under a connector. */
  async addTool(
    tool: string,
    scope: { commandPattern?: string; connector?: string } = {},
  ): Promise<void> {
    await this.addToolButton.click();
    await expect(this.addToolDialog).toBeVisible({ timeout: 10_000 });
    if (scope.connector !== undefined) {
      await this.connectorSelect.click();
      await this.page
        .getByRole('option', { name: scope.connector, exact: true })
        .click();
    }
    await expect(this.toolSelect).toBeEnabled({ timeout: 30_000 });
    await this.toolSelect.click();
    await this.page.getByRole('option', { name: tool, exact: true }).click();
    if (scope.commandPattern !== undefined) {
      await this.commandPatternInput.fill(scope.commandPattern);
    }
    await this.addConfirmButton.click();
    await expect(this.addToolDialog).toBeHidden({ timeout: 30_000 });
  }

  async deleteTool(toolName: string): Promise<void> {
    await this.toolRow(toolName)
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(this.deleteDialog).toBeVisible({ timeout: 10_000 });
    await this.deleteConfirmButton.click();
    await expect(this.deleteDialog).toBeHidden({ timeout: 30_000 });
  }
}
