import { test, expect } from '@playwright/test';

test.describe('DecisionVault Phase 1/2A E2E Verification', () => {
  test('direct backend health check responds on port 4000', async ({ request }) => {
    const response = await request.get('http://localhost:4000/api/status');
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.db).toBe(true);
    expect(body.ollama.model).toBe('gemma4:e4b');
    expect(body.ollama.reachable).toBe(false);
  });

  test('frontend API rewrite proxy forwards /api/status to backend', async ({ request }) => {
    const response = await request.get('http://localhost:3000/api/status');
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.db).toBe(true);
    expect(body.ollama.model).toBe('gemma4:e4b');
  });

  test('homepage renders correctly with identity and scaffold status', async ({ page }) => {
    await page.goto('/');

    // Page title and branding
    await expect(page).toHaveTitle(/DecisionVault/);
    const heading = page.locator('h1');
    await expect(heading).toContainText('Overview');

    await expect(page.getByText('Explore decisions')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Import repository', exact: true })).toBeVisible();
  });

  test('import page renders repository form, status badges, and repository table', async ({
    page,
  }) => {
    await page.goto('/import');

    const heading = page.locator('h1');
    await expect(heading).toContainText('Repository Ingestion');

    // Input elements
    await expect(page.locator('#target')).toBeVisible();
    await expect(page.locator('#limit')).toBeVisible();
    await expect(page.getByRole('button', { name: /Start GitHub Import/i })).toBeVisible();

    // Section for imported repositories
    await expect(page.getByRole('heading', { name: 'Imported Repositories' })).toBeVisible();
  });

  test('navigating to unknown route renders 404 page', async ({ page }) => {
    const response = await page.goto('/non-existent-page-test');
    expect(response?.status()).toBe(404);

    const heading = page.locator('h1');
    await expect(heading).toContainText('404');
    await expect(page.getByText('The requested URL was not found')).toBeVisible();
  });
});
