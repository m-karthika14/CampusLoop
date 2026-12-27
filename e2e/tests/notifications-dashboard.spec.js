import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { createRequestViaApi, decideRequestViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

const suffix = () => randomUUID().replaceAll('-', '').slice(0, 8);

async function otherStudent(browser, baseURL, overrides) {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  const student = await registerStudent(page, overrides);
  return { context, page, ...student };
}

const tile = (page, name) => page.getByRole('link', { name });

test.describe('dashboard', () => {
  test('a brand-new student sees zeros and helpful empty states', async ({ page }) => {
    await registerStudent(page, { name: 'Newcomer Student' });

    await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Newcomer Student' })).toBeVisible();
    await expect(page.getByText('Nothing is waiting on you')).toBeVisible();
    await expect(page.getByText('Nothing booked yet')).toBeVisible();
    await expect(page.getByText('Nothing yet. Requests and decisions will appear here.')).toBeVisible();
    await expect(tile(page, /Active listings/)).toContainText('0');
    await expect(tile(page, /Incoming requests/)).toContainText('0');
    // The getting-started checklist is for exactly this student.
    await expect(page.getByRole('heading', { name: 'Get set up' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Add your first item' })).toBeVisible();
  });

  test('counts reflect what is really saved', async ({ page }) => {
    await registerStudent(page);
    await createItemViaApi(page, { title: `Counted A ${suffix()}` });
    await createItemViaApi(page, { title: `Counted B ${suffix()}` });
    const paused = await createItemViaApi(page, { title: `Counted C ${suffix()}` });
    await page.request.patch(`/api/v1/items/${paused.id}/status`, {
      headers: { 'X-Requested-With': 'campusloop' },
      data: { status: 'inactive' },
    });

    await page.goto('/home');

    await expect(tile(page, /Active listings/)).toContainText('2');
    await expect(tile(page, /Inactive listings/)).toContainText('1');
    // With a listing in place, that checklist step is shown as done (struck through).
    await expect(page.getByText('Add your first item')).toHaveCSS('text-decoration-line', 'line-through');
  });

  test('a lender sees who is waiting and can jump straight to the request', async ({ page, browser, baseURL }) => {
    const title = `Dash Telescope ${suffix()}`;
    await registerStudent(page, { name: 'Lena Lender' });
    const item = await createItemViaApi(page, { title });

    const borrower = await otherStudent(browser, baseURL, { name: 'Bo Borrower' });
    await createRequestViaApi(borrower.page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    await page.goto('/home');
    await expect(tile(page, /Incoming requests/)).toContainText('1');
    await expect(page.getByText(`Bo Borrower wants ${title}`)).toBeVisible();
    await expect(page.getByText('1 request is waiting for your answer.')).toBeVisible();

    await page.getByRole('link', { name: 'Review' }).click();
    await expect(page).toHaveURL(/\/requests\/received$/);

    await borrower.context.close();
  });

  test('an approved booking shows under Coming up for both people, with the right role', async ({ page, browser, baseURL }) => {
    const title = `Dash Camera ${suffix()}`;
    await registerStudent(page, { name: 'Lena Lender' });
    const item = await createItemViaApi(page, { title });
    const borrower = await otherStudent(browser, baseURL, { name: 'Bo Borrower' });
    const request = await createRequestViaApi(borrower.page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    expect((await decideRequestViaApi(page, request.id, 'approved')).ok()).toBe(true);

    await page.goto('/home');
    const lending = page.getByRole('listitem').filter({ hasText: title });
    await expect(lending.getByText('Lending')).toBeVisible();
    await expect(tile(page, /Lending now/)).toContainText('1');

    await borrower.page.goto('/home');
    const borrowing = borrower.page.getByRole('listitem').filter({ hasText: title });
    await expect(borrowing.getByText('Borrowing')).toBeVisible();
    await expect(tile(borrower.page, /Borrowing now/)).toContainText('1');

    await borrower.context.close();
  });

  test('a tile leads to the page that handles it', async ({ page }) => {
    await registerStudent(page);
    await tile(page, /Active listings/).click();
    await expect(page).toHaveURL(/\/my-items$/);

    await page.goto('/home');
    await tile(page, /Outgoing requests/).click();
    await expect(page).toHaveURL(/\/requests\/sent$/);
  });

  test('shows only the signed-in student’s own data', async ({ page, browser, baseURL }) => {
    const title = `Private Dash Item ${suffix()}`;
    const busy = await otherStudent(browser, baseURL, { name: 'Busy Lender' });
    const item = await createItemViaApi(busy.page, { title });
    const asker = await otherStudent(browser, baseURL, { name: 'Busy Borrower' });
    await createRequestViaApi(asker.page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    await registerStudent(page);
    await page.goto('/home');

    await expect(tile(page, /Active listings/)).toContainText('0');
    await expect(tile(page, /Incoming requests/)).toContainText('0');
    await expect(page.getByText(title)).toHaveCount(0);

    await busy.context.close();
    await asker.context.close();
  });
});

test.describe('notifications', () => {
  test('a new request reaches the lender, shows on the bell, and reading it clears the count', async ({ page, browser, baseURL }) => {
    const title = `Bell Whiteboard ${suffix()}`;
    await registerStudent(page, { name: 'Lena Lender' });
    const item = await createItemViaApi(page, { title });
    const borrower = await otherStudent(browser, baseURL, { name: 'Bo Borrower' });
    await createRequestViaApi(borrower.page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    await page.goto('/home');
    await expect(page.getByRole('link', { name: 'Notifications, 1 unread' })).toBeVisible();

    await page.getByRole('link', { name: 'Notifications, 1 unread' }).click();
    await expect(page).toHaveURL(/\/notifications$/);
    const note = page.getByRole('link', { name: new RegExp(`Bo Borrower asked to borrow your ${title}`) });
    await expect(note).toBeVisible();
    await expect(note).toContainText('Unread');

    await note.click();
    await expect(page).toHaveURL(/\/requests\/received$/);
    await expect(page.getByRole('link', { name: 'Notifications', exact: true })).toBeVisible();

    await borrower.context.close();
  });

  test('the borrower is told about the decision', async ({ page, browser, baseURL }) => {
    const title = `Decision Lens ${suffix()}`;
    const lender = await otherStudent(browser, baseURL, { name: 'Lena Lender' });
    const item = await createItemViaApi(lender.page, { title });
    await registerStudent(page);
    const request = await createRequestViaApi(page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    await decideRequestViaApi(lender.page, request.id, 'approved');

    await page.goto('/notifications');
    await expect(page.getByText(`Lena Lender approved your request for ${title}`)).toBeVisible();

    await lender.context.close();
  });

  test('unread filter, mark-all-as-read and empty states', async ({ page, browser, baseURL }) => {
    await registerStudent(page, { name: 'Lena Lender' });
    const item = await createItemViaApi(page, { title: `Filter Item ${suffix()}` });
    const borrower = await otherStudent(browser, baseURL, { name: 'Bo Borrower' });
    await createRequestViaApi(borrower.page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    await createRequestViaApi(borrower.page, { itemId: item.id, startDate: daysFromNowISO(20), endDate: daysFromNowISO(22) });

    await page.goto('/notifications');
    await expect(page.getByRole('link', { name: /Bo Borrower asked to borrow/ })).toHaveCount(2);
    await page.getByRole('button', { name: /^Unread/ }).click();
    await expect(page.getByRole('link', { name: /Bo Borrower asked to borrow/ })).toHaveCount(2);

    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(page.getByText('You are all caught up. Nothing unread.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();

    await page.getByRole('button', { name: 'See all notifications' }).click();
    await expect(page.getByRole('link', { name: /Bo Borrower asked to borrow/ })).toHaveCount(2);

    await borrower.context.close();
  });

  test('another student never sees someone else’s notifications', async ({ page, browser, baseURL }) => {
    const title = `Hidden Note ${suffix()}`;
    const lender = await otherStudent(browser, baseURL, { name: 'Lena Lender' });
    const item = await createItemViaApi(lender.page, { title });
    const borrower = await otherStudent(browser, baseURL, { name: 'Bo Borrower' });
    await createRequestViaApi(borrower.page, { itemId: item.id, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    await registerStudent(page);
    await page.goto('/notifications');

    await expect(page.getByText('No notifications yet.')).toBeVisible();
    await expect(page.getByText(title)).toHaveCount(0);

    await lender.context.close();
    await borrower.context.close();
  });
});
