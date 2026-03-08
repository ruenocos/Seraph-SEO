import { test, expect } from '@playwright/test';

/**
 * Generate page (/generate) — tests Step 1 UI (topic input form).
 * AI-triggered steps (2-4) are not exercised here because they require
 * a live AI connector and would make the test non-deterministic.
 */

test.describe('Generate page (/generate)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/generate');
  });

  test('page loads without crashing', async ({ page }) => {
    await expect(page).toHaveURL('http://localhost:3000/generate');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('step 1 heading is "Generate Article"', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Generate Article');
  });

  test('subtitle is visible', async ({ page }) => {
    await expect(
      page.getByText('Research a topic and write an SEO-optimized article in Dutch')
    ).toBeVisible();
  });

  test('step indicator shows 4 steps', async ({ page }) => {
    // Steps are inside the step indicator nav (second nav on the page, after the top nav bar)
    // Use the step pill locators — each step is a div with rounded-full containing the step name
    const stepPills = page.locator('div.rounded-full');
    await expect(stepPills.filter({ hasText: 'Research' })).toBeVisible();
    await expect(stepPills.filter({ hasText: 'Review Concept' })).toBeVisible();
    await expect(stepPills.filter({ hasText: 'Edit Article' })).toBeVisible();
    await expect(stepPills.filter({ hasText: 'Publish' })).toBeVisible();
  });

  test('step 1 is active (dark background pill)', async ({ page }) => {
    // Step 1 pill has bg-gray-900 text-white when active
    const activePill = page.locator('.bg-gray-900.text-white').first();
    await expect(activePill).toBeVisible();
    await expect(activePill).toContainText('1');
  });

  test('"Topic" input field is visible with placeholder', async ({ page }) => {
    const input = page.getByPlaceholder("e.g. boekhouding voor zzp'ers");
    await expect(input).toBeVisible();
  });

  test('"Target keyword" input field is visible with placeholder', async ({ page }) => {
    const input = page.getByPlaceholder('e.g. zzp boekhouding software');
    await expect(input).toBeVisible();
  });

  test('"Research Topic" button is disabled when Topic input is empty', async ({ page }) => {
    const btn = page.getByRole('button', { name: 'Research Topic' });
    await expect(btn).toBeVisible();
    await expect(btn).toBeDisabled();
  });

  test('"Research Topic" button becomes enabled when topic is filled', async ({ page }) => {
    await page.getByPlaceholder("e.g. boekhouding voor zzp'ers").fill('SEO tips');
    const btn = page.getByRole('button', { name: 'Research Topic' });
    await expect(btn).toBeEnabled();
  });

  test('"Topic" label marks field as required with asterisk', async ({ page }) => {
    // The label text contains "Topic" followed by an asterisk span
    await expect(page.locator('label').filter({ hasText: /^Topic/ })).toBeVisible();
    // The asterisk is a separate span with text-red-500
    await expect(page.locator('span.text-red-500')).toBeVisible();
  });

  test('"Target keyword" label marks field as optional', async ({ page }) => {
    await expect(page.getByText('(optional)')).toBeVisible();
  });

  test('no JavaScript console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/generate');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });
});
