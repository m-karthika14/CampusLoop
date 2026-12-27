import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { createRequestViaApi, decideRequestViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

test('an approved booking blocks a new request for overlapping dates', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);

  const firstContext = await browser.newContext();
  const firstPage = await firstContext.newPage();
  await registerStudent(firstPage);
  const first = await createRequestViaApi(firstPage, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(15) });
  await decideRequestViaApi(ownerPage, first.id, 'approved');

  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  await registerStudent(secondPage);
  await secondPage.goto(`/items/${item.id}`);
  await secondPage.getByLabel('Start date').fill(daysFromNowISO(12));
  await secondPage.getByLabel('End date').fill(daysFromNowISO(18));
  await secondPage.getByRole('button', { name: 'Send request' }).click();

  await expect(secondPage.getByRole('alert')).toContainText('already booked');

  await ownerContext.close();
  await firstContext.close();
  await secondContext.close();
});

test('adjacent half-open ranges on the same item can both be approved', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);
  const boundary = daysFromNowISO(10);

  const firstContext = await browser.newContext();
  const firstPage = await firstContext.newPage();
  await registerStudent(firstPage);
  const first = await createRequestViaApi(firstPage, { itemId: item.id, startDate: daysFromNowISO(5), endDate: boundary });

  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  await registerStudent(secondPage);
  const second = await createRequestViaApi(secondPage, { itemId: item.id, startDate: boundary, endDate: daysFromNowISO(15) });

  expect((await decideRequestViaApi(ownerPage, first.id, 'approved')).status()).toBe(200);
  expect((await decideRequestViaApi(ownerPage, second.id, 'approved')).status()).toBe(200);

  await ownerContext.close();
  await firstContext.close();
  await secondContext.close();
});

test('a rejected request does not block the same dates afterwards', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);
  const dates = { startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) };

  const borrowerContext = await browser.newContext();
  const borrowerPage = await borrowerContext.newPage();
  await registerStudent(borrowerPage);
  const first = await createRequestViaApi(borrowerPage, { itemId: item.id, ...dates });
  await decideRequestViaApi(ownerPage, first.id, 'rejected');

  const second = await createRequestViaApi(borrowerPage, { itemId: item.id, ...dates });
  expect((await decideRequestViaApi(ownerPage, second.id, 'approved')).status()).toBe(200);

  await ownerContext.close();
  await borrowerContext.close();
});

test('only one of two simultaneously-approved overlapping requests succeeds', async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await registerStudent(ownerPage);
  const item = await createItemViaApi(ownerPage);

  const firstContext = await browser.newContext();
  const firstPage = await firstContext.newPage();
  await registerStudent(firstPage);
  const first = await createRequestViaApi(firstPage, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(15) });

  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  await registerStudent(secondPage);
  const second = await createRequestViaApi(secondPage, { itemId: item.id, startDate: daysFromNowISO(12), endDate: daysFromNowISO(18) });

  const [firstResponse, secondResponse] = await Promise.all([
    decideRequestViaApi(ownerPage, first.id, 'approved'),
    decideRequestViaApi(ownerPage, second.id, 'approved'),
  ]);

  expect([firstResponse.status(), secondResponse.status()].sort()).toEqual([200, 409]);

  await ownerContext.close();
  await firstContext.close();
  await secondContext.close();
});
