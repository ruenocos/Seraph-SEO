import { test, expect } from '@playwright/test';

/**
 * Refine page (/refine) — tests Step 1 UI (draft input form).
 * AI steps (2-4) are not exercised because they require a live AI connector.
 */

test.describe('Refine page (/refine)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/refine');
  });

  test('page loads without crashing', async ({ page }) => {
    await expect(page).toHaveURL('http://localhost:3000/refine');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('page heading is "Refine"', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Refine');
  });

  test('subtitle text is visible', async ({ page }) => {
    await expect(
      page.getByText('Paste a coworker draft and let AI restructure it into publish-ready content.')
    ).toBeVisible();
  });

  test('step indicator shows 4 steps: Input, Review, Edit, Publish', async ({ page }) => {
    // Steps live inside the step indicator flex container (div.flex.items-center.gap-2.mb-6)
    const stepIndicator = page.locator('div.flex.items-center.gap-2.mb-6').first();
    await expect(stepIndicator.getByText('Input', { exact: true })).toBeVisible();
    await expect(stepIndicator.getByText('Review', { exact: true })).toBeVisible();
    await expect(stepIndicator.getByText('Edit', { exact: true })).toBeVisible();
    await expect(stepIndicator.getByText('Publish', { exact: true })).toBeVisible();
  });

  test('step 1 circle shows "1" and is active (dark background)', async ({ page }) => {
    // Active step has bg-gray-900 text-white
    const activeStep = page.locator('.bg-gray-900.text-white').first();
    await expect(activeStep).toBeVisible();
    await expect(activeStep).toContainText('1');
  });

  test('"Paste your draft" card is visible', async ({ page }) => {
    await expect(page.getByText('Paste your draft')).toBeVisible();
  });

  test('Draft content textarea is visible with placeholder', async ({ page }) => {
    await expect(page.getByPlaceholder('Paste the raw draft here…')).toBeVisible();
  });

  test('"Target keyword" input is visible', async ({ page }) => {
    await expect(page.getByPlaceholder('e.g. zakelijke rekening openen')).toBeVisible();
  });

  test('"Context notes" textarea is visible', async ({ page }) => {
    await expect(
      page.getByPlaceholder('Any extra context: target audience, tone, missing points to add…')
    ).toBeVisible();
  });

  test('"Analyze & Refine" button is disabled when draft textarea is empty', async ({ page }) => {
    const btn = page.getByRole('button', { name: 'Analyze & Refine' });
    await expect(btn).toBeVisible();
    await expect(btn).toBeDisabled();
  });

  test('"Analyze & Refine" button becomes enabled when draft text is filled', async ({ page }) => {
    await page.getByPlaceholder('Paste the raw draft here…').fill('This is a test draft.');
    const btn = page.getByRole('button', { name: 'Analyze & Refine' });
    await expect(btn).toBeEnabled();
  });

  test('all three fields accept user input without errors', async ({ page }) => {
    await page.getByPlaceholder('Paste the raw draft here…').fill('Draft content here.');
    await page.getByPlaceholder('e.g. zakelijke rekening openen').fill('zakelijke rekening');
    await page
      .getByPlaceholder('Any extra context: target audience, tone, missing points to add…')
      .fill('Write for SME owners.');
    // No crash, no error banner
    await expect(page.locator('.text-red-600')).toHaveCount(0);
  });

  test('no JavaScript console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/refine');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });
});
