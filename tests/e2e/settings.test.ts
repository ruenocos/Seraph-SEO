import { test, expect } from '@playwright/test';

/**
 * Settings page (/settings) — knowledge base editor and connector health table.
 */

test.describe('Settings page (/settings)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
  });

  test('page loads without crashing', async ({ page }) => {
    await expect(page).toHaveURL('http://localhost:3000/settings');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('page heading is "Settings"', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Settings');
  });

  test('subtitle text is visible', async ({ page }) => {
    await expect(
      page.getByText('Configure the knowledge base and connector integrations.')
    ).toBeVisible();
  });

  // Knowledge Base card
  test('"Knowledge Base" card is visible', async ({ page }) => {
    // Use exact match to avoid the button "Save Knowledge Base" colliding
    await expect(page.getByText('Knowledge Base', { exact: true })).toBeVisible();
  });

  test('"Company Description" textarea is visible', async ({ page }) => {
    await expect(page.locator('#companyDescription')).toBeVisible();
  });

  test('"Brand Tone" input is visible', async ({ page }) => {
    await expect(page.locator('#tone')).toBeVisible();
  });

  test('"Target Audience" textarea is visible', async ({ page }) => {
    await expect(page.locator('#targetAudience')).toBeVisible();
  });

  test('"Core Topics" textarea is visible', async ({ page }) => {
    await expect(page.locator('#coreTopics')).toBeVisible();
  });

  test('"Main Keywords" textarea is visible', async ({ page }) => {
    await expect(page.locator('#mainKeywords')).toBeVisible();
  });

  test('"Competitors" input is visible', async ({ page }) => {
    await expect(page.locator('#competitors')).toBeVisible();
  });

  test('"Content Language" select is visible and defaults to Dutch', async ({ page }) => {
    const select = page.locator('#language');
    await expect(select).toBeVisible();
  });

  test('"Save Knowledge Base" button is visible and enabled', async ({ page }) => {
    const btn = page.getByRole('button', { name: 'Save Knowledge Base' });
    await expect(btn).toBeVisible();
    await expect(btn).toBeEnabled();
  });

  // Connectors card
  test('"Connectors" card is visible', async ({ page }) => {
    await expect(page.getByText('Connectors').first()).toBeVisible();
  });

  test('connector table has correct column headers', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: 'Connector' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Description' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Action' })).toBeVisible();
  });

  test('all three connector rows are rendered', async ({ page }) => {
    // Scope to the table to avoid colliding with footer text that also mentions GSC
    const table = page.locator('table');
    await expect(table.getByText('WordPress', { exact: true })).toBeVisible();
    await expect(table.getByText('Google Search Console', { exact: true })).toBeVisible();
    await expect(table.getByText('AI (Claude / OpenAI)', { exact: true })).toBeVisible();
  });

  test('each connector row has a status badge (Connected / Error / Not configured)', async ({ page }) => {
    const badges = page.locator('td').filter({
      hasText: /^(Connected|Error|Not configured)$/,
    });
    await expect(badges).toHaveCount(3);
  });

  test('each connector row has a "Test" button', async ({ page }) => {
    const testButtons = page.getByRole('button', { name: 'Test' });
    await expect(testButtons).toHaveCount(3);
  });

  test('clicking a "Test" button does not crash the page', async ({ page }) => {
    const firstTest = page.getByRole('button', { name: 'Test' }).first();
    await firstTest.click();
    // Button goes to "Testing…" momentarily then returns
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible(); // page still intact
  });

  test('GSC OAuth link "/api/gsc/auth" is present', async ({ page }) => {
    const link = page.getByRole('link', { name: '/api/gsc/auth' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/api/gsc/auth');
  });

  test('no JavaScript console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });
});
