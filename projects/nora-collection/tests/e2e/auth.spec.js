import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

test('AC1 signed out user sees the sign in screen', async ({ page }) => {
  await setup(page, { signedIn: null });
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('#tabs')).toBeHidden();
});

test('AC1 wrong password shows a clear message', async ({ page }) => {
  await setup(page, { signedIn: null });
  await page.getByLabel('Email', { exact: true }).fill('brad@example.com');
  await page.getByLabel('Password', { exact: true }).fill('wrongpass');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#auth-message')).toHaveText('Email or password is wrong.');
});

test('AC1 badly formed email is caught before sending', async ({ page }) => {
  await setup(page, { signedIn: null });
  await page.getByLabel('Email', { exact: true }).fill('brad');
  await page.getByLabel('Password', { exact: true }).fill('secret1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#auth-message')).toContainText('name@example.com');
});

test('AC1 sign in, sign out, and create an account', async ({ page }) => {
  const errors = await setup(page, { signedIn: null });
  await page.getByLabel('Email', { exact: true }).fill('Brad@Example.com ');
  await page.getByLabel('Password', { exact: true }).fill('secret1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(8);
  await page.getByRole('link', { name: 'Account' }).click();
  await expect(page.locator('#account-email')).toHaveText('brad@example.com');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  await page.getByLabel('Email', { exact: true }).fill('new@example.com');
  await page.getByLabel('Password', { exact: true }).fill('newpass1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(8);
  await expect(page.locator('#catalog-grid .mark[aria-pressed="true"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('AC13 app without a database shows the setup message', async ({ page }) => {
  await page.route('**/config.js', route => route.fulfill({
    contentType: 'text/javascript', body: "window.NF_CONFIG = { supabaseUrl: '', supabaseKey: '' };"
  }));
  await setup(page, { memory: false });
  await expect(page.getByRole('heading', { name: 'Almost ready' })).toBeVisible();
  await expect(page.locator('#screen-auth')).toBeHidden();
});

test('AC18 change the password from the Account page', async ({ page }) => {
  const errors = await setup(page);
  await page.getByRole('link', { name: 'Account' }).click();
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.locator('#password-message')).toContainText('at least 6 characters');
  await page.locator('#new-password').fill('fresh123');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.locator('.toast')).toContainText('Password changed.');
  await page.getByRole('button', { name: 'Email me a reset link' }).click();
  await expect(page.locator('.toast')).toContainText('Reset link sent to brad@example.com');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByLabel('Email', { exact: true }).fill('brad@example.com');
  await page.getByLabel('Password', { exact: true }).fill('fresh123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(8);
  expect(errors).toEqual([]);
});

test('AC18 Forgot password? on the sign in screen asks for the email first', async ({ page }) => {
  await setup(page, { signedIn: null });
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.locator('#auth-message')).toContainText('Enter your email above');
  await page.getByLabel('Email', { exact: true }).fill('brad@example.com');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.locator('#auth-message')).toContainText('Check your email');
});

test('AC18 a reset link opens Set a new password, then the app', async ({ page }) => {
  await setup(page);
  await page.goto('about:blank');
  await page.goto('/#access_token=test&type=recovery');
  await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible();
  await expect(page.locator('#tabs')).toBeHidden();
  await page.locator('#recover-password').fill('again123');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(8);
  expect(new URL(page.url()).hash).not.toContain('recovery');
});
