import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { createItemViaApi } from '../fixtures/items.fixture.js';
import { createRequestViaApi, decideRequestViaApi } from '../fixtures/requests.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

const START = daysFromNowISO(20);
const END = daysFromNowISO(22);

/** A short token no other test uses, so results are not polluted by shared data. */
const token = () => `Zx${randomUUID().replaceAll('-', '').slice(0, 8)}`;

async function lenderWith(browser, baseURL, items) {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await registerStudent(page, { name: 'Lena Lender' });
  const created = [];
  for (const item of items) created.push(await createItemViaApi(page, item));
  return { context, page, items: created };
}

async function findMatches(page, query, { start = START, end = END, category } = {}) {
  await page.goto('/match');
  await page.getByLabel('What do you need?').fill(query);
  await page.getByLabel('Start date').fill(start);
  await page.getByLabel('End date').fill(end);
  if (category) await page.getByLabel('Category').selectOption(category);
  await page.getByRole('button', { name: 'Find matches' }).click();
}

const cardTitles = (page) => page.getByRole('article').getByRole('heading', { level: 3 }).allTextContents();

test('an exact match is ranked first, labelled, and explained', async ({ page, browser, baseURL }) => {
  const word = token();
  const lender = await lenderWith(browser, baseURL, [
    { title: `${word} Telescope`, description: 'Eight inch reflector for stargazing.', category: 'Other' },
    { title: 'Star Chart', description: `Poster that mentions ${word} somewhere.`, category: 'Other' },
  ]);
  await registerStudent(page);

  await findMatches(page, `${word} telescope`);

  const first = page.getByRole('article').first();
  await expect(first.getByRole('heading', { level: 3 })).toHaveText(`${word} Telescope`);
  await expect(first.getByText('Exact match')).toBeVisible();
  await expect(first.getByRole('img', { name: /\d+ percent match/ })).toBeVisible();
  await expect(first.getByText('Available for the requested dates')).toBeVisible();
  await expect(first.getByText(/Title matches/)).toBeVisible();

  await lender.context.close();
});

test('synonyms find the expected listing', async ({ page, browser, baseURL }) => {
  const word = token();
  const lender = await lenderWith(browser, baseURL, [
    { title: `${word} Casio fx-991EX`, description: 'Solar powered.', category: 'Study Equipment' },
  ]);
  await registerStudent(page);

  await findMatches(page, `${word} calculator`);

  const card = page.getByRole('article').filter({ hasText: `${word} Casio fx-991EX` });
  await expect(card.getByRole('heading', { level: 3 })).toBeVisible();
  await expect(card.getByText('Title says “casio”, a type of calculator')).toBeVisible();

  await lender.context.close();
});

test('your own, inactive and unavailable listings are left out', async ({ page, browser, baseURL }) => {
  const word = token();
  const lender = await lenderWith(browser, baseURL, [
    { title: `${word} Visible Projector`, category: 'Event Equipment' },
    { title: `${word} Booked Projector`, category: 'Event Equipment' },
    { title: `${word} Inactive Projector`, category: 'Event Equipment' },
  ]);
  const [, booked, inactive] = lender.items;
  await lender.page.request.patch(`/api/v1/items/${inactive.id}/status`, {
    headers: { 'X-Requested-With': 'campusloop' },
    data: { status: 'inactive' },
  });

  await registerStudent(page);
  await createItemViaApi(page, { title: `${word} Own Projector`, category: 'Event Equipment' });
  const request = await createRequestViaApi(page, { itemId: booked.id, startDate: START, endDate: END });
  expect((await decideRequestViaApi(lender.page, request.id, 'approved')).ok()).toBe(true);

  await findMatches(page, `${word} projector`);

  await expect(page.getByRole('heading', { level: 3, name: `${word} Visible Projector` })).toBeVisible();
  const titles = await cardTitles(page);
  expect(titles).not.toContain(`${word} Booked Projector`);
  expect(titles).not.toContain(`${word} Inactive Projector`);
  expect(titles).not.toContain(`${word} Own Projector`);

  await lender.context.close();
});

test('related items are shown as clearly labelled alternatives', async ({ page, browser, baseURL }) => {
  const word = token();
  // Glassware is "related to" a microscope in the dictionary. No other test lists a microscope,
  // so nothing in the shared database can be an exact match for this search.
  const lender = await lenderWith(browser, baseURL, [
    { title: `${word} Glass Beaker Set`, description: 'Borosilicate, 250ml.', category: 'Lab Equipment' },
  ]);
  await registerStudent(page);

  await findMatches(page, `${word} microscope`);

  await expect(page.getByText('No exact match is free for those dates')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Alternatives' })).toBeVisible();
  const card = page.getByRole('article').filter({ hasText: `${word} Glass Beaker Set` });
  await expect(card.getByText('Alternative', { exact: true })).toBeVisible();
  await expect(card.getByText('Exact match')).toHaveCount(0);
  await expect(card.getByText(/often goes with/)).toBeVisible();

  await lender.context.close();
});

test('the same search gives the same order every time', async ({ page, browser, baseURL }) => {
  const word = token();
  // A word outside the synonym dictionary, so only these four listings can be exact matches.
  const lender = await lenderWith(browser, baseURL, [1, 2, 3, 4].map((n) => ({ title: `${word} Telescope ${n}`, category: 'Other' })));
  await registerStudent(page);

  // Other tests' telescopes may show up as labelled alternatives; only this test's own are compared.
  const own = () => page.getByRole('article').filter({ hasText: word });
  const ownTitles = async () => (await own().getByRole('heading', { level: 3 }).allTextContents());

  await findMatches(page, `${word} telescope`);
  await expect(own()).toHaveCount(4);
  const first = await ownTitles();

  await page.getByRole('button', { name: 'Find matches' }).click();
  await expect(own()).toHaveCount(4);
  expect(await ownTitles()).toEqual(first);

  await lender.context.close();
});

test('asking for something nobody has gives a helpful message', async ({ page }) => {
  await registerStudent(page);
  await findMatches(page, `quixotic ${token()} periscope`);

  await expect(page.getByText(/Nothing is available for those dates/)).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});

test('bad input is explained next to the field', async ({ page }) => {
  await registerStudent(page);
  await findMatches(page, 'calculator', { start: END, end: START });

  await expect(page.getByText('The end date must be after the start date')).toBeVisible();
});

test('a match leads to the request form with the searched dates filled in', async ({ page, browser, baseURL }) => {
  const word = token();
  const lender = await lenderWith(browser, baseURL, [{ title: `${word} Lab Coat`, category: 'Lab Equipment' }]);
  await registerStudent(page);

  await findMatches(page, `${word} lab coat`);
  await page.getByRole('link', { name: 'Request these dates' }).first().click();

  await expect(page.getByRole('heading', { level: 1, name: `${word} Lab Coat` })).toBeVisible();
  await expect(page.getByLabel('Start date')).toHaveValue(START);
  await expect(page.getByLabel('End date')).toHaveValue(END);

  await lender.context.close();
});
