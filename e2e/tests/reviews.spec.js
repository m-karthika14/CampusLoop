import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { completeLoanViaApi, createRequestViaApi, decideRequestViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

const suffix = () => randomUUID().replaceAll('-', '').slice(0, 8);

async function loan(browser, baseURL, { finish = true } = {}) {
  const title = `Review Camera ${suffix()}`;
  const lenderName = `Lena ${suffix()}`;
  const lenderContext = await browser.newContext({ baseURL });
  const lender = await lenderContext.newPage();
  const lenderAccount = await registerStudent(lender, { name: lenderName });
  const item = await createItemViaApi(lender, { title });

  const borrowerContext = await browser.newContext({ baseURL });
  const borrower = await borrowerContext.newPage();
  await registerStudent(borrower, { name: 'Bo Borrower' });
  const request = await createRequestViaApi(borrower, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
  await decideRequestViaApi(lender, request.id, 'approved');
  if (finish) await completeLoanViaApi(lender, borrower, request.id);

  return {
    title,
    lenderName,
    lenderEmail: lenderAccount.email,
    id: request.id,
    lender,
    borrower,
    close: async () => {
      await lenderContext.close();
      await borrowerContext.close();
    },
  };
}

const stars = (page, count) => page.locator('label', { hasText: count === 1 ? '1 star' : `${count} stars` }).click();

test('both people can review each other once the loan is complete', async ({ browser, baseURL }) => {
  const done = await loan(browser, baseURL);

  await done.borrower.goto(`/requests/${done.id}`);
  await expect(done.borrower.getByRole('heading', { name: `How was ${done.lenderName}?` })).toBeVisible();
  await stars(done.borrower, 5);
  await done.borrower.getByLabel('Comment (optional)').fill('Clear instructions and a great camera.');
  await done.borrower.getByRole('button', { name: 'Submit review' }).click();

  // The form is replaced by the review itself, and the other person is still to review.
  await expect(done.borrower.getByRole('button', { name: 'Submit review' })).toHaveCount(0);
  await expect(done.borrower.getByText('Clear instructions and a great camera.')).toBeVisible();
  await expect(done.borrower.getByText(`Thanks for reviewing ${done.lenderName}`)).toBeVisible();

  await done.lender.goto(`/requests/${done.id}`);
  await expect(done.lender.getByRole('heading', { name: 'How was Bo Borrower?' })).toBeVisible();
  await expect(done.lender.getByText('Clear instructions and a great camera.')).toBeVisible();
  await stars(done.lender, 4);
  await done.lender.getByRole('button', { name: 'Submit review' }).click();
  await expect(done.lender.getByRole('button', { name: 'Submit review' })).toHaveCount(0);
  // Both reviews of the loan are now on the page, one from each person.
  await expect(done.lender.getByRole('img', { name: '5 out of 5 stars' })).toBeVisible();
  await expect(done.lender.getByRole('img', { name: '4 out of 5 stars' })).toBeVisible();

  await done.close();
});

test('a rating is required, and the form says so', async ({ browser, baseURL }) => {
  const done = await loan(browser, baseURL);

  await done.borrower.goto(`/requests/${done.id}`);
  await done.borrower.getByRole('button', { name: 'Submit review' }).click();

  await expect(done.borrower.getByText('Choose a rating from 1 to 5')).toBeVisible();
  await expect(done.borrower.getByRole('button', { name: 'Submit review' })).toBeVisible();

  await done.close();
});

test('there is no review form until the loan is complete', async ({ browser, baseURL }) => {
  const open = await loan(browser, baseURL, { finish: false });

  await open.borrower.goto(`/requests/${open.id}`);
  await expect(open.borrower.getByRole('heading', { name: /Meet up and hand it over/ })).toBeVisible();
  await expect(open.borrower.getByRole('button', { name: 'Submit review' })).toHaveCount(0);
  await expect(open.borrower.getByRole('heading', { name: 'Reviews' })).toHaveCount(0);

  await open.close();
});

test('a review shows on the lender’s profile with an average, and on their card in the directory', async ({ browser, baseURL }) => {
  const done = await loan(browser, baseURL);
  await done.borrower.goto(`/requests/${done.id}`);
  await stars(done.borrower, 4);
  await done.borrower.getByLabel('Comment (optional)').fill('Reliable and friendly.');
  await done.borrower.getByRole('button', { name: 'Submit review' }).click();
  await expect(done.borrower.getByRole('button', { name: 'Submit review' })).toHaveCount(0);

  // Their public profile: the average, the loan, and the review with its author.
  await done.borrower.goto('/students');
  await done.borrower.getByLabel('Search students').fill(done.lenderName);
  const card = done.borrower.getByRole('link', { name: new RegExp(done.lenderName) });
  await expect(card.getByText('4.0')).toBeVisible();
  await card.click();

  await expect(done.borrower.getByRole('heading', { level: 1, name: done.lenderName })).toBeVisible();
  const reviews = done.borrower.getByRole('region', { name: 'Reviews' });
  await expect(reviews.getByText('4.0 average from 1 review.')).toBeVisible();
  await expect(reviews.getByText('Reliable and friendly.')).toBeVisible();
  await expect(reviews.getByRole('link', { name: 'Bo Borrower' })).toBeVisible();
  await expect(done.borrower.getByText('Loans completed')).toBeVisible();

  await done.close();
});

test('the reviewed person is told, and the notification opens their profile', async ({ browser, baseURL }) => {
  const done = await loan(browser, baseURL);
  await done.borrower.goto(`/requests/${done.id}`);
  await stars(done.borrower, 5);
  await done.borrower.getByRole('button', { name: 'Submit review' }).click();
  await expect(done.borrower.getByRole('button', { name: 'Submit review' })).toHaveCount(0);

  await done.lender.goto('/notifications');
  const note = done.lender.getByRole('link', { name: /Bo Borrower gave you 5 stars/ });
  await expect(note).toBeVisible();
  await note.click();
  await expect(done.lender.getByRole('heading', { level: 1, name: done.lenderName })).toBeVisible();

  await done.close();
});

test('someone outside the loan cannot review it', async ({ browser, baseURL, page }) => {
  const done = await loan(browser, baseURL);
  await registerStudent(page, { name: 'Sam Stranger' });

  await page.goto(`/requests/${done.id}`);
  await expect(page.getByText('We could not find that request.')).toBeVisible();
  const attempt = await page.request.post('/api/v1/reviews', {
    headers: { 'X-Requested-With': 'campusloop' },
    data: { transactionId: done.id, rating: 1, comment: 'Never met them.' },
  });
  expect(attempt.status()).toBe(404);

  await done.close();
});
