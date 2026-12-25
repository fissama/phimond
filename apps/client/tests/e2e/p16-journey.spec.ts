import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// P16 — chơi trọn vòng như người mới trên điện thoại: chỉ chạm, đi theo nút dẫn đường của game, không dùng phím.
// Nhận việc ấp trứng → ấp → theo nút dẫn đường về nộp → nhận bùa → dùng → tẩy (mất mạng giữa lúc chọn) → ghép → ấp con 2★.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
type P = { id: string; species_id: string; level: number; star: number; plus?: number; grades?: Record<string, string> };
type C = { id: string; map_id: string; gold: number; party: string[]; inventory: Record<string, number>; blueprints: string[]; pets: P[]; effects: { kind: string; remaining_ms: number }[]; eggs: { id: string; pet: P; roll?: { old: Record<string, string>; new: Record<string, string>; pending: boolean } | null }[]; quests: Record<string, { progress: number; claimed?: boolean }> };
type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const go = (p: Page, a: unknown) => p.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
const shot = async (p: Page, n: string) => {
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${n}.png` });
};
/** Chạm như ngón tay: nút phải đủ to và nằm trọn trong màn. */
async function tap(page: Page, id: string): Promise<void> {
  const el = page.getByTestId(id).first();
  await el.waitFor({ timeout: 40_000 });
  await el.scrollIntoViewIfNeeded();
  const b = (await el.boundingBox())!;
  const v = page.viewportSize()!;
  expect(Math.min(b.width, b.height), `${id}: vùng chạm quá nhỏ (${Math.round(b.width)}×${Math.round(b.height)})`).toBeGreaterThanOrEqual(36);
  expect(b.x >= -1 && b.y >= -1 && b.x + b.width <= v.width + 1 && b.y + b.height <= v.height + 1, `${id}: tràn khỏi màn`).toBe(true);
  await el.tap({ timeout: 20_000 });
}
async function arrive(page: Page, map: string): Promise<void> {
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 60_000 }).toBe(map);
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
}
async function closeAll(page: Page): Promise<void> {
  for (let i = 0; i < 4 && (await page.getByTestId('overlay').count()); i++) {
    const x = page.getByTestId('overlay-close');
    if (await x.count()) await x.first().tap();
    else await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
}
async function gift(page: Page, request: APIRequestContext, what: object): Promise<void> {
  expect((await request.post(`${GRANT}/grant`, { data: { character_id: (await ch(page)).id, ...what } })).ok()).toBeTruthy();
  await tap(page, 'menu-open');
  await tap(page, 'fan-mail');
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().tap();
}

for (const [name, viewport] of [['ngang', { width: 932, height: 430 }], ['doc', { width: 440, height: 956 }]] as const) {
  test(`Trọn vòng P16 bằng cảm ứng, điện thoại ${name}`, async ({ browser, request }, info) => {
    test.skip(info.project.name !== 'chromium', 'tự dựng khung điện thoại');
    test.setTimeout(420_000);
    const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
    });
    await page.goto('/');
    await page.getByTestId('username').fill(`lv20trung${Date.now().toString(36)}${name}`);
    await page.getByTestId('password').fill('matkhau-e2e-12345');
    await page.getByTestId('register').tap();
    await page.getByTestId('terms').check();
    await page.getByTestId('register-submit').tap();
    await page.getByTestId('slot-1').tap({ timeout: 20_000 });
    await page.getByTestId('gender-male').tap({ timeout: 20_000 });
    await page.getByTestId('char-name').fill('Ngón Tay');
    await page.getByTestId('char-create').tap();
    await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
    await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
    await go(page, { kind: 'pedestal', index: 1 });
    await tap(page, 'starter-confirm');
    await arrive(page, 'emerald_forest_main_woods');

    await gift(page, request, { items: { pet_chest_1: 1 } });
    await expect.poll(async () => (await ch(page)).inventory['pet_chest_1'] ?? 0).toBe(1);
    await closeAll(page);
    await tap(page, 'menu-open');
    await tap(page, 'menu-bag');
    await tap(page, 'bag-pet_chest_1');
    await tap(page, 'use-pet_chest_1');
    await expect.poll(async () => (await ch(page)).eggs.length).toBe(1);
    await closeAll(page);

    // Nhận việc ở Quản Sự Nhiệm Vụ.
    await tap(page, 'menu-open');
    await tap(page, 'menu-garden');
    await tap(page, 'garden-leave');
    await arrive(page, 'city_square');
    await go(page, { kind: 'npc', id: 'sq_board' });
    await tap(page, 'npc-role-quest');
    await expect(page.getByTestId('overlay')).toContainText('Bùa Đồng Tâm');
    await tap(page, 'quest-accept-first_hatch');
    await expect.poll(async () => (await ch(page)).quests['first_hatch']?.progress).toBe(0);
    await closeAll(page);
    await shot(page, `j-${name}-1-muc-tieu`);

    // Theo nút dẫn đường của game tới chỗ ấp.
    const follow = async (until: () => Promise<boolean>) => {
      for (let i = 0; i < 8; i++) {
        if (await until()) return;
        const map = (await ch(page)).map_id;
        await tap(page, 'menu-open');
        await tap(page, 'menu-quests');
        const q = page.getByTestId('quest-row-first_hatch');
        if (await q.count()) await q.tap();
        await shot(page, `j-${name}-dan-${i}-${map}`);
        await tap(page, 'quest-goto');
        await expect
          .poll(async () => (await ch(page)).map_id !== map || (await page.getByTestId('overlay').count()) > 0 || (await until()), { timeout: 60_000 })
          .toBe(true);
        await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
        const pillar = page.locator('[data-testid^="travel-"]');
        if (await page.getByTestId('travel-city_farm').count()) await page.getByTestId('travel-city_farm').tap();
        else if (await pillar.count()) throw new Error(`bảng trụ đá không có Điền Trang: ${await pillar.allTextContents()}`);
        await page.waitForTimeout(600);
      }
      throw new Error('đi theo nút dẫn đường 8 lần mà chưa tới');
    };
    await follow(async () => (await page.getByTestId('npc-role-hatch').count()) > 0);
    await tap(page, 'npc-role-hatch');
    await tap(page, 'hatch-go');
    await expect(page.getByTestId('hatch-born')).toBeVisible();
    await expect.poll(async () => (await ch(page)).party.length).toBe(2);
    await page.waitForTimeout(1800);
    await shot(page, `j-${name}-2-no`);
    await tap(page, 'hatch-more');
    await closeAll(page);

    // Theo nút dẫn đường về nộp, nhận quà.
    await follow(async () => (await page.getByTestId('npc-role-quest').count()) > 0);
    await tap(page, 'npc-role-quest');
    await tap(page, 'quest-claim-first_hatch');
    await expect.poll(async () => (await ch(page)).inventory['exp_share_120'] ?? 0).toBe(2);
    await page.waitForTimeout(300);
    await shot(page, `j-${name}-3-nhan-qua`);
    await closeAll(page);
    await tap(page, 'menu-open');
    await tap(page, 'menu-bag');
    for (const id of ['exp_share_120', 'exp_boost_x2_60']) {
      await tap(page, `bag-${id}`);
      await tap(page, `use-${id}`);
      await page.waitForTimeout(300);
    }
    await expect.poll(async () => (await ch(page)).effects.length).toBe(2);
    await expect(page.getByTestId('effects')).toContainText('Chia EXP');
    await expect(page.getByTestId('effects')).toContainText('Nhân 2 EXP');
    await shot(page, `j-${name}-4-dung-bua`);
    await closeAll(page);

    // Tẩy cả sáu tới khi phải chọn, rồi tải lại trang giữa chừng: lựa chọn còn nguyên.
    await gift(page, request, { gold: 5000, items: { pet_chest_1: 1, grade_reroll: 15, grade_reroll_one: 3, synthesis_soul_2: 1, bp_species_0029: 1 }, pets: [{ species_id: 'species_0021', level: 30 }, { species_id: 'species_0022', level: 30 }] });
    await expect.poll(async () => (await ch(page)).inventory['grade_reroll'] ?? 0).toBe(15);
    await closeAll(page);
    await tap(page, 'menu-open');
    await tap(page, 'menu-bag');
    for (const id of ['pet_chest_1', 'bp_species_0029']) {
      await tap(page, `bag-${id}`);
      await tap(page, `use-${id}`);
      await page.waitForTimeout(300);
    }
    await expect.poll(async () => (await ch(page)).eggs.length).toBe(1);
    await closeAll(page);
    const toRoom = async () => {
      if ((await ch(page)).map_id !== 'city_pet_room') {
        if ((await ch(page)).map_id !== 'city_farm') {
          await go(page, { kind: 'pillar' });
          await tap(page, 'travel-city_farm');
          await arrive(page, 'city_farm');
        }
        await go(page, { kind: 'ground', cell: { x: 33, y: 6 } });
        await arrive(page, 'city_pet_room');
      }
    };
    await toRoom();
    await go(page, { kind: 'npc', id: 'pet_hatch' });
    await tap(page, 'npc-role-hatch');
    await tap(page, 'egg-appraise');
    await expect(page.getByTestId('egg-grades')).toBeVisible();
    await tap(page, 'egg-tool-all');
    for (let i = 0; i < 15 && !(await ch(page)).eggs[0]!.roll?.pending; i++) {
      const left = (await ch(page)).inventory['grade_reroll']!;
      await tap(page, 'egg-ask-ok');
      await expect.poll(async () => (await ch(page)).inventory['grade_reroll'] ?? 0).toBe(left - 1);
    }
    const roll = (await ch(page)).eggs[0]!.roll!;
    expect(roll.pending).toBe(true);
    await shot(page, `j-${name}-5-chon-bo`);
    const [k, n] = [(await page.getByTestId('egg-keep-old').boundingBox())!, (await page.getByTestId('egg-take-new').boundingBox())!];
    expect(Math.abs(k.y - n.y) < 2 && Math.abs(k.width - n.width) < 2, 'hai nút chọn bộ phải ngang hàng, bằng nhau').toBe(true);
    await page.reload();
    const slot = page.getByTestId('slot-1');
    const online = page.getByTestId('hud-status');
    await expect(slot.or(online).first()).toBeVisible({ timeout: 30_000 });
    if (await slot.count()) await slot.tap();
    await expect(online).toHaveText('Trực tuyến', { timeout: 30_000 });
    await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
    await toRoom();
    await go(page, { kind: 'npc', id: 'pet_hatch' });
    await tap(page, 'npc-role-hatch');
    await tap(page, 'egg-take-new');
    await expect.poll(async () => (await ch(page)).eggs[0]!.pet.grades).toEqual(roll.new);
    await closeAll(page);

    // Ghép hai con 1★ ra trứng 2★, rồi ấp.
    await go(page, { kind: 'npc', id: 'pet_master' });
    await tap(page, 'npc-role-breed');
    await tap(page, 'breed-target-species_0029');
    await page.getByTestId('fuse-list-a').locator('button').first().tap();
    await page.getByTestId('fuse-list-b').locator('button').first().tap();
    await shot(page, `j-${name}-6-ghep`);
    await tap(page, 'breed-go');
    await tap(page, 'breed-ok');
    await expect(page.getByTestId('fuse-result')).toBeVisible();
    await page.waitForTimeout(1600);
    await shot(page, `j-${name}-7-ket-qua`);
    await tap(page, 'fuse-to-nest');
    await expect.poll(async () => (await ch(page)).eggs.some((g) => g.pet.star === 2)).toBe(true);
    await shot(page, `j-${name}-8-ve-o`);
    await tap(page, 'hatch-go');
    await expect(page.getByTestId('hatch-born')).toBeVisible();
    await expect.poll(async () => (await ch(page)).pets.some((p) => p.star === 2 && p.level === 1)).toBe(true);
    await page.waitForTimeout(1800);
    await shot(page, `j-${name}-9-no-2sao`);
    const cut = await page.getByTestId('hatch-born').evaluate((e) => e.scrollHeight - e.clientHeight);
    expect(cut, 'màn nở trứng bị cắt chữ').toBeLessThanOrEqual(2);
    expect(errors, 'lỗi JavaScript trong lúc chơi').toEqual([]);
    await ctx.close();
  });
}
