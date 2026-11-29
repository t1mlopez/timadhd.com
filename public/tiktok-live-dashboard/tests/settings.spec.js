const { test, expect } = require('@playwright/test');

test('Settings round-trip via URL', async ({ page }) => {
  await page.goto('/index.html?avatars=true&font-size=18&line-height=1.5&overlay-width=480&key=blue');
  await page.click('#btn-settings');
  await expect(page.locator('#opt-avatars')).toBeChecked();
  await expect(page.locator('#font-size')).toHaveValue('18');
  await expect(page.locator('#line-height')).toHaveValue('1.5');

  // Save should update the URL
  const [response] = await Promise.all([
    page.waitForNavigation({ waitUntil: 'load' }),
    page.click('#btn-save')
  ]);
  const url = page.url();
  expect(url).toContain('avatars=true');
  expect(url).toContain('font-size=18');
  expect(url).toContain('line-height=1.5');
});
