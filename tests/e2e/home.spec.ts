import { expect, test } from '@playwright/test';

test.describe('home page', () => {
  test('renders hero constellation, selected work, experience, about, and contact sections', async ({
    page,
  }) => {
    await page.goto('./');

    // No duplicate IDs anywhere on the page
    const duplicateIds = await page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
      const seen = new Set<string>();
      const dupes: string[] = [];
      for (const id of ids) {
        if (seen.has(id)) dupes.push(id);
        seen.add(id);
      }
      return dupes;
    });
    expect(duplicateIds).toEqual([]);

    // Hero name
    await expect(page.locator('h1')).toHaveText('Fatma Hazem');

    // Hero has 5 featured project card links in exact order with data-cover and correct hrefs
    const expectedFeatured = [
      { slug: 'ser-el-sanaa', title: /ser el sanaa/i },
      { slug: 'taxico', title: /taxico/i },
      { slug: 'educational-dashboard', title: /educational dashboard/i },
      { slug: 'resrvo', title: /resrvo/i },
      { slug: 'book-store', title: /book store/i },
    ];

    const projectCards = page.locator('[data-hero-cards] a[data-card][data-slug]');
    await expect(projectCards).toHaveCount(5);

    for (let i = 0; i < expectedFeatured.length; i++) {
      const card = projectCards.nth(i);
      const { slug, title } = expectedFeatured[i];
      await expect(card).toHaveAttribute('data-slug', slug);
      await expect(card).toHaveAttribute('href', new RegExp(`/fatma-hazem/work/${slug}/$`));
      await expect(card).toContainText(title);
      const dataCover = await card.getAttribute('data-cover');
      expect(dataCover && dataCover.trim().length > 0, `data-cover missing for ${slug}`).toBe(true);
    }

    // Section anchor cards exist in hero
    await expect(page.locator('[data-hero-cards] a[data-card][data-card-kind="section"]')).toHaveCount(
      3,
    );

    // All four main sections exist
    await expect(page.locator('#work')).toBeVisible();
    await expect(page.locator('#experience')).toBeVisible();
    await expect(page.locator('#about')).toBeVisible();
    await expect(page.locator('#contact')).toBeVisible();

    // #work shows team label on the three team projects and has "More work" link
    const workSection = page.locator('#work');
    const teamLabels = workSection.getByText('Team project · Fatma led design and research');
    await expect(teamLabels).toHaveCount(3);
    const moreWorkLink = workSection.locator('a[href$="/fatma-hazem/more/"]');
    await expect(moreWorkLink).toBeVisible();
    await expect(moreWorkLink).toContainText(/more work/i);

    // #experience lists the 5 clients, 4 external links (target=_blank rel=noopener), and 0 images
    const expSection = page.locator('#experience');
    await expect(expSection.locator('img')).toHaveCount(0);

    for (const client of [/premium card/i, /knfrm/i, /lugmety/i, /argaam/i, /34ml careers/i]) {
      await expect(expSection).toContainText(client);
    }

    const expectedUrls = [
      'https://premiumcard.net/',
      'https://knfrm.com/',
      'https://lugmety.com/',
      'https://34ml.com/careers/',
    ];
    for (const url of expectedUrls) {
      const link = expSection.locator(`a[href="${url}"]`);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener');
    }
    await expect(expSection.locator('a[target="_blank"]')).toHaveCount(4);
  });
});
