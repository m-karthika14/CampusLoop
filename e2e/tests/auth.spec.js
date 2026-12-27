import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

const PASSWORD = 'Passw0rd-long';
const newEmail = () => `student-${randomUUID()}@example.edu`;

async function register(page, email, confirm = PASSWORD) {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Asha Student');
  await page.getByLabel('College email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(confirm);
  await page.getByLabel('College', { exact: true }).fill('Example College');
  await page.getByRole('button', { name: 'Create account' }).click();
}

async function logIn(page, email, password) {
  await page.getByLabel('College email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

const welcome = (page) => page.getByRole('heading', { name: 'Welcome, Asha Student' });

test('register, stay signed in after reload, log out and log back in', async ({ page }) => {
  const email = newEmail();
  await register(page, email);
  await expect(welcome(page)).toBeVisible();

  await page.reload();
  await expect(welcome(page)).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/home');
  await expect(page).toHaveURL(/\/login$/);

  await logIn(page, email, PASSWORD);
  await expect(welcome(page)).toBeVisible();
});

test('mismatched passwords are not submitted', async ({ page }) => {
  await register(page, newEmail(), 'Different-1');

  await expect(page.getByText('Passwords do not match')).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);
});

test('a duplicate email is rejected', async ({ page }) => {
  const email = newEmail();
  await register(page, email);
  await page.getByRole('button', { name: 'Log out' }).click();
  await register(page, email);

  await expect(page.getByRole('alert')).toHaveText('An account with this email already exists');
});

test('wrong credentials show a generic message', async ({ page }) => {
  await page.goto('/login');
  await logIn(page, newEmail(), 'wrong-pass-1');

  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect');
});

test('an ended session returns to login with a message', async ({ page, context }) => {
  await register(page, newEmail());
  await expect(welcome(page)).toBeVisible();

  await context.clearCookies();
  // The app re-checks the session when the tab becomes visible again.
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));

  await expect(page).toHaveURL(/\/login$/, { timeout: 45_000 });
  await expect(page.getByText('Your session has ended. Please log in again.')).toBeVisible();
});
