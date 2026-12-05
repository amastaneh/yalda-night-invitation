import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { Pool } from 'pg';
import hosting from '../../config/hosting.json' with { type: 'json' };

test('Neon host can add and edit a family and use its new invitation immediately', async ({
  page,
  request,
}) => {
  test.skip(process.env.NEON_E2E !== '1', 'Explicit isolated Neon branch integration test only.');
  const connectionString = readFileSync(
    'work/private-data/neon-development-url.txt',
    'utf8',
  ).trim();
  if (connectionString.includes('ep-small-field-bdzprdtj'))
    throw new Error('Production database is forbidden in this test.');
  const pool = new Pool({ connectionString, max: 1 });
  const slug = String(800000 + Math.floor(Math.random() * 99999));
  const password = readFileSync('work/private-data/host-admin-password.txt', 'utf8').trim();
  try {
    const rejected = await request.post('/api/party', {
      data: { path: '/api/host/family', method: 'POST', body: { name: 'Unauthorized' } },
    });
    expect((await rejected.json()).status).toBe(401);
    await page.goto(`/${hosting.hostPath}/`);
    await page.getByLabel('رمز مدیریت', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'ورود به مدیریت', exact: true }).click();
    await page.getByRole('button', { name: 'افزودن خانواده', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('نام خانواده', { exact: true }).fill('خانوادهٔ آزمون موقت');
    await dialog.getByLabel('کد دعوت', { exact: true }).fill(slug);
    await dialog.getByLabel('نام عضو 1', { exact: true }).fill('مهمان آزمون');
    await dialog.getByLabel('حضور عضو 1', { exact: true }).selectOption('attending');
    await dialog.getByRole('button', { name: 'ذخیرهٔ اطلاعات', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    const family = page.locator('.host-family').filter({ hasText: 'خانوادهٔ آزمون موقت' });
    await family.getByRole('button', { name: /^ویرایش خانواده/ }).click();
    await dialog.getByLabel('نام عضو 1', { exact: true }).fill('مهمان ویرایش‌شده');
    await dialog.getByLabel('کارت هدیه', { exact: true }).check();
    await dialog.getByLabel('پارکینگ نیاز دارند', { exact: true }).check();
    await dialog.getByLabel('برند و مدل', { exact: true }).fill('Toyota Corolla');
    const vehicleFields = dialog.locator('.host-edit-vehicle input');
    await expect(vehicleFields).toHaveCount(4);
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const [brand, color, plate, spot] = await vehicleFields.evaluateAll((inputs) =>
        inputs.map((input) => input.getBoundingClientRect().top),
      );
      expect(brand).toBeCloseTo(color, 0);
      expect(plate).toBeCloseTo(spot, 0);
      expect(plate).toBeGreaterThan(brand);
    }
    await dialog.getByLabel('رنگ', { exact: true }).fill('سفید');
    await dialog.getByLabel('پلاک', { exact: true }).fill('NEON TEST');
    await dialog.getByLabel('شمارهٔ پارکینگ رزروشده', { exact: true }).fill('۴۲');
    await dialog.getByRole('button', { name: 'ذخیرهٔ اطلاعات', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(family).toContainText('مهمان ویرایش‌شده');
    await expect(family).toContainText('NEON TEST');
    await expect(family).toContainText('پارکینگ رزروشده ۴۲');
    await page.goto(`/invite/${slug}/`);
    const parkingShortcut = page.getByRole('link', { name: 'پارکینگ رزروشدهٔ شما' });
    await parkingShortcut.click();
    await expect(page).toHaveURL(/#reserved-parking$/);
    const reservation = page.locator('#reserved-parking');
    await expect(reservation).toHaveText(/شمارهٔ پارکینگ رزروشده\s*۴۲/);
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(reservation).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
        false,
      );
    }
    await expect(page.locator('#rsvp')).toContainText('مهمان ویرایش‌شده');
    await expect(
      page.getByRole('radio', { name: 'مهمان ویرایش‌شده، می‌آیم', exact: true }),
    ).toBeChecked();
    await expect(page.locator('.winter-gift-card.gift-gift-card.gift-chosen')).toHaveCount(1);
  } finally {
    await pool.query('DELETE FROM party_families WHERE slug=$1', [slug]);
    await pool.end();
  }
});
