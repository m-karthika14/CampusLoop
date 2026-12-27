import { expect, test } from '@playwright/test';

import { logIn, newStudentEmail, PASSWORD, registerStudent } from '../fixtures/users.fixture.js';

const welcome = (page) => page.getByRole('heading', { name: 'Welcome, Asha Student' });

test('register, stay signed in after reload, log out and log back in', async ({ page }) => {
  const { email } = await registerStudent(page);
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
  await registerStudent(page, { email: newStudentEmail(), confirmPassword: 'Different-1' });

  await expect(page.getByText('Passwords do not match')).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);
});

test('a duplicate email is rejected', async ({ page }) => {
  const email = newStudentEmail();
  await registerStudent(page, { email });
  await expect(welcome(page)).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await registerStudent(page, { email });

  await expect(page.getByRole('alert')).toHaveText('An account with this email already exists');
});

test('wrong credentials show a generic message', async ({ page }) => {
  await logIn(page, newStudentEmail(), 'wrong-pass-1');

  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect');
});

test('an ended session returns to login with a message', async ({ page, context }) => {
  await registerStudent(page);
  await expect(welcome(page)).toBeVisible();

  await context.clearCookies();
  // The app re-checks the session when the tab becomes visible again.
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));

  await expect(page).toHaveURL(/\/login$/, { timeout: 45_000 });
  await expect(page.getByText('Your session has ended. Please log in again.')).toBeVisible();
});
