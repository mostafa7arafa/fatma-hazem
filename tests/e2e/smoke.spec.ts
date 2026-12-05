import { expect, test } from '@playwright/test';

test('home page responds 200 under /fatma-hazem/ with expected title', async ({ page }) => {
  const response = await page.goto('./');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Fatma Hazem/);
});

test('case study /work/taxico/ responds 200', async ({ page }) => {
  const response = await page.goto('work/taxico/');
  expect(response?.status()).toBe(200);
});

test('/404.html responds 200', async ({ page }) => {
  const response = await page.goto('404.html');
  expect(response?.status()).toBe(200);
});

test('/more/ is gone (404)', async ({ page }) => {
  const response = await page.goto('more/');
  expect(response?.status()).toBe(404);
});
