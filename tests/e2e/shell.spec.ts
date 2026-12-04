import { expect, test } from '@playwright/test';

test.describe('site shell', () => {
  test('renders lang="en", header contact links, reachable CV, and Skip to work first focusable', async ({
    page,
  }) => {
    await page.goto('./');

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // First focusable element must be "Skip to work"
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveText('Skip to work');

    const header = page.locator('header');
    await expect(header.locator('a[href="mailto:fatmahazem233@gmail.com"]')).toBeVisible();
    await expect(
      header.locator('a[href="https://www.linkedin.com/in/fatma-hazem-38221b240"]'),
    ).toBeVisible();
    await expect(header.locator('a[href="https://www.behance.net/fatmahazem1"]')).toBeVisible();

    const cvLink = header.locator('a[href$="/fatma-hazem/cv/Fatma_Hazem_CV.pdf"]');
    await expect(cvLink).toBeVisible();
    const cvHref = await cvLink.getAttribute('href');
    expect(cvHref).toBeTruthy();

    const cvResponse = await page.request.get(new URL(cvHref!, page.url()).toString());
    expect(cvResponse.status()).toBe(200);
  });
});
