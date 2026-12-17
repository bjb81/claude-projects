import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

test('AC19 header shows the signed in account and opens Account', async ({ page }) => {
  const errors = await setup(page);
  const who = page.locator('#header-account');
  await expect(who).toBeVisible();
  await expect(page.locator('#header-email')).toHaveText('brad@example.com');
  await expect(page.locator('#header-initial')).toHaveText('B');
  await who.click();
  await expect(page.locator('#account-email')).toHaveText('brad@example.com');
  expect(errors).toEqual([]);
});

test('AC19 header hides the account when signed out', async ({ page }) => {
  await setup(page);
  await page.getByRole('link', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('#header-account')).toBeHidden();
});

test('AC19 header fits a phone with a long email', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await setup(page);
  await page.evaluate(() => { document.getElementById('header-email').textContent = 'a.very.long.name.for.testing@example-domain.com'; });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await page.locator('#header-account').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});
