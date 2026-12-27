import { expect, test } from '@playwright/test';

import { createItemViaApi } from '../fixtures/items.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

test('create a listing with required fields validated', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/items/new');

  await page.getByRole('button', { name: 'Publish listing' }).click();
  // Required native inputs block submission; the page should not navigate away.
  await expect(page).toHaveURL(/\/items\/new$/);

  await page.getByLabel('Title').fill('Scientific Calculator');
  await page.getByLabel('Description').fill('A reliable calculator for exams.');
  await page.getByLabel('Category').selectOption('Study Equipment');
  await page.getByLabel('Condition').selectOption('Good');
  await page.getByLabel('Availability note').fill('Available on weekends.');
  await page.getByRole('button', { name: 'Publish listing' }).click();

  await expect(page.getByRole('heading', { name: 'Scientific Calculator' })).toBeVisible();
});

test('owner can edit their own listing', async ({ page }) => {
  await registerStudent(page);
  const item = await createItemViaApi(page, { title: 'Old Title' });

  await page.goto(`/items/${item.id}/edit`);
  await page.getByLabel('Title').fill('New Title');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByRole('heading', { name: 'New Title' })).toBeVisible();
});

test('another student cannot edit, deactivate or delete someone else\u2019s listing', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage, { title: 'Owner Only Item' });

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await registerStudent(otherPage);

  await otherPage.goto(`/items/${item.id}`);
  await expect(otherPage.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await expect(otherPage.getByRole('button', { name: 'Deactivate' })).toHaveCount(0);
  await expect(otherPage.getByRole('button', { name: 'Delete' })).toHaveCount(0);

  await otherPage.goto(`/items/${item.id}/edit`);
  await expect(otherPage.getByText('You can only edit your own listings.')).toBeVisible();

  await ownerContext.close();
  await otherContext.close();
});

test('owner can deactivate a listing and it leaves Explore', async ({ page }) => {
  await registerStudent(page);
  // One unique token: a multi-word search ORs terms, so a shared word like "Item" would
  // still match other tests' items and the empty-state assertion below would never hold.
  const title = `ToggleTest${Date.now()}`;
  const item = await createItemViaApi(page, { title });

  await page.goto(`/items/${item.id}`);
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByText('Inactive')).toBeVisible();

  await page.goto('/explore');
  await page.getByPlaceholder('Search items…').fill(title);
  await expect(page.getByText('No items match your search.')).toBeVisible();

  await page.goto(`/items/${item.id}`);
  await page.getByRole('button', { name: 'Activate' }).click();
  await expect(page.getByText('Inactive')).toHaveCount(0);
});

test('owner can delete a listing and it disappears everywhere', async ({ page }) => {
  await registerStudent(page);
  await createItemViaApi(page, { title: 'Delete Me' });

  await page.goto('/my-items');
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete listing' }).click();

  await expect(page).toHaveURL(/\/my-items$/);
  await expect(page.getByText('Delete Me')).toHaveCount(0);
});
