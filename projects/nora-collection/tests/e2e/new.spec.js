import { test, expect } from '@playwright/test';
import { setup, card } from './helpers.js';

test('AC20 pieces added after the starting load show New and the New filter lists them', async ({ page }) => {
  const errors = await setup(page, { now: '2026-12-28T10:00:00' });
  await expect(card(page, 'A466').locator('.new-badge')).toHaveText('New');
  await expect(card(page, 'A466').locator('.new-badge')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(card(page, 'A465').locator('.new-badge')).toHaveCount(0);
  await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'New' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  await expect(card(page, 'A466')).toBeVisible();
  expect(errors).toEqual([]);
});

test('AC20 the New badge goes away after 30 days', async ({ page }) => {
  await setup(page, { now: '2027-02-01T10:00:00' });
  await expect(page.locator('#catalog-grid .new-badge')).toHaveCount(0);
  await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'New' }).click();
  await expect(page.locator('#catalog-grid .empty')).toBeVisible();
});
