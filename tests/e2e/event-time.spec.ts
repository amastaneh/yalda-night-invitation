import { readFile } from 'node:fs/promises';
import { test, expect, invitationPath } from './party-fixture';
import event from '../../config/event.json' with { type: 'json' };

test('the date card stays readable and calendar choices work at every screen size', async ({
  page,
}) => {
  await page.goto(invitationPath);
  const card = page.locator('.time-keepsake');
  await expect(card.locator('.venue-leaf-month')).toHaveText('دی');
  await expect(card.locator('.venue-leaf-day')).toHaveText('۱');
  await expect(card.locator('.venue-leaf-year')).toHaveText('۲۵۸۵');
  await expect(card.locator('.venue-date-caption strong')).toHaveText('سه‌شنبه');
  await expect(card.locator('.venue-date-leaf')).toHaveAttribute('datetime', event.startsAt);
  await expect(card.locator('.venue-time-hours time').last()).toHaveAttribute(
    'datetime',
    event.endsAt,
  );
  await expect(card.locator('.venue-time-hours')).toContainText('۱۹:۰۰');
  await expect(card.locator('.venue-time-hours')).toContainText('۲۴:۰۰');
  const toggle = card.locator('summary');
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await toggle.click();
    const menu = card.locator('.calendar-menu');
    await expect(menu).toBeVisible();
    expect(
      await menu.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return box.left >= 0 && box.right <= innerWidth;
      }),
    ).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await menu.getByRole('link', { name: 'تقویم گوگل', exact: true }).press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
  }
  await toggle.click();
  const google = new URL(
    (await card.getByRole('link', { name: 'تقویم گوگل', exact: true }).getAttribute('href')) || '',
  );
  expect(google.hostname).toBe('calendar.google.com');
  expect(google.searchParams.get('ctz')).toBe('America/Toronto');
  const downloading = page.waitForEvent('download');
  await card.getByRole('button', { name: 'تقویم اپل یا دریافت فایل' }).click();
  const downloaded = await downloading;
  const text = await readFile((await downloaded.path())!, 'utf8');
  expect(text).toContain('DTSTART:20261223T000000Z');
  expect(text).toContain('DTEND:20261223T050000Z');
  await page.locator('.venue-address').click();
  await expect(card.locator('.calendar-menu')).toBeHidden();
});
