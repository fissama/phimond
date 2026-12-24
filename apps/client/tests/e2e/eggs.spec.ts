import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// P16-S01 — trứng trên server thật (devserver): bắt ra trứng, ấp ở Ấp Sư Nimu, đội đủ 3 thì cất bớt tại chỗ.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
type P = { id: string; species_id: string; level: number; retired: boolean };
type C = { id: string; map_id: string; gold: number; party: string[]; inventory: Record<string, number>; bag: { used: number }; eggs: { id: string; pet: P }[]; pets: P[]; quests: Record<string, { progress: number }>; battle: { id: string; turn: number } | null };
type W = { __phimond: { world: { act(a: unknown): void; content: { map(id: string): { wild_spawns: { id: string }[] } } }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const go = (p: Page, a: unknown) => p.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
const shot = async (p: Page, name: string) => {
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${name}.png` });
};

async function newPlayer(page: Page, prefix: string): Promise<void> {
  await page.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await page.goto('/');
  await page.getByTestId('username').fill(`${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await page.getByTestId('password').fill('matkhau-e2e-12345');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await page.getByTestId('slot-1').click({ timeout: 20_000 });
  await page.getByTestId('gender-male').click({ timeout: 20_000 });
  await page.getByTestId('char-name').fill('Người Ấp');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await go(page, { kind: 'pedestal', index: 1 });
  await page.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await arrive(page, 'emerald_forest_main_woods');
}
async function arrive(page: Page, map: string): Promise<void> {
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 40_000 }).toBe(map);
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
}
async function gift(page: Page, request: APIRequestContext, what: object): Promise<void> {
  const res = await request.post(`${GRANT}/grant`, { data: { character_id: (await ch(page)).id, ...what } });
  expect(res.ok()).toBeTruthy();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('fan-mail').click();
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().click();
}

test('Bắt thú hoang: nhận trứng trong túi, đội không đổi', async ({ page, request }) => {
  test.setTimeout(240_000);
  await newPlayer(page, 'bt');
  await gift(page, request, { items: { seal_one_star: 40 } });
  await expect.poll(async () => (await ch(page)).inventory['seal_one_star'] ?? 0).toBe(40);
  await page.getByTestId('overlay-close').click();
  const pets = (await ch(page)).pets.length;
  const spawns = await page.evaluate(() => (window as unknown as W).__phimond.world.content.map('emerald_forest_main_woods').wild_spawns.map((s) => s.id));
  for (let i = 0; i < 12 && (await ch(page)).eggs.length === 0; i++) {
    if (!(await ch(page)).battle) {
      await go(page, { kind: 'spawn', id: spawns[i % spawns.length] });
      await page.getByTestId('battle').waitFor({ timeout: 20_000 }).catch(() => undefined);
      continue;
    }
    if (!(await page.getByTestId('act-capture').isEnabled().catch(() => false))) {
      await page.waitForTimeout(1000);
      continue;
    }
    await page.getByTestId('act-capture').click();
    await page.getByTestId('seal-seal_one_star').click({ timeout: 5000 });
    await page.getByTestId('foe-target').first().click({ timeout: 5000 }); // ném phù luôn qua bước chọn mục tiêu (hiện tỉ lệ)
    await page.waitForTimeout(3500);
  }
  const c = await ch(page);
  expect(c.eggs.length).toBe(1);
  expect(c.eggs[0]!.pet.level).toBe(1);
  expect(c.pets.length).toBe(pets);
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
  await page.keyboard.press('i');
  await page.getByTestId('bag-tab-egg').click();
  await expect(page.getByTestId('bag-detail')).toContainText('Chưa giám định');
  await shot(page, 'egg-1-tui');
});

test('Ấp Sư Nimu: nhiệm vụ dẫn tới, giám định, ấp, đội đủ 3 thì cất bớt', async ({ page, request }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 932, height: 430 });
  await newPlayer(page, 'lv20trung'); // devserver: đã xong chuỗi tới Quản Sự Tessa, chưa ấp trứng
  await gift(page, request, { gold: 100, items: { pet_chest_1: 2, pet_chest_2: 1 } });
  await expect.poll(async () => (await ch(page)).inventory['pet_chest_1'] ?? 0).toBe(2);
  await page.getByTestId('overlay-close').click();
  const used = (await ch(page)).bag.used;
  await page.keyboard.press('i');
  for (const [i, id] of ['pet_chest_1', 'pet_chest_1', 'pet_chest_2'].entries()) {
    await page.getByTestId(`bag-${id}`).click();
    await page.getByTestId(`use-${id}`).click();
    await expect.poll(async () => (await ch(page)).eggs.length).toBe(i + 1);
  }
  // Hai loại rương trả 2 ô, ba trứng lấy 3 ô.
  expect((await ch(page)).bag.used).toBe(used + 1);
  await page.getByTestId('bag-tab-egg').click();
  await shot(page, 'egg-2-tui-ngang');
  await page.keyboard.press('Escape');

  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await page.getByTestId('garden-leave').click({ timeout: 20_000 });
  await arrive(page, 'city_square');
  await go(page, { kind: 'npc', id: 'sq_board' });
  await page.getByTestId('npc-role-quest').click({ timeout: 40_000 });
  await page.getByTestId('quest-accept-first_hatch').click();
  await expect.poll(async () => (await ch(page)).quests['first_hatch']?.progress).toBe(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('hud-goal')).toContainText('Ấp Sư Nimu');
  await go(page, { kind: 'pillar' });
  await page.getByTestId('travel-city_farm').click({ timeout: 30_000 });
  await arrive(page, 'city_farm');
  await go(page, { kind: 'ground', cell: { x: 33, y: 6 } });
  await arrive(page, 'city_pet_room');
  await page.waitForTimeout(800);
  await shot(page, 'egg-3-phong');
  await go(page, { kind: 'npc', id: 'pet_hatch' });
  await page.getByTestId('npc-role-hatch').click({ timeout: 30_000 });
  const goldBefore = (await ch(page)).gold;

  await page.getByTestId('egg-appraise-all').click();
  await expect.poll(async () => (await ch(page)).gold).toBe(goldBefore - 15);
  await expect(page.getByTestId('egg-grades')).toBeVisible();
  await shot(page, 'egg-4-soi');
  for (let team = 2; team <= 3; team++) {
    await page.getByTestId('hatch-go').click();
    await expect(page.getByTestId('hatch-born')).toBeVisible();
    await expect.poll(async () => (await ch(page)).party.length).toBe(team);
    if (team === 2) await page.waitForTimeout(700);
    if (team === 2) await shot(page, 'egg-5-no');
    await page.getByTestId('hatch-more').click();
  }
  expect((await ch(page)).quests['first_hatch']!.progress).toBe(1);
  await expect(page.getByTestId('hatch-go')).toBeDisabled();
  await expect(page.getByTestId('hatch-store')).toBeVisible();
  await shot(page, 'egg-6-doi-du');
  const [lead, second, third] = (await ch(page)).party;
  // Cả hai dòng Cất phải bấm được, không bị nút Ấp che (điện thoại ngang).
  await page.getByTestId(`hatch-store-${third}`).click({ trial: true });
  const rows = await page.getByTestId('hatch-store').boundingBox();
  const btn = await page.getByTestId('hatch-go').boundingBox();
  expect(rows!.y + rows!.height).toBeLessThanOrEqual(btn!.y + 2);
  await page.getByTestId(`hatch-store-${second}`).click();
  await expect.poll(async () => (await ch(page)).party).toEqual([lead, third]);
  await page.getByTestId('hatch-go').click();
  await expect.poll(async () => (await ch(page)).eggs.length).toBe(0);
  const c = await ch(page);
  expect(c.party.length).toBe(3);
  expect(c.pets.filter((p) => !p.retired).length).toBe(4);
  await page.getByTestId('hatch-more').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await shot(page, 'egg-7-het-doc');
});
