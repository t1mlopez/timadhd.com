const { test, expect } = require('@playwright/test');

test('overlay.html style parity via params', async ({ page }) => {
  await page.goto('/overlay.html?connect=0&key=blue&w=420&tfs=20&afs=14&x=12&y=12');
  const box = page.locator('.box');
  await expect(box).toBeVisible();

  const width = await box.evaluate(el => getComputedStyle(el).width);
  expect(width).toBe('420px');

  const bg = await box.evaluate(el => getComputedStyle(el).backgroundColor);
  // blue-screen fallback is pure blue
  expect(bg).toBe('rgb(0, 0, 255)');

  const authorFs = await page.locator('.author').evaluate(el => getComputedStyle(el).fontSize);
  const textFs = await page.locator('.text').evaluate(el => getComputedStyle(el).fontSize);
  expect(authorFs).toBe('14px');
  expect(textFs).toBe('20px');
});
