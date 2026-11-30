const { test, expect } = require('@playwright/test');

test('app opent en toont geen onopgevangen JavaScript-fouten', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('body')).not.toBeEmpty();
  expect(pageErrors, 'Onopgevangen JavaScript-fouten').toEqual([]);
});

test('pagina veroorzaakt geen horizontale overflow', async ({ page }) => {
  await page.goto('/');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(
    dimensions.content,
    `Horizontale overflow: content ${dimensions.content}px, viewport ${dimensions.viewport}px`,
  ).toBeLessThanOrEqual(dimensions.viewport);
});
