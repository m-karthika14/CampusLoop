import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { createRequestViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

async function submitRequest(page, { start, end, message } = {}) {
  await page.getByLabel('Start date').fill(start ?? daysFromNowISO(10));
  await page.getByLabel('End date').fill(end ?? daysFromNowISO(12));
  if (message) await page.getByLabel('Message (optional)').fill(message);
  await page.getByRole('button', { name: 'Send request' }).click();
}

test('borrower can request an item, lender can approve it', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage, { title: 'Owned Telescope' });

  const borrowerContext = await browser.newContext();
  const borrowerPage = await borrowerContext.newPage();
  await registerStudent(borrowerPage);

  await borrowerPage.goto(`/items/${item.id}`);
  await submitRequest(borrowerPage, { message: 'For a class project.' });
  await expect(borrowerPage.getByText('Request sent.')).toBeVisible();

  await ownerPage.goto('/requests/received');
  await expect(ownerPage.getByText('Owned Telescope')).toBeVisible();
  await ownerPage.getByRole('button', { name: 'Approve' }).click();
  await expect(ownerPage.getByText('Approved')).toBeVisible();

  await borrowerPage.goto('/requests/sent');
  await expect(borrowerPage.getByText('Approved')).toBeVisible();

  await ownerContext.close();
  await borrowerContext.close();
});

test('a student cannot request their own item', async ({ page }) => {
  await registerStudent(page);
  const item = await createItemViaApi(page, { title: 'My Own Item' });

  await page.goto(`/items/${item.id}`);
  await expect(page.getByText('Request to borrow')).toHaveCount(0);
});

test('an invalid date range is rejected', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);

  const borrowerContext = await browser.newContext();
  const borrowerPage = await borrowerContext.newPage();
  await registerStudent(borrowerPage);
  await borrowerPage.goto(`/items/${item.id}`);
  await submitRequest(borrowerPage, { start: daysFromNowISO(12), end: daysFromNowISO(10) });

  await expect(borrowerPage.getByRole('alert')).toContainText('end date must be after the start date');

  await ownerContext.close();
  await borrowerContext.close();
});

test('lender can reject a request', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);

  const borrowerContext = await browser.newContext();
  const borrowerPage = await borrowerContext.newPage();
  await registerStudent(borrowerPage);
  await createRequestViaApi(borrowerPage, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

  await ownerPage.goto('/requests/received');
  await ownerPage.getByRole('button', { name: 'Reject' }).click();
  await expect(ownerPage.getByText('Rejected')).toBeVisible();

  await borrowerPage.goto('/requests/sent');
  await expect(borrowerPage.getByText('Rejected')).toBeVisible();

  await ownerContext.close();
  await borrowerContext.close();
});

test('borrower can cancel their own pending request', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);

  const borrowerContext = await browser.newContext();
  const borrowerPage = await borrowerContext.newPage();
  await registerStudent(borrowerPage);
  await createRequestViaApi(borrowerPage, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

  await borrowerPage.goto('/requests/sent');
  await borrowerPage.getByRole('button', { name: 'Cancel request' }).click();
  await expect(borrowerPage.getByText('Cancelled')).toBeVisible();

  await ownerContext.close();
  await borrowerContext.close();
});

test('a duplicate pending request for the same item and dates is rejected', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);

  const borrowerContext = await browser.newContext();
  const borrowerPage = await borrowerContext.newPage();
  await registerStudent(borrowerPage);
  await borrowerPage.goto(`/items/${item.id}`);
  await submitRequest(borrowerPage);
  await expect(borrowerPage.getByText('Request sent.')).toBeVisible();

  await borrowerPage.goto(`/items/${item.id}`);
  await submitRequest(borrowerPage);
  await expect(borrowerPage.getByRole('alert')).toContainText('already have a pending request');

  await ownerContext.close();
  await borrowerContext.close();
});
