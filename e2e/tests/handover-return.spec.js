import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { createRequestViaApi, decideRequestViaApi, stepViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

const suffix = () => randomUUID().replaceAll('-', '').slice(0, 8);

/** A lender and a borrower in their own browsers, with a request already approved. */
async function approvedLoan(browser, baseURL) {
  const title = `Loan Telescope ${suffix()}`;
  const lenderContext = await browser.newContext({ baseURL });
  const lender = await lenderContext.newPage();
  await registerStudent(lender, { name: 'Lena Lender' });
  const item = await createItemViaApi(lender, { title });

  const borrowerContext = await browser.newContext({ baseURL });
  const borrower = await borrowerContext.newPage();
  await registerStudent(borrower, { name: 'Bo Borrower' });
  const request = await createRequestViaApi(borrower, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
  expect((await decideRequestViaApi(lender, request.id, 'approved')).ok()).toBe(true);

  return {
    title,
    id: request.id,
    lender,
    borrower,
    close: async () => {
      await lenderContext.close();
      await borrowerContext.close();
    },
  };
}

const open = (page, id) => page.goto(`/requests/${id}`);
const statusBadge = (page, text) => page.getByRole('main').getByText(text, { exact: true }).first();

test('the whole loan, step by step, from both sides', async ({ browser, baseURL }) => {
  const loan = await approvedLoan(browser, baseURL);

  // Approved: both people are asked to confirm the handover.
  await open(loan.lender, loan.id);
  await expect(loan.lender.getByRole('heading', { name: 'Meet up and hand it over' })).toBeVisible();
  await expect(loan.lender.getByRole('button', { name: 'Confirm handover' })).toBeVisible();
  await expect(loan.lender.locator('[aria-current="step"]')).toContainText('Handed over');

  // The lender confirms first and is then told to wait; the borrower still has to confirm.
  await loan.lender.getByRole('button', { name: 'Confirm handover' }).click();
  await expect(loan.lender.getByRole('heading', { name: 'Waiting for Bo Borrower to confirm' })).toBeVisible();
  await expect(loan.lender.getByRole('button', { name: 'Confirm handover' })).toHaveCount(0);
  await expect(statusBadge(loan.lender, 'Handover pending')).toBeVisible();

  await open(loan.borrower, loan.id);
  await expect(loan.borrower.getByRole('button', { name: 'Confirm handover' })).toBeVisible();
  await expect(loan.borrower.getByText('Confirmed', { exact: false }).first()).toBeVisible();
  await loan.borrower.getByRole('button', { name: 'Confirm handover' }).click();

  // Both confirmed: now on loan. The borrower can return it; the lender can only wait.
  await expect(loan.borrower.getByRole('heading', { name: 'Given it back?' })).toBeVisible();
  await expect(statusBadge(loan.borrower, 'Borrowed')).toBeVisible();
  await open(loan.lender, loan.id);
  await expect(loan.lender.getByRole('heading', { name: 'On loan to Bo Borrower' })).toBeVisible();
  await expect(loan.lender.getByRole('button', { name: "I've returned it" })).toHaveCount(0);

  // The borrower hands it back; the lender is asked to confirm.
  await loan.borrower.getByRole('button', { name: "I've returned it" }).click();
  await expect(loan.borrower.getByRole('heading', { name: 'Waiting for Lena Lender to confirm' })).toBeVisible();
  await expect(loan.borrower.getByRole('button', { name: 'Confirm return' })).toHaveCount(0);

  await open(loan.lender, loan.id);
  await expect(loan.lender.getByRole('heading', { name: 'Bo Borrower says it is back' })).toBeVisible();
  await loan.lender.getByRole('button', { name: 'Confirm return' }).click();

  // Completed, and it says so for both.
  await expect(loan.lender.getByRole('heading', { name: 'Loan complete' })).toBeVisible();
  await expect(statusBadge(loan.lender, 'Completed')).toBeVisible();
  await open(loan.borrower, loan.id);
  await expect(loan.borrower.getByRole('heading', { name: 'Loan complete' })).toBeVisible();

  await loan.close();
});

test('nobody can skip a step: no return before the handover, no completing it alone', async ({ browser, baseURL }) => {
  const loan = await approvedLoan(browser, baseURL);

  await open(loan.borrower, loan.id);
  await expect(loan.borrower.getByRole('button', { name: "I've returned it" })).toHaveCount(0);
  await expect(loan.borrower.getByRole('button', { name: 'Confirm return' })).toHaveCount(0);

  // Even calling the API directly, the server refuses to go out of order.
  expect((await stepViaApi(loan.borrower, loan.id, 'return-initiation')).status()).toBe(409);
  expect((await stepViaApi(loan.lender, loan.id, 'return-confirmations')).status()).toBe(409);

  await stepViaApi(loan.lender, loan.id, 'handover-confirmations');
  expect((await stepViaApi(loan.borrower, loan.id, 'return-initiation')).status()).toBe(409);

  await loan.close();
});

test('confirming twice is harmless', async ({ browser, baseURL }) => {
  const loan = await approvedLoan(browser, baseURL);

  const first = await stepViaApi(loan.lender, loan.id, 'handover-confirmations');
  const again = await stepViaApi(loan.lender, loan.id, 'handover-confirmations');
  expect(first.status()).toBe(200);
  expect(again.status()).toBe(200);
  expect((await again.json()).data.request.status).toBe('handover_pending');

  await open(loan.borrower, loan.id);
  await expect(loan.borrower.getByRole('button', { name: 'Confirm handover' })).toBeVisible();

  await loan.close();
});

test('only the two people on the loan can open it', async ({ browser, baseURL, page }) => {
  const loan = await approvedLoan(browser, baseURL);
  await registerStudent(page, { name: 'Sam Stranger' });

  await open(page, loan.id);
  await expect(page.getByText('We could not find that request.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm handover' })).toHaveCount(0);
  expect((await stepViaApi(page, loan.id, 'handover-confirmations')).status()).toBe(404);

  await loan.close();
});

test('the dashboard and notifications lead each person to the step they owe', async ({ browser, baseURL }) => {
  const loan = await approvedLoan(browser, baseURL);

  // The lender is asked, on the dashboard, to confirm the handover.
  await loan.lender.goto('/home');
  const prompt = loan.lender.getByRole('listitem').filter({ hasText: `confirm the handover of ${loan.title}` });
  await expect(prompt).toBeVisible();
  await expect(loan.lender.getByRole('link', { name: /Awaiting handover or return/ })).toContainText('1');
  await prompt.getByRole('link', { name: 'Open' }).click();
  await expect(loan.lender).toHaveURL(new RegExp(`/requests/${loan.id}$`));

  // Once both have confirmed, both are notified and the notification opens the loan.
  await loan.lender.getByRole('button', { name: 'Confirm handover' }).click();
  await expect(loan.lender.getByRole('heading', { name: 'Waiting for Bo Borrower to confirm' })).toBeVisible();
  await stepViaApi(loan.borrower, loan.id, 'handover-confirmations');

  await loan.borrower.goto('/notifications');
  const note = loan.borrower.getByRole('link', { name: new RegExp(`Handover of ${loan.title} from Lena Lender is confirmed`) });
  await expect(note).toBeVisible();
  await note.click();
  await expect(loan.borrower).toHaveURL(new RegExp(`/requests/${loan.id}$`));

  // And with nothing left to confirm, the lender's dashboard no longer asks.
  await loan.lender.goto('/home');
  await expect(loan.lender.getByRole('listitem').filter({ hasText: 'confirm the handover of' })).toHaveCount(0);
  await expect(loan.lender.getByRole('link', { name: /Awaiting handover or return/ })).toHaveCount(0);

  await loan.close();
});

test('the request lists point to the loan page and say whose turn it is', async ({ browser, baseURL }) => {
  const loan = await approvedLoan(browser, baseURL);

  await loan.borrower.goto('/requests/sent');
  await expect(loan.borrower.getByText('Your turn: confirm the handover')).toBeVisible();
  await loan.borrower.getByRole('link', { name: 'View details' }).first().click();
  await expect(loan.borrower).toHaveURL(new RegExp(`/requests/${loan.id}$`));

  await loan.close();
});
