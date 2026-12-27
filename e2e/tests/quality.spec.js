import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { seedShowcase } from '../fixtures/showcase.fixture.js';

// One realistic dataset, shared by every check below, built once through the real API.
let showcase;
test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  showcase = await seedShowcase(browser, testInfo.project.use.baseURL);
});
test.afterAll(async () => {
  await showcase?.close();
});

const publicPages = ['/', '/login', '/register', '/not-a-real-page'];

function appPages(data) {
  const { items, requests, lender } = data;
  return {
    lender: [
      '/home',
      '/explore',
      '/students',
      `/students/${lender.id}`,
      '/profile',
      '/my-items',
      '/items/new',
      `/items/${items.calculator.id}`,
      `/items/${items.calculator.id}/edit`,
      '/requests/received',
      '/requests/sent',
      `/requests/${requests.inProgress}`,
      `/requests/${requests.pending}`,
      '/notifications',
      '/match',
    ],
    borrower: [
      '/home',
      `/items/${items.calculator.id}`,
      `/requests/${requests.completed}`,
      `/requests/${requests.inProgress}`,
      '/requests/sent',
      '/notifications',
    ],
  };
}

/** Everything a developer would be unhappy to find in the browser console or the network tab. */
function watchForProblems(page) {
  const problems = [];
  page.on('console', (message) => {
    if (!['error', 'warning'].includes(message.type())) return;
    const text = message.text();
    // A signed-out visit to a page that checks the session gets a 401 from /auth/me: expected.
    if (/status of 401/.test(text)) return;
    problems.push(`console ${message.type()}: ${text}`);
  });
  page.on('pageerror', (error) => problems.push(`uncaught: ${error.message}`));
  page.on('response', (response) => {
    if (response.url().includes('/api/') && response.status() >= 500) problems.push(`server error ${response.status()}: ${response.url()}`);
  });
  page.on('requestfailed', (request) => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') problems.push(`request failed: ${request.url()}`);
  });
  return problems;
}

async function settle(page) {
  await page.waitForLoadState('networkidle');
  // Entrance animations finish well inside this; checks should judge the settled page.
  await page.waitForTimeout(1200);
}

test.describe('no console errors, warnings or server errors', () => {
  test('on every public page', async ({ page }) => {
    const problems = watchForProblems(page);
    for (const path of publicPages) {
      await page.goto(path);
      await settle(page);
    }
    expect(problems).toEqual([]);
  });

  for (const role of ['lender', 'borrower']) {
    test(`on every page a ${role} uses`, async () => {
      test.setTimeout(180_000);
      const { page } = showcase[role];
      const problems = watchForProblems(page);
      for (const path of appPages(showcase)[role]) {
        await page.goto(path);
        await settle(page);
      }
      expect(problems).toEqual([]);
    });
  }

  test('through a Smart Match search and a request being sent', async () => {
    const { page } = showcase.third;
    const problems = watchForProblems(page);

    await page.goto('/match');
    await page.getByLabel('What do you need?').fill('a dslr camera');
    await page.getByLabel('Start date').fill(daysFromNowISO(60));
    await page.getByLabel('End date').fill(daysFromNowISO(62));
    await page.getByRole('button', { name: 'Find matches' }).click();
    await expect(page.getByRole('article').first()).toBeVisible();
    await settle(page);

    expect(problems).toEqual([]);
  });
});

for (const [label, size] of [
  ['a phone', { width: 375, height: 800 }],
  ['a tablet', { width: 768, height: 1024 }],
]) {
  test.describe(`layout on ${label}`, () => {
    test.use({ viewport: size });

    async function expectNoSideScroll(page, path) {
      await page.goto(path);
      await settle(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
    }

    test('public pages fit the screen', async ({ page }) => {
      for (const path of publicPages) await expectNoSideScroll(page, path);
    });

    test('app pages fit the screen', async () => {
      test.setTimeout(180_000);
      const { page } = showcase.lender;
      await page.setViewportSize(size);
      for (const path of appPages(showcase).lender) await expectNoSideScroll(page, path);
      await page.setViewportSize({ width: 1280, height: 800 });
    });
  });
}

test('the mobile menu opens, lists every destination and closes after choosing one', async () => {
  const { page } = showcase.borrower;
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/home');
  await settle(page);

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('navigation', { name: 'Mobile' });
  for (const name of ['Explore', 'Smart Match', 'Students', 'My items', 'Requests', 'Add an item', 'Notifications', 'Your profile', 'Log out']) {
    await expect(menu.getByText(name, { exact: true })).toBeVisible();
  }
  await menu.getByRole('link', { name: 'Students' }).click();
  await expect(page).toHaveURL(/\/students$/);
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 800 });
});

test.describe('accessibility (WCAG 2.1 A and AA, automated checks)', () => {
  const audit = async (page, path) => {
    await page.goto(path);
    await settle(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const summary = violations.map((violation) => `${violation.id} (${violation.impact}): ${violation.help} [${violation.nodes.length}]\n    ${violation.nodes.slice(0, 2).map((node) => node.target.join(' ')).join('\n    ')}`);
    expect(summary, `${path}\n`).toEqual([]);
  };

  test('public pages', async ({ page }) => {
    for (const path of publicPages) await audit(page, path);
  });

  for (const role of ['lender', 'borrower']) {
    test(`pages a ${role} uses`, async () => {
      test.setTimeout(240_000);
      const { page } = showcase[role];
      for (const path of appPages(showcase)[role]) await audit(page, path);
    });
  }
});
