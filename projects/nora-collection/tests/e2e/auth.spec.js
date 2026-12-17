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
