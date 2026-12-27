import { expect, test } from '@playwright/test';

import { createItemViaApi } from '../fixtures/items.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

test('active items appear in Explore', async ({ page }) => {
  await registerStudent(page);
  await createItemViaApi(page, { title: 'Explorable Telescope' });

  await page.goto('/explore');
  // Searches rather than relying on default sort order, since other tests' items may fill page 1.
  await page.getByPlaceholder('Search items…').fill('Explorable');
  await expect(page.getByText('Explorable Telescope')).toBeVisible();
});

test('search finds matching items only', async ({ page }) => {
  await registerStudent(page);
  await createItemViaApi(page, { title: 'Unique Zyx Calculator' });
  await createItemViaApi(page, { title: 'Totally Different Camera', category: 'Photography' });

  await page.goto('/explore');
  await page.getByPlaceholder('Search items…').fill('Zyx');
  await expect(page.getByText('Unique Zyx Calculator')).toBeVisible();
  await expect(page.getByText('Totally Different Camera')).toHaveCount(0);
});

test('category filter narrows results', async ({ page }) => {
  await registerStudent(page);
  await createItemViaApi(page, { title: 'Filter Books Item', category: 'Books' });
  await createItemViaApi(page, { title: 'Filter Sports Item', category: 'Sports' });

  await page.goto('/explore');
  await page.getByLabel('Category').selectOption('Books');
  await expect(page.getByText('Filter Books Item')).toBeVisible();
  await expect(page.getByText('Filter Sports Item')).toHaveCount(0);
});

test('condition filter narrows results', async ({ page }) => {
  await registerStudent(page);
  await createItemViaApi(page, { title: 'Filter New Item', condition: 'New' });
  await createItemViaApi(page, { title: 'Filter Fair Item', condition: 'Fair' });

  await page.goto('/explore');
  await page.getByLabel('Condition').selectOption('New');
  await expect(page.getByText('Filter New Item')).toBeVisible();
  await expect(page.getByText('Filter Fair Item')).toHaveCount(0);
});

test('shows an empty state when nothing matches', async ({ page }) => {
  await registerStudent(page);

  await page.goto('/explore');
  // A single nonsense word: MongoDB's $text search ORs terms, so a multi-word phrase could
  // still match another test's item through a shared word like "item".
  await page.getByPlaceholder('Search items…').fill('zzzqnoexistzzz');
  await expect(page.getByText('No items match your search.')).toBeVisible();
});

test('pagination moves between pages', async ({ page }) => {
  await registerStudent(page);
  // One unique token, not "Paged Item <n>": a multi-word search ORs terms, so "Item" alone
  // would also match other tests' items and throw off the expected page count.
  const prefix = `Paged${Date.now()}Unique`;
  // In parallel: 13 sequential round trips risk the test's own timeout, not the app's.
  await Promise.all(Array.from({ length: 13 }, (_, i) => createItemViaApi(page, { title: `${prefix} ${i + 1}` })));

  await page.goto('/explore');
  await page.getByPlaceholder('Search items…').fill(prefix);
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
});
