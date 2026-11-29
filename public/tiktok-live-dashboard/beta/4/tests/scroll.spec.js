const { test, expect } = require('@playwright/test');

test('Chat owns scrollbar and stays pinned bottom', async ({ page }) => {
  await page.goto('/index.html?debug=true&debugc=true');
  // Wait for at least one comment
  await page.waitForSelector('#comments-log li', { timeout: 15000 });
  const chatBox = page.locator('.widget.chat .scrollbox');
  await expect(chatBox).toBeVisible();

  const hasScrollbar = await chatBox.evaluate(el => el.scrollHeight > el.clientHeight);
  expect(hasScrollbar).toBeTruthy();

  const atBottom = await chatBox.evaluate(el => {
    return Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 4;
  });
  expect(atBottom).toBeTruthy();
});

test('Recent Gifts has its own scrollbar and Clear All works', async ({ page }) => {
  await page.goto('/index.html?debug=true&debugc=true');
  const giftsList = page.locator('#recent-gifts');
  await page.waitForSelector('#recent-gifts li', { timeout: 20000 });

  const rgScroll = page.locator('.widget.recent .scrollbox');
  const rgHasScrollbar = await rgScroll.evaluate(el => el.scrollHeight > el.clientHeight);
  expect(rgHasScrollbar).toBeTruthy();

  // Clear all
  await page.click('#btn-clear-gifts');
  await expect(giftsList.locator('li')).toHaveCount(0, { timeout: 5000 });
});
