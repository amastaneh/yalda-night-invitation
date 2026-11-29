import { test, expect, invitationPath } from './party-fixture';

test('the shuffled playlist plays all five real recordings and respects a deliberate pause', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.999;
  });
  await page.goto(invitationPath);
  const player = page.locator('.party-music');
  const audio = player.locator('audio');
  await expect(player).toBeVisible();
  await expect(audio).toHaveAttribute('src', '/audio/khooneye-ma.mp3');
  const heard = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const source = (await audio.getAttribute('src'))!;
    heard.add(source);
    expect(await audio.evaluate((el: HTMLAudioElement) => el.volume)).toBe(0.2);
    if (await audio.evaluate((el: HTMLAudioElement) => el.paused)) {
      await player.getByRole('button', { name: 'پخش موسیقی', exact: true }).click();
    }
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThan(0);
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration))
      .toBeGreaterThan(30);
    if (i < 4) {
      await audio.evaluate((el: HTMLAudioElement) => {
        el.currentTime = el.duration - 0.2;
      });
      await expect(audio).not.toHaveAttribute('src', source);
    }
  }
  expect(heard).toEqual(
    new Set([
      '/audio/khooneye-ma.mp3',
      '/audio/autumn-slumber.mp3',
      '/audio/babak-afra-yalda.mp3',
      '/audio/ali-molaei-shabe-toolani.mp3',
      '/audio/amir-azimi-faale-khosh.mp3',
    ]),
  );
  const previous = await audio.getAttribute('src');
  await player.getByRole('button', { name: 'تعویض آهنگ' }).click();
  await expect(audio).not.toHaveAttribute('src', previous!);
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(0);
  await player.getByRole('button', { name: 'قطع موسیقی', exact: true }).click();
  await page.getByRole('link', { name: 'برای سفره چی بیاریم؟', exact: true }).click();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
  await player.getByRole('button', { name: 'تعویض آهنگ' }).click();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await player.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
    }),
  ).toBe(true);
});

test('the random seed changes the starting song rather than always choosing the first track', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto(invitationPath);
  const audio = page.locator('.party-music audio');
  await expect(audio).toHaveAttribute('src', /\/audio\/.+\.mp3$/);
  await expect(audio).not.toHaveAttribute('src', '/audio/khooneye-ma.mp3');
});
