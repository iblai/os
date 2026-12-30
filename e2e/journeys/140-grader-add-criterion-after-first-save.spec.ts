/**
 * Journey 140 — Adding a rubric criterion straight after the first save (#1413)
 *
 * Journey 66 leaves the Grader tab and comes back before adding a criterion.
 * This one does not: save the setup on a new agent, then use Add Criterion.
 */

import { test, expect } from '../fixtures/mentor-test';
import { navigateToMentorApp } from '../utils/auth';

test.describe('Journey 140: Grader first save', () => {
  test.setTimeout(240_000);

  test('on a new agent, Add Criterion works right after the grading setup is first saved, without reopening Edit Agent', async ({
    page,
    createMentorPage,
    editMentorPage,
  }) => {
    await navigateToMentorApp(page);
    await createMentorPage.openAndCreate();
    await editMentorPage.open('Grader');
    const { grader } = editMentorPage;
    await grader.waitUntilLoaded();
    await grader.switchToSubTab('setup');

    await grader
      .body()
      .getByTestId('grader-instructions-textarea')
      .fill('E2E: grade for clarity and correctness.');
    const [save] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.request().method() === 'POST' &&
          new URL(res.url()).pathname.endsWith('/grader-config/'),
        { timeout: 30_000 },
      ),
      grader.body().getByTestId('grader-save-button').click(),
    ]);
    expect(save.ok(), `first save answered ${save.status()}`).toBe(true);

    await grader.switchToSubTab('rubric');
    const add = grader.body().getByTestId('grader-add-criterion-button');
    await expect(add).toBeEnabled({ timeout: 15_000 });
    await add.click();
    await expect(page.getByTestId('grader-criterion-modal')).toBeVisible();
  });
});
