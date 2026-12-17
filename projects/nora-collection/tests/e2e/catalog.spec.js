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

test('AC15 retired items show their details, closed until tapped', async ({ page }) => {
  await setup(page);
  const chick = card(page, 'A93');
  const details = chick.locator('details.details');
  await expect(details).not.toHaveAttribute('open', '');
  await expect(chick.getByText('A93a NF Stamp; A93b Smooth')).toBeHidden();
  await chick.getByText('Details').click();
  await expect(chick.getByText('A93a NF Stamp; A93b Smooth')).toBeVisible();
  await expect(details.locator('dt')).toHaveText(['Theme', 'Season', 'Original price', 'Variants']);
  await expect(details.locator('dd').nth(2)).toHaveText('$17.00');
  const height = await chick.locator('summary').evaluate(e => e.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(44);
  await expect(card(page, 'A466').locator('details')).toHaveCount(0);
});

test('AC15 an item without an item number shows "No item number" and keeps its own id', async ({ page }) => {
  await page.route('**/data/catalog.json', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
    updated: null, count: 1, items: [{ id: 'x:ole', sku: null, name: 'Ole!', category: 'mini', image: null, url: null, price: null, tags: ['sombrero'], season: 'Cinco de Mayo', firstSeen: null, onSite: false }]
  }) }));
  const errors = await setup(page, { routeCatalog: false });
  const ole = card(page, 'x:ole');
  await expect(ole.locator('.meta')).toContainText('No item number');
  await ole.getByRole('button', { name: 'Have: Ole!' }).click();
  await expect(ole.getByRole('button', { name: 'Have: Ole!' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(card(page, 'x:ole').getByRole('button', { name: 'Have: Ole!' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Search the catalog').fill('sombrero');
  await expect(page.locator('#catalog-grid .card')).toHaveCount(1);
  expect(errors).toEqual([]);
});
