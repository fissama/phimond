import { expect, test, type Page } from '@playwright/test';

// P20-S01 — học bản vẽ với server thật (devserver): nhận 2 bản qua thư, học một bản, bản trùng không học được và không mất.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
const BP = 'bp_species_0029';
type C = { id: string; map_id: string; inventory: Record<string, number>; blueprints: string[] };
type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);

test('Học bản vẽ từ túi: mất một bản, bản trùng giữ nguyên', async ({ page, request }) => {
  test.setTimeout(150_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await page.goto('/');
  const user = `bv${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
  await page.getByTestId('username').fill(user);
  await page.getByTestId('password').fill('matkhau-e2e-12345');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await page.getByTestId('slot-1').click({ timeout: 20_000 });
  await page.getByTestId('gender-male').click({ timeout: 20_000 });
  await page.getByTestId('char-name').fill('Thợ Săn');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await page.evaluate(() => (window as unknown as W).__phimond.world.act({ kind: 'pedestal', index: 1 }));
  await page.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 15_000 }).toBe('emerald_forest_main_woods');
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });

  const res = await request.post(`${GRANT}/grant`, { data: { character_id: (await ch(page)).id, items: { [BP]: 2 } } });
  expect(res.ok()).toBeTruthy();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('fan-mail').click();
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().click();
  await expect.poll(async () => (await ch(page)).inventory[BP] ?? 0).toBe(2);
  await page.getByTestId('overlay-close').click();

  await page.keyboard.press('i');
  await page.getByTestId(`bag-${BP}`).click();
  await expect(page.getByTestId(`use-${BP}`)).toHaveText('Học');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/bp-1-hoc.png` });
  await page.getByTestId(`use-${BP}`).click();
  await expect.poll(async () => (await ch(page)).blueprints).toEqual(['species_0029']);
  expect((await ch(page)).inventory[BP]).toBe(1);
  await expect(page.getByText('Đã học công thức Trúc Linh').last()).toBeVisible();
  await expect(page.getByTestId(`use-${BP}`)).toBeDisabled();
  await expect(page.getByTestId('use-why')).toHaveText('Bạn đã biết công thức này.');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/bp-2-da-biet.png` });
});
