import { test, expect, invitationPath } from './party-fixture';

test.use({ reducedMotion: 'no-preference' });

test('the photo and sections arrive gently once and remain usable when revisited', async ({
  page,
}) => {
  await page.goto(invitationPath);
  await expect(page.locator('.winter-hero-art')).toHaveCSS('opacity', '1');
  const card = page.locator('.time-keepsake');
  await expect(card).toHaveCSS('opacity', '0');
  const intro = page.locator('#invitation-intro');
  await intro.scrollIntoViewIfNeeded();
  await expect(intro.locator('h1')).toHaveCSS('opacity', '1');
  await expect(intro.locator('.hero-title-line').first()).toHaveCSS(
    'animation-name',
    'hero-title-light',
  );
  await expect(intro.locator('.winter-subtitle')).toHaveCSS('opacity', '1');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveCSS('opacity', '1');
  await intro.scrollIntoViewIfNeeded();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveCSS('opacity', '1');
  await card.locator('summary').click();
  await expect(card.locator('.calendar-menu')).toBeVisible();
  const repository = page.getByRole('link', { name: 'کد پروژه در گیت‌هاب', exact: true });
  await expect(repository).toHaveAttribute(
    'href',
    'https://github.com/amastaneh/yalda-night-invitation',
  );
  await repository.scrollIntoViewIfNeeded();
  await expect(repository).toBeVisible();
});
