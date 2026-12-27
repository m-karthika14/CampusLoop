import { randomUUID } from 'node:crypto';

export const PASSWORD = 'Passw0rd-long';

export const newStudentEmail = () => `student-${randomUUID()}@example.edu`;

export async function registerStudent(page, overrides = {}) {
  const email = overrides.email ?? newStudentEmail();
  const name = overrides.name ?? 'Asha Student';
  const password = overrides.password ?? PASSWORD;
  const confirmPassword = overrides.confirmPassword ?? password;

  await page.goto('/register');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('College email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(confirmPassword);
  await page.getByLabel('College', { exact: true }).fill(overrides.college ?? 'Example College');

  // A rejected submission (e.g. mismatched passwords) never reaches the network, so this
  // must not block on a response that will never arrive.
  const registered = page
    .waitForResponse((response) => response.url().includes('/api/v1/auth/register'), { timeout: 5000 })
    .catch(() => null);
  await page.getByRole('button', { name: 'Create account' }).click();
  await registered;

  return { email, name, password };
}

export async function logIn(page, email, password) {
  await page.goto('/login');
  await page.getByLabel('College email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}
