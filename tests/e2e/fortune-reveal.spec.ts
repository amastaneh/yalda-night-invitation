import { test, expect, invitationPath } from './party-fixture';

test.use({ reducedMotion: 'no-preference' });

test('reduced-motion visitors receive the poem without the animated wait', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(invitationPath);
  await page.getByRole('button', { name: 'نیت کردم', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.fortune-poem')).toBeVisible({ timeout: 2000 });
  await expect(dialog.locator('.fortune-book-frame')).toHaveCSS('animation-name', 'none');
  await dialog.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(page.getByRole('button', { name: 'دیدن فال امروز', exact: true })).toBeEnabled();
});

test('Hafez has a comfortable layout and the book can be browsed without drawing a fortune', async ({
  page,
}) => {
  const draws: string[] = [];
  page.on('request', (request) => {
    if (request.postData()?.includes('/guest/fortune')) draws.push(request.postData()!);
  });
  await page.goto(`${invitationPath}#hafez`);
  const lounge = page.locator('#hafez');
  const book = lounge.getByRole('button', { name: 'ورق زدن دیوان حافظ', exact: true });
  const originalFrame = await book.locator('.fortune-book-frame').elementHandle();
  for (let i = 0; i < 2; i++) {
    await book.click();
    await expect(book).toHaveClass(/book-peeking/);
    expect(await originalFrame!.evaluate((node) => node.isConnected)).toBe(true);
  }
  await expect(book.locator('.fortune-cover-face')).toHaveCount(2);
  const spacing = await lounge.evaluate((panel) => {
    const frame = panel.getBoundingClientRect();
    const cta = panel.querySelector('.fortune-intention-button')!.getBoundingClientRect();
    const book = panel.querySelector('.fortune-book-frame')!.getBoundingClientRect();
    return {
      bottom: frame.bottom - cta.bottom,
      height: frame.height,
      bookWidth: book.width,
      stacked: getComputedStyle(panel.parentElement!).gridTemplateColumns.split(' ').length === 1,
    };
  });
  expect(spacing.bottom).toBeGreaterThan(24);
  if (spacing.stacked) expect(spacing.height).toBeLessThan(680);
  expect(spacing.bookWidth).toBeGreaterThan(100);
  const desktopHeights = await lounge.evaluate((panel) => {
    const grid = panel.closest('.winter-bottom')!;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    return columns > 1
      ? Math.abs(
          panel.getBoundingClientRect().height -
            grid.querySelector('#rsvp')!.getBoundingClientRect().height,
        )
      : 0;
  });
  expect(desktopHeights).toBeLessThan(1);
  const intention = lounge.getByRole('button', { name: 'نیت کردم', exact: true });
  await intention.hover();
  await expect(intention).not.toHaveCSS('background-image', 'none');
  await expect(intention).toHaveCSS('color', 'rgb(32, 61, 44)');
  expect(draws).toEqual([]);
});

test('daily fortune has a reveal ceremony on first draw and repeat views, preserving the same poem', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const trackedWindow = window as unknown as { fortuneAudioStarts: string[] };
    trackedWindow.fortuneAudioStarts = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const source = this.src;
      const result = play.call(this);
      void result
        .then(() => {
          if (source.includes('/audio/fortune-')) trackedWindow.fortuneAudioStarts.push(source);
        })
        .catch(() => {});
      return result;
    };
  });
  await page.goto(`${invitationPath}#hafez`);
  const draws: string[] = [];
  page.on('request', (request) => {
    if (request.postData()?.includes('/guest/fortune')) draws.push(request.postData()!);
  });
  await page.getByRole('button', { name: 'نیت کردم', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('status')).toContainText('در حال گشودن دیوان');
  await expect(dialog.locator('.fortune-poem')).toHaveCount(0);
  await expect(dialog).toContainText('این فال امروز شماست');
  const poem = await dialog.locator('.fortune-poem').innerText();
  const typography = await dialog.evaluate((element) => {
    const title = element.querySelector('h2')!;
    const verse = element.querySelector('.fortune-poem')!;
    return {
      title: parseFloat(getComputedStyle(title).fontSize),
      verse: parseFloat(getComputedStyle(verse).fontSize),
    };
  });
  expect(typography.title).toBeLessThan(typography.verse);
  if (page.viewportSize()!.width <= 440) {
    expect(typography.title).toBeLessThanOrEqual(20);
    expect(typography.verse).toBeLessThanOrEqual(30);
    expect(
      await dialog.locator('.fortune-ink-line').evaluateAll((lines) =>
        lines.every((line) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          return range.getClientRects().length === 1;
        }),
      ),
    ).toBe(true);
  }
  await expect(dialog.locator('.fortune-poem')).toHaveCSS('border-top-width', '0px');
  await expect(dialog.locator('.fortune-poem')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(dialog.locator('.fortune-book-frame')).toHaveCSS(
    'animation-name',
    'hafez-result-float',
  );
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { fortuneAudioStarts: string[] }).fortuneAudioStarts.length,
      ),
    )
    .toBeGreaterThanOrEqual(2);
  const returnButton = dialog.getByRole('button', { name: 'برگشت به دورهمی', exact: true });
  await returnButton.hover();
  await expect(returnButton).toHaveCSS('background-color', 'rgb(40, 75, 54)');
  await expect(returnButton).toHaveCSS('color', 'rgb(255, 245, 223)');
  await dialog.getByRole('button', { name: 'بستن', exact: true }).click();
  await page.getByRole('button', { name: 'دیدن فال امروز', exact: true }).click();
  await expect(dialog.getByRole('status')).toBeVisible();
  await expect(dialog.locator('.fortune-poem')).toHaveText(poem, { useInnerText: true });
  await expect(dialog).toContainText('برای فال بعدی، فردا سر بزنید.');
  expect(draws).toHaveLength(1);
  const fits = await dialog.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
  });
  expect(fits).toBe(true);
  await dialog.getByRole('button', { name: 'بستن', exact: true }).click();
  await page.getByRole('button', { name: 'دیدن فال امروز', exact: true }).click();
  await dialog.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(page.getByRole('button', { name: 'دیدن فال امروز', exact: true })).toBeEnabled();
  await expect(dialog).toHaveCount(0);
});
