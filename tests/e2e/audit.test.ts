import { test, expect } from '@playwright/test';

/**
 * Audit page (/audit) — checks the audit list, filters, sort controls,
 * and the empty state when no pages have been scored.
 */

test.describe('Audit page (/audit)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/audit');
    // Wait for the client component to finish the initial fetch
    await page.waitForLoadState('networkidle');
  });

  test('page loads without crashing', async ({ page }) => {
    await expect(page).toHaveURL('http://localhost:3000/audit');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('page title is "Audit"', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Audit');
  });

  test('subtitle "Pages sorted by SEO score" is visible', async ({ page }) => {
    await expect(page.getByText('Pages sorted by SEO score — worst first')).toBeVisible();
  });

  test('"Re-sync" button is visible and enabled', async ({ page }) => {
    const btn = page.getByRole('button', { name: 'Re-sync' });
    await expect(btn).toBeVisible();
    await expect(btn).toBeEnabled();
  });

  test('filter controls are rendered — post type select, min/max score inputs', async ({ page }) => {
    // Post type dropdown trigger
    await expect(page.getByRole('combobox').first()).toBeVisible();
    // Min score input
    await expect(page.getByPlaceholder('Min score')).toBeVisible();
    // Max score input
    await expect(page.getByPlaceholder('Max score')).toBeVisible();
  });

  test('shows either data table or empty state (not a blank page)', async ({ page }) => {
    const table = page.locator('table');
    const emptyState = page.getByText('No pages scored yet.');
    const noMatch = page.getByText('No pages match the current filters.');

    const tableVisible = await table.isVisible().catch(() => false);
    const emptyVisible = await emptyState.isVisible().catch(() => false);
    const noMatchVisible = await noMatch.isVisible().catch(() => false);

    expect(tableVisible || emptyVisible || noMatchVisible).toBe(true);
  });

  test('empty state has "Run Audit" button when no data', async ({ page }) => {
    const emptyState = page.getByText('No pages scored yet.');
    const hasEmptyState = await emptyState.isVisible().catch(() => false);

    if (hasEmptyState) {
      await expect(page.getByRole('button', { name: 'Run Audit' })).toBeVisible();
    }
  });

  test('table headers are visible when data exists', async ({ page }) => {
    const table = page.locator('table');
    const hasTable = await table.isVisible().catch(() => false);

    if (hasTable) {
      await expect(page.getByRole('columnheader', { name: 'Title' })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: /Total/ })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: /GSC/ })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: /Meta/ })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: /Structure/ })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: /Technical/ })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: /Linking/ })).toBeVisible();
    }
  });

  test('min score filter shows "Clear filters" button when filled', async ({ page }) => {
    await page.getByPlaceholder('Min score').fill('10');
    await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();
  });

  test('"Clear filters" button resets min score input', async ({ page }) => {
    const minInput = page.getByPlaceholder('Min score');
    await minInput.fill('10');
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(minInput).toHaveValue('');
  });

  test('page count label is visible ("X pages")', async ({ page }) => {
    // The count label always renders regardless of data state
    await expect(page.getByText(/\d+ pages?/)).toBeVisible();
  });

  test('no JavaScript console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/audit');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });
});
