import { test, expect } from '@playwright/test';
import { setup, card } from './helpers.js';

test('AC2 catalog shows every item with photo, name, and item number', async ({ page }) => {
  const errors = await setup(page);
  await expect(page.locator('#catalog-grid .card')).toHaveCount(8);
  await expect(page.locator('#catalog-count')).toHaveText('8 of 8 items');
  const tree = card(page, 'A466');
  await expect(tree.getByRole('heading', { name: 'twinkle tree' })).toBeVisible();
  await expect(tree.locator('.meta')).toContainText('A466');
  await expect(tree.locator('img')).toHaveAttribute('alt', 'twinkle tree');
  await expect(card(page, 'A465').locator('.placeholder')).toHaveText('j');
  expect(errors).toEqual([]);
});

test('AC3 search matches name, item number, and theme', async ({ page }) => {
  await setup(page);
  const search = page.getByLabel('Search the catalog');
  await search.fill('christmas');
  await expect(page.locator('#catalog-grid .card')).toHaveCount(2);
  await search.fill('a311');
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  await expect(card(page, 'A311')).toBeVisible();
  await search.fill('pinstripes chip');
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  await search.fill('zebra');
  await expect(page.locator('#catalog-grid .empty')).toContainText('No items match');
});

test('AC4 type and status filters narrow the catalog', async ({ page }) => {
  await setup(page);
  const type = page.getByRole('group', { name: 'Type' });
  const status = page.getByRole('group', { name: 'Status' });
  await type.getByRole('button', { name: 'Minis' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(5);
  await type.getByRole('button', { name: 'Bases' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(2);
  await type.getByRole('button', { name: 'More' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  await type.getByRole('button', { name: 'All' }).click();
  await status.getByRole('button', { name: 'Have' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  await status.getByRole('button', { name: 'Want' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  await status.getByRole('button', { name: 'Not marked' }).click();
  await expect(page.locator('#catalog-grid .card')).toHaveCount(6);
});

test('AC11 retired items show a Retired label', async ({ page }) => {
  await setup(page);
  await expect(card(page, 'A93').locator('.retired')).toHaveText('Retired');
  await expect(card(page, 'A466').locator('.retired')).toHaveCount(0);
});
