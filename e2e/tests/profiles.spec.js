import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { createItemViaApi } from '../fixtures/items.fixture.js';
import { registerStudent } from '../fixtures/users.fixture.js';

const uniqueSurname = () => `Zq${randomUUID().replaceAll('-', '').slice(0, 10)}`;

/** A second, separately signed-in student, so one test can see another's public profile. */
async function otherStudent(browser, baseURL, overrides) {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  const student = await registerStudent(page, overrides);
  return { context, page, ...student };
}

test('a student can update their profile and the change persists', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/profile');

  await page.getByLabel('Department').fill('Marine Biology');
  await page.getByLabel('Study year').selectOption('3');
  await page.getByLabel('Bio').fill('I lend out snorkels and field guides.');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Profile updated' })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Department')).toHaveValue('Marine Biology');
  await expect(page.getByLabel('Study year')).toHaveValue('3');
  await expect(page.getByLabel('Bio')).toHaveValue('I lend out snorkels and field guides.');
});

test('save is disabled until something changes, and a bad photo link is explained', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/profile');

  const save = page.getByRole('button', { name: 'Save changes' });
  await expect(save).toBeDisabled();

  await page.getByLabel('Profile photo link').fill('http://example.com/me.png');
  await expect(save).toBeEnabled();
  await save.click();

  await expect(page.getByText('Enter a secure (https) web address')).toBeVisible();
});

test('the live preview follows what is typed', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/profile');

  await page.getByLabel('Full name').fill('Preview Person');
  await expect(page.getByRole('complementary', { name: 'Profile preview' }).getByText('Preview Person')).toBeVisible();
});

test('students can find each other in the directory and open a public profile', async ({ page, browser, baseURL }) => {
  const surname = uniqueSurname();
  const other = await otherStudent(browser, baseURL, { name: `Dana ${surname}`, college: 'Harbour College' });
  await registerStudent(page);

  await page.goto('/students');
  await page.getByLabel('Search students').fill(surname);
  await expect(page.getByRole('heading', { name: `Dana ${surname}` })).toBeVisible();

  await page.getByRole('link', { name: /Dana .* View profile/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Dana ${surname}` })).toBeVisible();
  await expect(page.getByText('Harbour College')).toBeVisible();
  // Another student's email is never shown.
  await expect(page.getByText(other.email)).toHaveCount(0);

  await other.context.close();
});

test('the directory narrows by department and shows an empty state', async ({ page, browser, baseURL }) => {
  const surname = uniqueSurname();
  const department = `Dept${surname}`;
  const other = await otherStudent(browser, baseURL, { name: `Eli ${surname}` });
  await other.page.goto('/profile');
  await other.page.getByLabel('Department').fill(department);
  await other.page.getByRole('button', { name: 'Save changes' }).click();
  await expect(other.page.getByRole('status').filter({ hasText: 'Profile updated' })).toBeVisible();

  await registerStudent(page);
  await page.goto('/students');
  await page.getByRole('button', { name: department }).click();
  await expect(page.getByRole('heading', { name: `Eli ${surname}` })).toBeVisible();

  await page.getByLabel('Search students').fill('no-such-person-anywhere');
  await expect(page.getByText('No students match that search')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByLabel('Search students')).toHaveValue('');

  await other.context.close();
});

test('a public profile lists active items only', async ({ page, browser, baseURL }) => {
  const surname = uniqueSurname();
  const other = await otherStudent(browser, baseURL, { name: `Finn ${surname}` });
  await createItemViaApi(other.page, { title: `Shown ${surname}` });
  const hidden = await createItemViaApi(other.page, { title: `Hidden ${surname}` });
  await other.page.request.patch(`/api/v1/items/${hidden.id}/status`, {
    headers: { 'X-Requested-With': 'campusloop' },
    data: { status: 'inactive' },
  });

  await registerStudent(page);
  await page.goto('/students');
  await page.getByLabel('Search students').fill(surname);
  await page.getByRole('link', { name: /Finn .* View profile/ }).click();

  await expect(page.getByText(`Shown ${surname}`)).toBeVisible();
  await expect(page.getByText(`Hidden ${surname}`)).toHaveCount(0);

  await other.context.close();
});

test('your own public profile offers a way to edit it', async ({ page }) => {
  await registerStudent(page, { name: 'Self Viewer' });
  await page.goto('/profile');
  await page.getByRole('link', { name: 'See your public profile' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Self Viewer' })).toBeVisible();
  await page.getByRole('link', { name: 'Edit your profile' }).click();
  await expect(page).toHaveURL(/\/profile$/);
});

test('an unknown student shows a friendly message', async ({ page }) => {
  await registerStudent(page);
  await page.goto('/students/000000000000000000000000');
  await expect(page.getByText('We could not find that student.')).toBeVisible();
  await page.getByRole('link', { name: 'Back to students' }).click();
  await expect(page).toHaveURL(/\/students$/);
});
