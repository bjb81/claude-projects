import { test, expect } from '@playwright/test';
import { setup, card } from './helpers.js';

const pressed = (page, id, mark) => card(page, id).locator(`.mark.${mark}`);

test('AC5 Have and Want toggle, one status per item', async ({ page }) => {
  await setup(page);
  await pressed(page, 'A465', 'have').click();
  await expect(pressed(page, 'A465', 'have')).toHaveAttribute('aria-pressed', 'true');
  await pressed(page, 'A465', 'want').click();
  await expect(pressed(page, 'A465', 'want')).toHaveAttribute('aria-pressed', 'true');
  await expect(pressed(page, 'A465', 'have')).toHaveAttribute('aria-pressed', 'false');
  await pressed(page, 'A465', 'want').click();
  await expect(pressed(page, 'A465', 'want')).toHaveAttribute('aria-pressed', 'false');
});

test('AC6 marks survive a reload', async ({ page }) => {
  await setup(page);
  await pressed(page, 'K9', 'have').click();
  await pressed(page, 'A466', 'have').click();
  await page.reload();
  await expect(pressed(page, 'K9', 'have')).toHaveAttribute('aria-pressed', 'true');
  await expect(pressed(page, 'A466', 'have')).toHaveAttribute('aria-pressed', 'false');
});

test('AC7 My lists shows counts and matching items', async ({ page }) => {
  await setup(page);
  await pressed(page, 'A02', 'want').click();
  await page.getByRole('link', { name: 'My lists' }).click();
  const lists = page.getByRole('group', { name: 'List' });
  await expect(lists.getByRole('button', { name: 'Have (1)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#lists-grid .card')).toHaveCount(1);
  await expect(page.locator('#lists-grid .card[data-id="A466"]')).toBeVisible();
  await lists.getByRole('button', { name: 'Want (2)' }).click();
  await expect(page.locator('#lists-grid .card')).toHaveCount(2);
  await page.locator('#lists-grid .card[data-id="A02"] .mark.have').click();
  await expect(lists.getByRole('button', { name: 'Have (2)' })).toBeVisible();
});

test('AC5 a cleared button looks cleared while the mouse is still on it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no mouse hover');
  await setup(page);
  const button = pressed(page, 'A465', 'have');
  const untouched = await pressed(page, 'A02', 'have').evaluate(e => getComputedStyle(e).backgroundColor);
  await button.click();
  await expect(button).not.toHaveCSS('background-color', untouched);
  await button.click();
  await button.hover();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toHaveCSS('background-color', untouched);
});
