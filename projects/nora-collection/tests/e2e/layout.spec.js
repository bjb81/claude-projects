import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

test('AC14 fits a 390 px phone with 44 px tap targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  for (const tab of ['Catalog', 'My lists', 'Friends', 'Account']) {
    await page.getByRole('link', { name: tab }).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${tab} overflows`).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => [...document.querySelectorAll('button, a, input')]
      .filter(e => e.offsetParent !== null)
      .map(e => ({ text: e.textContent.trim() || e.id, h: e.getBoundingClientRect().height }))
      .filter(x => x.h < 44));
    expect(small, `${tab} small targets`).toEqual([]);
  }
});
