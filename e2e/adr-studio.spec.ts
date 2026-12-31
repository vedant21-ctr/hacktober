import { test, expect } from '@playwright/test';
import repositoriesFixture from '../shared/fixtures/api/repositories.json' with { type: 'json' };
import decisionsFixture from '../shared/fixtures/api/decisions_list.json' with { type: 'json' };
import decisionDetailFixture from '../shared/fixtures/api/decision_detail.json' with { type: 'json' };

async function useDecisionFixtures(page: import('@playwright/test').Page) {
  await page.route('**/api/repositories', (route) => route.fulfill({ json: repositoriesFixture }));
  await page.route('**/api/decisions?**', (route) => route.fulfill({ json: decisionsFixture }));
  await page.route('**/api/decisions/12', (route) =>
    route.fulfill({ json: decisionDetailFixture }),
  );
}

test.describe('ADR Studio', () => {
  test('loads a decision from Decision Explorer, supports edits, and exports all formats responsively', async ({
    page,
  }) => {
    await useDecisionFixtures(page);
    await page.goto('/decisions/12');
    await page.getByRole('link', { name: 'Generate ADR' }).click();

    await expect(page).toHaveURL(/\/adr-studio\?decisionId=12$/);
    await expect(page.getByRole('combobox', { name: 'Recovered decision' })).toHaveValue('12');
    await expect(page.getByRole('heading', { name: /ADR-0012: Remove CGI/ })).toBeVisible();
    await expect(page.getByText('Verified quotations')).toBeVisible();

    await page.getByRole('button', { name: 'Markdown', exact: true }).click();
    const source = page.getByRole('textbox', { name: 'Edit ADR Markdown source' });
    await source.fill('# Locally edited ADR\n\nDraft only.');
    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByRole('heading', { name: 'Locally edited ADR' })).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.getByRole('button', { name: 'Markdown', exact: true }).click();
    await expect(source).toHaveValue(/ADR-0012: Remove CGI/);

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy Markdown' }).click();
    await expect(page.getByRole('status')).toContainText('copied to the clipboard');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'ADR-0012: Remove CGI',
    );

    for (const [extension, buttonName] of [
      ['md', '.md'],
      ['pdf', '.pdf'],
      ['json', '.json'],
    ] as const) {
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: buttonName, exact: true }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(new RegExp(`^ADR-0012-.*\\.${extension}$`));
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('region', { name: 'ADR configuration' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });

  test('shows a recoverable error when the selected decision API fails', async ({ page }) => {
    await page.route('**/api/repositories', (route) =>
      route.fulfill({ json: repositoriesFixture }),
    );
    await page.route('**/api/decisions?**', (route) => route.fulfill({ json: decisionsFixture }));
    await page.route('**/api/decisions/12', (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'SERVICE_UNAVAILABLE', message: 'Decision service unavailable' },
        }),
      }),
    );

    await page.goto('/adr-studio?decisionId=12');
    await expect(
      page.locator('div[role="alert"]').filter({ hasText: 'Decision service unavailable' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  });
});
