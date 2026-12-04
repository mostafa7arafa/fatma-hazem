import { expect, test } from '@playwright/test';

test('home page responds 200 under /fatma-hazem/ with expected title', async ({ page }) => {
  const response = await page.goto('./');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Fatma Hazem/);
});
