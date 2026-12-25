import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// P20-S01 — học bản vẽ với server thật (devserver): nhận 2 bản qua thư, học một bản, bản trùng không học được và không mất.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
const BP = 'bp_species_0029';
type P = { id: string; species_id: string; level: number; retired: boolean };
type C = { id: string; map_id: string; gold: number; inventory: Record<string, number>; blueprints: string[]; pets: P[]; eggs: { pet: P }[]; quests: Record<string, { progress: number }> };
type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);

async function newPlayer(page: Page, prefix = 'bv'): Promise<void> {
  await page.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await page.goto('/');
  const user = `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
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

/** Ra Quảng Trường bằng lối vườn rồi qua trụ đá. */
async function travel(page: Page, to: string): Promise<void> {
  const act = (a: unknown) => page.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await page.getByTestId('garden-leave').click({ timeout: 20_000 });
  await arrive(page, 'city_square');
  await act({ kind: 'pillar' });
  await page.getByTestId(`travel-${to}`).click({ timeout: 30_000 });
  await arrive(page, to);
}
async function arrive(page: Page, map: string): Promise<void> {
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 40_000 }).toBe(map);
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
}
const go = (page: Page, a: unknown) => page.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
async function toHaru(page: Page): Promise<void> {
  await travel(page, 'city_farm');
  await go(page, { kind: 'ground', cell: { x: 33, y: 6 } });
  await arrive(page, 'city_pet_room');
  await go(page, { kind: 'npc', id: 'pet_master' });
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

test('Danh mục công thức: thấy nơi rơi, học thẳng từ danh mục', async ({ page, request }) => {
  test.setTimeout(150_000);
  await newPlayer(page);
  await gift(page, request, { items: { [BP]: 1 } });
  await expect.poll(async () => (await ch(page)).inventory[BP] ?? 0).toBe(1);
  await page.getByTestId('overlay-close').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('root-recipes').click();
  // Có bản vẽ 2★ chờ học nên mở đúng nhóm 2★, loài đó đứng đầu.
  await expect(page.getByTestId('recipe-count')).toHaveText('Đã học 0/30');
  await expect(page.getByTestId('recipe-formula')).toContainText('Hai con 1★, một con tộc Thực vật');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/ct-1.png` });
  await page.getByTestId('recipe-learn').click();
  await expect(page.getByTestId('recipe-count')).toHaveText('Đã học 1/30');
  await expect(page.getByTestId('recipe-species_0029')).toContainText('Đã học');
  await page.getByTestId('recipe-tab-1').click();
  await expect(page.getByTestId('recipe-sources').locator('li')).toHaveCount(35);
  await expect(page.getByTestId('recipe-sources')).toContainText('Bìa Rừng Lục Bảo');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/ct-2.png` });
  await page.getByTestId('recipe-tab-special').click();
  await expect(page.getByTestId('recipe-sources')).toContainText('Chỉ có từ sự kiện');
});

test('Nâng sao ở Lão Sư Haru: Tiên Chưởng + Lam Lang ra Trúc Linh 2★', async ({ page, request }) => {
  test.setTimeout(200_000);
  await newPlayer(page);
  await gift(page, request, { gold: 500, items: { [BP]: 1, bp_species_0022: 1, synthesis_soul_2: 1 }, pets: [{ species_id: 'species_0021', level: 20 }, { species_id: 'species_0074', level: 20 }] });
  await expect.poll(async () => (await ch(page)).pets.length).toBe(3);
  await page.getByTestId('overlay-close').click();
  await page.keyboard.press('i');
  for (const id of [BP, 'bp_species_0022']) {
    await page.getByTestId(`bag-${id}`).click();
    await page.getByTestId(`use-${id}`).click();
    await expect.poll(async () => (await ch(page)).inventory[id] ?? 0).toBe(0);
  }
  await page.keyboard.press('Escape');

  await toHaru(page);
  await page.getByTestId('npc-role-breed').click({ timeout: 30_000 });

  const pets = (await ch(page)).pets;
  const [a, b] = ['species_0021', 'species_0074'].map((s) => pets.find((p) => p.species_id === s && p.level === 20)!);
  await expect(page.getByTestId('breed-target-species_0029')).toContainText('Đủ bố mẹ');
  await expect(page.getByTestId('breed-target-species_0022')).toHaveCount(0); // bản vẽ 1★ thuộc thẻ Cường hoá
  await page.getByTestId('breed-target-species_0029').click();
  await page.getByTestId(`breed-a-${b!.id}`).click();
  await expect(page.getByTestId('breed-go')).toBeDisabled();
  await page.getByTestId(`breed-b-${a!.id}`).click();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/su-1-du.png` });
  await page.getByTestId('breed-go').click();
  await page.getByTestId('breed-ok').click();
  await expect(page.getByTestId('fuse-result')).toContainText('Trứng Trúc Linh +1');
  const c = await ch(page);
  expect(c.eggs.map((g) => g.pet.species_id)).toEqual(['species_0029']);
  expect(c.pets.some((p) => p.id === a!.id || p.id === b!.id)).toBe(false);
  expect(c.blueprints).toContain('species_0029');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/su-2-xong.png` });
  if (process.env.SHOT) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${process.env.SHOT}/su-3-phone.png` });
  }
});

