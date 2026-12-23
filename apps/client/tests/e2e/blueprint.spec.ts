import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// P20-S01 — học bản vẽ với server thật (devserver): nhận 2 bản qua thư, học một bản, bản trùng không học được và không mất.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
const BP = 'bp_species_0029';
type P = { id: string; species_id: string; level: number; retired: boolean };
type C = { id: string; map_id: string; gold: number; inventory: Record<string, number>; blueprints: string[]; pets: P[] };
type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);

async function newPlayer(page: Page): Promise<void> {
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
}

/** Gửi thư quà (cổng dev) rồi nhận như người chơi. */
async function gift(page: Page, request: APIRequestContext, what: object): Promise<void> {
  const res = await request.post(`${GRANT}/grant`, { data: { character_id: (await ch(page)).id, ...what } });
  expect(res.ok()).toBeTruthy();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('fan-mail').click();
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().click();
}

test('Học bản vẽ từ túi: mất một bản, bản trùng giữ nguyên', async ({ page, request }) => {
  test.setTimeout(150_000);
  await newPlayer(page);
  await gift(page, request, { items: { [BP]: 2 } });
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

test('Nâng sao ở Lão Sư Haru: Tiên Chưởng + Lam Lang ra Trúc Linh 2★', async ({ page, request }) => {
  test.setTimeout(200_000);
  await newPlayer(page);
  await gift(page, request, { gold: 500, items: { [BP]: 1, bp_species_0022: 1, synthesis_soul: 1 }, pets: [{ species_id: 'species_0021', level: 20 }, { species_id: 'species_0074', level: 20 }] });
  await expect.poll(async () => (await ch(page)).pets.length).toBe(3);
  await page.getByTestId('overlay-close').click();
  await page.keyboard.press('i');
  for (const id of [BP, 'bp_species_0022']) {
    await page.getByTestId(`bag-${id}`).click();
    await page.getByTestId(`use-${id}`).click();
    await expect.poll(async () => (await ch(page)).inventory[id] ?? 0).toBe(0);
  }
  await page.keyboard.press('Escape');

  // Ra Quảng Trường bằng lối vườn, qua trụ tới Điền Trang rồi vào Phòng thú cưng.
  const act = (a: unknown) => page.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
  const at = (m: string) => expect.poll(async () => (await ch(page)).map_id, { timeout: 30_000 }).toBe(m);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await page.getByTestId('garden-leave').click({ timeout: 20_000 });
  await at('city_square');
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act({ kind: 'pillar' });
  await page.getByTestId('travel-city_farm').click({ timeout: 30_000 });
  await at('city_farm');
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act({ kind: 'ground', cell: { x: 33, y: 6 } });
  await at('city_pet_room');
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act({ kind: 'npc', id: 'pet_master' });
  await page.getByTestId('npc-role-breed').click({ timeout: 30_000 });

  const pets = (await ch(page)).pets;
  const [a, b] = ['species_0021', 'species_0074'].map((s) => pets.find((p) => p.species_id === s && p.level === 20)!);
  await expect(page.getByTestId('breed-recipe-star:species_0029')).toHaveCount(0); // một công thức thì không cần hàng chọn
  await expect(page.getByTestId('breed-later')).toBeVisible(); // bản vẽ 1★ đã học: chờ bản sau
  await page.getByTestId(`breed-a-${b!.id}`).click();
  await expect(page.getByTestId('breed-go')).toBeDisabled();
  await page.getByTestId(`breed-b-${a!.id}`).click();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/su-1-du.png` });
  await page.getByTestId('breed-go').click();
  await page.getByTestId('breed-ok').click();
  await expect.poll(async () => (await ch(page)).pets.filter((p) => !p.retired && p.species_id === 'species_0029').length).toBe(1);
  const c = await ch(page);
  expect(c.pets.filter((p) => p.retired).map((p) => p.id).sort()).toEqual([a!.id, b!.id].sort());
  expect(c.blueprints).toContain('species_0029');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/su-2-xong.png` });
  if (process.env.SHOT) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${process.env.SHOT}/su-3-phone.png` });
  }
});
