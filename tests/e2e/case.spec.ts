import { expect, test } from '@playwright/test';

const FEATURED = [
  { slug: 'ser-el-sanaa', title: 'Ser El Sanaa', hasLearned: true },
  { slug: 'taxico', title: 'TAXICO', hasLearned: false },
  { slug: 'educational-dashboard', title: 'Educational Dashboard', hasLearned: false },
  { slug: 'resrvo', title: 'Resrvo', hasLearned: false },
  { slug: 'book-store', title: 'Book Store', hasLearned: false },
];

const NON_FEATURED = [
  {
    title: 'E-learning Website',
    behanceUrl: 'https://www.behance.net/gallery/205284997/E-learning-Website',
  },
  {
    title: 'Ramadan Habit Tracker',
    behanceUrl: 'https://www.behance.net/gallery/193418549/Ramadan-(Habit-tracker)',
  },
  {
    title: 'Real Estate Landing Page',
    behanceUrl: 'https://www.behance.net/gallery/194669653/Real-estate-Landing-Page',
  },
  {
    title: 'Header UI Design',
    behanceUrl: 'https://www.behance.net/gallery/195431565/header-Ui-Design',
  },
  {
    title: 'Logo & Flat Character',
    behanceUrl:
      'https://www.behance.net/gallery/202529865/ITI-illustrator-Tasks-MY-LOGO-MY-Flat-Character-',
  },
  {
    title: 'Social Media Posts',
    behanceUrl:
      'https://www.behance.net/gallery/202529393/ItI-Tasks-Social-Media-Posts-Photoshop',
  },
];

test.describe('case study pages, more work, and 404', () => {
  for (const project of FEATURED) {
    test(`deep link /work/${project.slug}/ renders title, loaded images, and correct optional sections`, async ({
      page,
    }) => {
      const response = await page.goto(`work/${project.slug}/`);
      expect(response?.status()).toBe(200);

      await expect(page.locator('h1')).toHaveText(project.title);
      await expect(page.locator('[data-case-header]')).toBeVisible();

      const lessonsHeading = page.getByRole('heading', { name: 'Lessons' });
      if (project.hasLearned) {
        await expect(lessonsHeading).toBeVisible();
      } else {
        await expect(lessonsHeading).toHaveCount(0);
      }

      // Scroll every image into view so lazy images load, then verify naturalWidth > 0
      const imgs = page.locator('main img');
      const count = await imgs.count();
      expect(count).toBeGreaterThanOrEqual(4); // cover + >= 3 screens

      for (let i = 0; i < count; i++) {
        const img = imgs.nth(i);
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(async () => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
          .toBe(true);
      }
    });
  }

  test('Book Store next project wraps to Ser El Sanaa', async ({ page }) => {
    await page.goto('work/book-store/');
    const nextLink = page.locator('a[href$="/fatma-hazem/work/ser-el-sanaa/"]');
    await expect(nextLink).toBeVisible();
    await expect(nextLink).toContainText(/Next:\s*Ser El Sanaa/i);
  });

  test('/more/ lists the 6 non-featured projects linking to Behance', async ({ page }) => {
    const response = await page.goto('more/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText('More work');

    for (const item of NON_FEATURED) {
      const link = page.locator(`main a[href="${item.behanceUrl}"]`);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener');
      await expect(link).toContainText(item.title);
    }

    await expect(page.locator('main a[href$="/fatma-hazem/#work"]')).toBeVisible();
  });

  test('unknown route serves the 404 page with a link home', async ({ page }) => {
    const response = await page.goto('does-not-exist/');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Lost in space');
    await expect(page.locator('main a[href$="/fatma-hazem/"]')).toBeVisible();
  });
});
