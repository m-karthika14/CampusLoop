import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { test } from '@playwright/test';

import { daysFromNowISO } from '../fixtures/dates.js';
import { seedShowcase } from '../fixtures/showcase.fixture.js';

/**
 * Regenerates docs/screenshots from a real running app and a real (in-memory) database, so
 * every image in the documentation is a genuine capture. Run with: npm run screenshots
 */
const OUT = join(import.meta.dirname, '..', '..', 'docs', 'screenshots');
mkdirSync(OUT, { recursive: true });

const SETTLE_MS = 2200;

async function capture(page, name, path) {
  if (path) await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(SETTLE_MS);
  await page.screenshot({ path: join(OUT, `${name}.png`) });
}

test('capture the documentation screenshots', async ({ browser, baseURL, page }) => {
  const showcase = await seedShowcase(browser, baseURL);
  const { lender, borrower, items, requests } = showcase;

  // Signed out
  await page.setViewportSize({ width: 1280, height: 800 });
  await capture(page, '01-landing', '/');
  await capture(page, '02-register', '/register');

  // The lender's side
  await capture(lender.page, '03-dashboard', '/home');
  await capture(lender.page, '04-explore', '/explore');
  await capture(lender.page, '05-students', '/students');

  await lender.page.goto(`/students/${lender.id}`);
  await lender.page.waitForTimeout(SETTLE_MS + 800);
  await lender.page.screenshot({ path: join(OUT, '06-student-profile.png') });

  await capture(lender.page, '07-edit-profile', '/profile');
  await capture(lender.page, '08-my-items', '/my-items');
  await capture(lender.page, '09-requests-received', '/requests/received');
  await capture(lender.page, '10-loan-in-progress', `/requests/${requests.inProgress}`);
  await capture(lender.page, '11-notifications', '/notifications');

  // The borrower's side
  const borrowerPage = borrower.page;
  await borrowerPage.goto('/match');
  await borrowerPage.getByLabel('What do you need?').fill('I need a scientific calculator for my exam');
  await borrowerPage.getByLabel('Start date').fill(daysFromNowISO(25));
  await borrowerPage.getByRole('button', { name: 'Borrow for 3 days' }).click();
  await borrowerPage.getByRole('button', { name: 'Find matches' }).click();
  await borrowerPage.getByRole('article').first().waitFor();
  await borrowerPage.waitForTimeout(SETTLE_MS + 800);
  await borrowerPage.screenshot({ path: join(OUT, '12-smart-match.png') });

  await capture(borrowerPage, '13-item-details', `/items/${items.camera.id}`);
  await capture(borrowerPage, '14-loan-review', `/requests/${requests.completed}`);

  // Phone
  await borrowerPage.setViewportSize({ width: 390, height: 844 });
  await capture(borrowerPage, '15-mobile-dashboard', '/home');
  await borrowerPage.getByRole('button', { name: 'Open menu' }).click();
  await borrowerPage.waitForTimeout(700);
  await borrowerPage.screenshot({ path: join(OUT, '16-mobile-menu.png') });

  await showcase.close();
});
