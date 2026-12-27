import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { createRequestViaApi, decideRequestViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

const suffix = () => randomUUID().replaceAll('-', '').slice(0, 8);

test('the date filter hides items booked for those dates and brings them back when cleared', async ({ browser, baseURL, page }) => {
  const word = `Avail${suffix()}`;
  const lenderContext = await browser.newContext({ baseURL });
  const lender = await lenderContext.newPage();
  await registerStudent(lender, { name: 'Lena Lender' });
  const booked = await createItemViaApi(lender, { title: `${word} Booked Camera` });
  await createItemViaApi(lender, { title: `${word} Free Camera` });

  const borrowerContext = await browser.newContext({ baseURL });
  const borrower = await borrowerContext.newPage();
  await registerStudent(borrower, { name: 'Bo Borrower' });
  const request = await createRequestViaApi(borrower, { itemId: booked.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(14) });
  await decideRequestViaApi(lender, request.id, 'approved');

  await registerStudent(page);
  await page.goto('/explore');
  await page.getByPlaceholder('Search items…').fill(word);
  await expect(page.getByText(`${word} Booked Camera`)).toBeVisible();
  await expect(page.getByText(`${word} Free Camera`)).toBeVisible();

  // Overlapping the booking: only the free one remains.
  await page.getByLabel('Free from').fill(daysFromNowISO(12));
  await page.getByLabel('Free until').fill(daysFromNowISO(16));
  await expect(page.getByText(`${word} Free Camera`)).toBeVisible();
  await expect(page.getByText(`${word} Booked Camera`)).toHaveCount(0);
  await expect(page.getByText('Showing only items nobody has booked for these dates.')).toBeVisible();

  // The booking ends the day this search starts, so it is free again (half-open dates).
  await page.getByLabel('Free from').fill(daysFromNowISO(14));
  await page.getByLabel('Free until').fill(daysFromNowISO(16));
  await expect(page.getByText(`${word} Booked Camera`)).toBeVisible();

  await page.getByRole('button', { name: 'Clear dates' }).click();
  await expect(page.getByLabel('Free from')).toHaveValue('');
  await expect(page.getByText(`${word} Booked Camera`)).toBeVisible();

  await lenderContext.close();
  await borrowerContext.close();
});

test('one date alone does not filter, and the page says what is needed', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/explore');

  await page.getByLabel('Free from').fill(daysFromNowISO(10));
  await expect(page.getByText('Choose both dates to filter.')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('an end date before the start is explained next to the filter', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/explore');

  await page.getByLabel('Free from').fill(daysFromNowISO(14));
  // The picker already stops an earlier end date, so set it the way a script or paste would.
  await page.getByLabel('Free until').evaluate((input, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, daysFromNowISO(10));

  await expect(page.getByRole('alert')).toContainText('The end date must be after the start date');
});