test('Nhiệm vụ Lv20: Aven → Haru tặng bản vẽ theo pet khởi đầu → Rễ và cành ra 2★', async ({ page, request }) => {
  test.setTimeout(300_000);
  await newPlayer(page, 'lv20'); // devserver: cấp 20, đã xong chuỗi tới Quản Sự Tessa
  // HUD ưu tiên chuyện chính làm được ngay ở map này (P17); việc Lv20 vẫn nằm trong sổ.
  await expect(page.getByTestId('starter-rite')).toHaveCount(0, { timeout: 20_000 });
  await page.keyboard.press('KeyJ');
  await expect(page.getByTestId('quest-row-haru_blueprint')).toBeVisible();
  await page.getByTestId('overlay-close').click();
  await expect(page.getByTestId('overlay')).toHaveCount(0);
  await gift(page, request, { pets: [{ species_id: 'species_0109', level: 20 }, { species_id: 'species_0074', level: 20 }] });
  await expect.poll(async () => (await ch(page)).pets.length).toBe(3);
  await page.getByTestId('overlay-close').click();

  await travel(page, 'desert_entrance');
  for (let i = 0; i < 4 && (await ch(page)).map_id !== 'desert_shicheng_ruins'; i++) {
    await go(page, { kind: 'ground', cell: { x: 2, y: 6 } });
    await page.waitForTimeout(6000);
    if (await page.getByTestId('act-flee').count()) await page.getByTestId('act-flee').click().catch(() => undefined);
  }
  await arrive(page, 'desert_shicheng_ruins');
  await go(page, { kind: 'npc', id: 'desert_aven' });
  await page.getByTestId('npc-role-quest').click({ timeout: 40_000 });
  await expect(page.getByTestId('quest-rewards').first()).toContainText('Bản vẽ 2★ theo linh thú khởi đầu');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/q-1-aven.png` });
  await page.getByTestId('quest-accept-haru_blueprint').click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('hud-goal')).toContainText('Haru');

  await toHaru(page);
  await page.getByTestId('npc-role-quest').click({ timeout: 40_000 });
  await page.getByTestId('quest-claim-haru_blueprint').click();
  await expect.poll(async () => (await ch(page)).inventory['bp_species_0117'] ?? 0).toBe(1); // Sa Hạt → Độc Giác Trùng
  await page.getByTestId('quest-accept-next_generation').click();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/q-2-haru.png` });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('i');
  await page.getByTestId('bag-bp_species_0117').click();
  await page.getByTestId('use-bp_species_0117').click();
  await expect.poll(async () => (await ch(page)).blueprints).toEqual(['species_0117']);
  await page.keyboard.press('Escape');

  await go(page, { kind: 'npc', id: 'pet_master' });
  await page.getByTestId('npc-role-breed').click({ timeout: 30_000 });
  const pets = (await ch(page)).pets.filter((p) => p.level === 20);
  await page.getByTestId('breed-target-species_0117').click();
  await page.getByTestId(`breed-a-${pets.find((p) => p.species_id === 'species_0109')!.id}`).click();
  await page.getByTestId(`breed-b-${pets.find((p) => p.species_id === 'species_0074')!.id}`).click();
  await page.getByTestId('breed-go').click();
  await page.getByTestId('breed-ok').click();
  await expect.poll(async () => (await ch(page)).eggs.some((g) => g.pet.species_id === 'species_0117')).toBe(true);
  await page.getByTestId('npc-role-quest').click();
  await page.getByTestId('quest-claim-next_generation').click();
  await expect(page.getByTestId('quest-claim-next_generation')).toHaveCount(0);
  await page.getByTestId('quest-accept-second_generation').click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('hud-goal')).toContainText('Ấp trứng 2★');
  await go(page, { kind: 'npc', id: 'pet_hatch' });
  await page.getByTestId('npc-role-hatch').click({ timeout: 30_000 });
  await page.getByTestId('hatch-go').click();
  await expect(page.getByTestId('hatch-born')).toContainText('đã nở');
  await expect.poll(async () => (await ch(page)).quests['second_generation']?.progress).toBe(1);
});
