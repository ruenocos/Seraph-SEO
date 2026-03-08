import { test, expect } from '@playwright/test';

/**
 * Dashboard (/) — smoke tests and UI element checks.
 * The dashboard is a server component that reads from SQLite and connector statuses.
 */

test.describe('Dashboard page (/)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('page loads with status 200 and no crash', async ({ page }) => {
    await expect(page).toHaveURL('http://localhost:3000/');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('page title is "Dashboard"', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Dashboard');
  });

  test('subtitle text is visible', async ({ page }) => {
    await expect(page.getByText('Seraph SEO — De Saak content manager')).toBeVisible();
  });

  test('"Connectors" section heading is visible', async ({ page }) => {
    await expect(page.getByText('Connectors', { exact: false }).first()).toBeVisible();
  });

  test('all three connector cards are rendered', async ({ page }) => {
    await expect(page.getByText('WordPress')).toBeVisible();
    await expect(page.getByText('Google Search Console')).toBeVisible();
    await expect(page.getByText('AI (Claude / OpenAI)')).toBeVisible();
  });

  test('each connector card has a status badge', async ({ page }) => {
    // Badges can be "Connected", "Error", or "Not configured"
    const validBadgeTexts = ['Connected', 'Error', 'Not configured'];
    const badges = page.locator('.rounded-full, [data-slot="badge"]').filter({
      hasText: /Connected|Error|Not configured/,
    });
    // We expect at least 3 badges (one per connector)
    await expect(badges).toHaveCount(3);
    for (const text of validBadgeTexts.slice(0, (await badges.count()))) {
      // Just check they're visible — actual status depends on env
      void text;
    }
    // Verify each badge element is visible
    for (let i = 0; i < await badges.count(); i++) {
      await expect(badges.nth(i)).toBeVisible();
    }
  });

  test('"Token Usage" section is visible', async ({ page }) => {
    await expect(page.getByText("Today's AI Usage")).toBeVisible();
  });

  test('token progress bar is rendered', async ({ page }) => {
    // The progress bar container is a rounded-full div with bg-gray-100
    const progressContainer = page.locator('.rounded-full.bg-gray-100').first();
    await expect(progressContainer).toBeVisible();
  });

  test('"Modes" section with all three mode cards is visible', async ({ page }) => {
    // "Modes" heading is an uppercase label — use its specific class
    await expect(page.getByText('Modes', { exact: true })).toBeVisible();
    // Mode cards have CardTitle elements — check for card titles specifically
    await expect(page.getByRole('link', { name: 'Go to Audit' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to Generate' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to Refine' })).toBeVisible();
  });

  test('"Go to Audit", "Go to Generate", "Go to Refine" links exist', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Go to Audit' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to Generate' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to Refine' })).toBeVisible();
  });

  test('"Go to Audit" link navigates to /audit', async ({ page }) => {
    await page.getByRole('link', { name: 'Go to Audit' }).click();
    await expect(page).toHaveURL('http://localhost:3000/audit');
  });

  test('no JavaScript console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });
});
