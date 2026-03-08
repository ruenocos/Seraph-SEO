import { test, expect } from '@playwright/test';

/**
 * Navigation tests — verify the top nav bar is present on every page
 * and that every nav link navigates to the correct route.
 */

const navRoutes = [
  { label: 'Dashboard', href: '/' },
  { label: 'Audit', href: '/audit' },
  { label: 'Generate', href: '/generate' },
  { label: 'Refine', href: '/refine' },
  { label: 'Settings', href: '/settings' },
];

test.describe('Navigation bar', () => {
  test('brand name "Seraph SEO" is visible on every page', async ({ page }) => {
    for (const route of navRoutes) {
      await page.goto(route.href);
      await expect(page.getByText('Seraph SEO').first()).toBeVisible();
    }
  });

  test('all nav links are present on the dashboard', async ({ page }) => {
    await page.goto('/');
    // Scope to the top nav bar to avoid collisions with page-body links
    const nav = page.locator('nav').first();
    for (const { label } of navRoutes) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
  });

  test('clicking each nav link navigates to the correct URL', async ({ page }) => {
    await page.goto('/');

    for (const { label, href } of navRoutes) {
      await page.getByRole('link', { name: label }).first().click();
      await expect(page).toHaveURL(new RegExp(`^http://localhost:3000${href}$`));
      // Navigate back to dashboard for the next iteration
      await page.goto('/');
    }
  });

  test('active nav item is highlighted for each page', async ({ page }) => {
    // Audit page — "Audit" link should have the active class (bg-gray-100)
    await page.goto('/audit');
    const auditLink = page.getByRole('link', { name: 'Audit' });
    await expect(auditLink).toHaveClass(/bg-gray-100/);

    // Dashboard page — "Dashboard" link should have the active class
    await page.goto('/');
    const dashboardLink = page.getByRole('link', { name: 'Dashboard' });
    await expect(dashboardLink).toHaveClass(/bg-gray-100/);
  });
});
