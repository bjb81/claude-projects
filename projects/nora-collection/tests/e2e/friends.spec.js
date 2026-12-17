import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

async function openFriends(page) {
  await page.getByRole('link', { name: 'Friends' }).click();
}

test('AC8 a friend\'s lists show read only', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  await page.getByLabel("Friend's email").fill('AMY@example.com');
  await page.getByRole('button', { name: 'View lists' }).click();
  await expect(page.locator('#friend-title')).toHaveText('amy@example.com');
  const sw = page.getByRole('group', { name: "Friend's list" });
  await expect(sw.getByRole('button', { name: 'Wants (2)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#friend-grid .card')).toHaveCount(2);
  await expect(page.locator('#friend-grid .mark')).toHaveCount(0);
  await expect(page.locator('#friend-grid .card[data-id="K9"] .status')).toHaveText('Wants it');
  await sw.getByRole('button', { name: 'Has (1)' }).click();
  await expect(page.locator('#friend-grid .card[data-id="A311"] .status')).toHaveText('Has it');
});

test('AC9 unknown and badly formed emails show clear messages', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  const box = page.getByLabel("Friend's email");
  await box.fill('nobody@example.com');
  await page.getByRole('button', { name: 'View lists' }).click();
  await expect(page.locator('#friend-message')).toContainText('No account uses nobody@example.com');
  await box.fill('amy');
  await page.getByRole('button', { name: 'View lists' }).click();
  await expect(page.locator('#friend-message')).toContainText('name@example.com');
  await expect(page.locator('#friend-result')).toBeHidden();
});

test('AC10 save a friend, reopen with one tap, and remove', async ({ page }) => {
  await setup(page);
  await openFriends(page);
  await page.getByLabel("Friend's email").fill('amy@example.com');
  await page.getByRole('button', { name: 'View lists' }).click();
  await page.getByRole('button', { name: 'Save friend' }).click();
  await expect(page.getByRole('button', { name: 'Save friend' })).toBeHidden();
  await page.reload();
  await openFriends(page);
  await page.getByRole('button', { name: 'amy@example.com', exact: true }).click();
  await expect(page.locator('#friend-grid .card')).toHaveCount(2);
  await page.getByRole('button', { name: 'Remove amy@example.com' }).click();
  await expect(page.locator('.friend-list')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save friend' })).toBeVisible();
});
