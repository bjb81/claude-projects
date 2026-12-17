import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

async function openFriends(page) {
  await page.getByRole('link', { name: 'Friends' }).click();
}

async function addFriend(page, email) {
  await page.getByLabel("Friend's email").fill(email);
  await page.getByRole('button', { name: 'Add friend' }).click();
}

test('AC8 a friend\'s lists show read only', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  await addFriend(page, 'AMY@example.com');
  await expect(page.locator('#friend-title')).toHaveText('amy@example.com');
  const sw = page.getByRole('group', { name: "Friend's list", exact: true });
  await expect(sw.getByRole('button', { name: 'Wants (2)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#friend-grid .card')).toHaveCount(2);
  await expect(page.locator('#friend-grid .mark')).toHaveCount(0);
  await expect(page.locator('#friend-grid .card[data-id="K9"] .status')).toHaveText('Wants it');
  await sw.getByRole('button', { name: 'Has (1)' }).click();
  await expect(page.locator('#friend-grid .card[data-id="A311"] .status')).toHaveText('Has it');
});

test('AC9 unknown and badly formed emails show clear messages and save nothing', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  await addFriend(page, 'nobody@example.com');
  await expect(page.locator('#friend-message')).toContainText('No account uses nobody@example.com');
  await addFriend(page, 'amy');
  await expect(page.locator('#friend-message')).toContainText('name@example.com');
  await expect(page.locator('#friend-result')).toBeHidden();
  await expect(page.locator('.friend-list')).toHaveCount(0);
});

test('AC10 Add friend saves at once, reopens with one tap, and removes', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  await addFriend(page, 'amy@example.com');
  await expect(page.getByRole('button', { name: 'amy@example.com', exact: true })).toBeVisible();
  await expect(page.getByLabel("Friend's email")).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Save friend' })).toHaveCount(0);
  await page.reload();
  await openFriends(page);
  await page.getByRole('button', { name: 'amy@example.com', exact: true }).click();
  await expect(page.locator('#friend-grid .card')).toHaveCount(2);
  await page.getByRole('button', { name: 'Remove amy@example.com' }).click();
  await expect(page.locator('.friend-list')).toHaveCount(0);
  await expect(page.locator('#friend-result')).toBeHidden();
});

test('AC17 search and filter a friend\'s list', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  await addFriend(page, 'amy@example.com');
  await expect(page.locator('#friend-count')).toHaveText('2 of 2 items');
  const types = page.getByRole('group', { name: "Friend's list type" });
  await types.getByRole('button', { name: 'Bases' }).click();
  await expect(page.locator('#friend-grid .card')).toHaveCount(1);
  await expect(page.locator('#friend-grid .card[data-id="K9"]')).toBeVisible();
  await types.getByRole('button', { name: 'All' }).click();
  await page.getByLabel("Search this friend's list").fill('jolly');
  await expect(page.locator('#friend-grid .card')).toHaveCount(1);
  await expect(page.locator('#friend-count')).toHaveText('1 of 2 items');
  await page.getByLabel("Search this friend's list").fill('zebra');
  await expect(page.locator('#friend-grid')).toContainText('No items match');
});
