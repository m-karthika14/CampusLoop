import { expect, test } from '@playwright/test';

test('landing page reaches the API', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Share resources');
  await expect(page.getByRole('status')).toHaveText('The service is online.');
});

test('unknown address shows the not-found page', async ({ page }) => {
  await page.goto('/does-not-exist');

  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});
