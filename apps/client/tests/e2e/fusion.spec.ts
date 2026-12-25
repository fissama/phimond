import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// P16-S03/S04 — bàn dung hợp và ổ ấp trên server thật (devserver): cường hoá, thần thú, tẩy, tách, hoàn noãn.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
type P = { id: string; species_id: string; level: number; plus?: number; grades?: Record<string, string> };
type C = { id: string; map_id: string; gold: number; party: string[]; inventory: Record<string, number>; blueprints: string[]; pets: P[]; eggs: { id: string; pet: P; roll?: { new: Record<string, string>; pending: boolean } | null }[] };
type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const VIEWS = { may: [1280, 720], ngang: [932, 430], doc: [390, 844] } as const;
/** Chụp màn ở máy tính, điện thoại ngang và dọc; đồng thời kiểm nút chính nằm trong khung hình. */
async function shots(page: Page, name: string, primary?: string): Promise<void> {
  for (const [k, [width, height]] of Object.entries(VIEWS)) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    if (primary) {
      const box = await page.getByTestId(primary).boundingBox();
      expect(box!.y + box!.height, `${name} ${k}: nút chính phải nằm trong màn`).toBeLessThanOrEqual(height);
    }
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${name}-${k}.png` });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
}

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
  await page.getByTestId('char-name').fill('Người Ghép');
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

/** Học mọi bản vẽ đang có trong túi. */
async function learn(page: Page, ids: string[]): Promise<void> {
  await page.keyboard.press('i');
  for (const id of ids) {
    await page.getByTestId(`bag-bp_${id}`).click();
    await page.getByTestId(`use-bp_${id}`).click();
    await expect.poll(async () => (await ch(page)).blueprints).toContain(id);
  }
  await page.keyboard.press('Escape');
}

test('Cường hoá rồi tách, tẩy, hoàn noãn', async ({ page, request }) => {
  test.setTimeout(300_000);
  await newPlayer(page, 'ch');
  await gift(page, request, {
    gold: 2000, items: { bp_species_0021: 1, synthesis_soul: 3, blessing_leaf: 1, egg_split: 1, egg_return: 1, grade_reroll: 12, grade_reroll_one: 1 },
    pets: [{ species_id: 'species_0021', level: 60 }, { species_id: 'species_0074', level: 60 }, { species_id: 'species_0074', level: 12 }],
  });
  await expect.poll(async () => (await ch(page)).pets.length).toBe(4);
  await page.getByTestId('overlay-close').click();
  await learn(page, ['species_0021']);
  const pets = (await ch(page)).pets;
  const a = pets.find((p) => p.species_id === 'species_0021')!;
  const [b, low] = [60, 12].map((lv) => pets.find((p) => p.species_id === 'species_0074' && p.level === lv)!);

  await toHaru(page);
  await page.getByTestId('npc-role-breed').click({ timeout: 40_000 });
  // Bấm Esc hai lần liền trong một nhịp: lùi về hội thoại rồi đóng hẳn, không nuốt lần hai.
  await page.evaluate(async () => {
    for (let i = 0; i < 2; i++) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    }
  });
  await expect(page.getByTestId('overlay')).toHaveCount(0);
  await go(page, { kind: 'npc', id: 'pet_master' });
  await page.getByTestId('npc-role-breed').click({ timeout: 40_000 });
  await expect(page.getByTestId('breed-recipes')).toBeVisible(); // chưa có bản vẽ 2★: chỉ đường tới danh mục
  await page.getByTestId('fuse-mode-plus').click();
  await expect(page.getByTestId('fuse-list-a').locator('button')).toHaveCount(1); // chỉ loài đã học bản vẽ
  await page.getByTestId(`breed-a-${a.id}`).click();
  await page.getByTestId(`breed-b-${low!.id}`).click();
  await expect(page.getByTestId('fuse-block')).toContainText('cần Lv 20');
  await expect(page.getByTestId('breed-go')).toBeDisabled();
  await page.getByTestId(`breed-b-${b!.id}`).click();
  await expect(page.getByTestId('fuse-plus')).toHaveText('+0 +0 +17 = +17');
  await expect(page.getByTestId('fuse-cap')).toHaveText('Lv 77');
  await expect(page.getByTestId('fuse-inherit')).toHaveText('Giám định cả hai để xem');
  // Giám định cả hai ngay tại Haru rồi quay lại: thấy trước chỉ số kế thừa.
  await page.getByTestId('npc-role-appraise').click();
  for (const p of [a, b!]) await page.getByTestId(`appraise-${p.id}`).click();
  await expect(page.getByTestId(`appraise-${b!.id}`)).toHaveCount(0);
  await page.getByTestId('fuse-mode-plus').click();
  await page.getByTestId(`breed-a-${a.id}`).click();
  await page.getByTestId(`breed-b-${b!.id}`).click();
  await expect(page.getByTestId('fuse-inherit')).toContainText('HP +');
  await expect(page.getByTestId('fuse-compare')).toContainText('Luyện lại tới Lv 60');
  await page.getByTestId('fuse-leaf').click();
  await shots(page, 'p16-1-cuong-hoa', 'breed-go');
  const gold = (await ch(page)).gold;
  await page.getByTestId('breed-go').click();
  await expect(page.getByTestId('breed-confirm')).toContainText('nở ra Lv 1');
  await expect(page.getByTestId('breed-confirm')).toContainText('đang trong đội');
  await shots(page, 'p16-2-xac-nhan', 'breed-ok');
  await page.getByTestId('breed-ok').click();
  for (const ms of [350, 500, 500]) {
    await page.waitForTimeout(ms);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/p16-anim-ghep-${ms}-${Date.now() % 1e5}.png` });
  }
  await expect(page.getByTestId('fuse-result')).toContainText('Trứng Tiên Chưởng +17');
  await shots(page, 'p16-3-ket-qua', 'fuse-again');
  let c = await ch(page);
  expect([c.gold, c.inventory['synthesis_soul'], c.inventory['blessing_leaf'] ?? 0, c.pets.length]).toEqual([gold - 50, 4, 0, 2]);

  await page.getByTestId('fuse-to-nest').click(); // đóng bảng và tự đi tới Nimu
  await expect(page.getByTestId('egg-list')).toBeVisible({ timeout: 30_000 }); // mở thẳng ổ ấp
  await page.getByTestId('egg-appraise').click();
  await expect(page.getByTestId('egg-grades')).toBeVisible();
  for (const g of Object.values((await ch(page)).eggs[0]!.pet.grades!)) expect(['D', 'C']).not.toContain(g); // có Lá
  await page.getByTestId('egg-tool-one').click();
  await page.getByTestId('egg-stat-atk').click();
  await shots(page, 'p16-4-tay', 'egg-ask-ok');
  const before = (await ch(page)).eggs[0]!.pet.grades!;
  await page.getByTestId('egg-ask-ok').click();
  await expect.poll(async () => (await ch(page)).inventory['grade_reroll_one'] ?? 0).toBe(0);
  const after = (await ch(page)).eggs[0]!.pet.grades!;
  expect({ ...after, atk: '' }).toEqual({ ...before, atk: '' });
  await expect(page.getByTestId('egg-buy')).toBeVisible(); // hết đá: vẫn ở lại để xem kết quả, có đường tới tiệm
  await shots(page, 'p16-4b-sau-tay', 'egg-ask-close');
  await page.getByTestId('egg-ask-close').click();
  await page.getByTestId('egg-tool-all').click();
  // Tẩy tới khi ra bộ có chỗ lên chỗ xuống: phải được chọn, chưa chọn thì chưa mất gì, đóng màn mở lại vẫn chọn được.
  const egg = async () => (await ch(page)).eggs[0]!;
  const waiting = async (left: number) => {
    for (; left > 0; left--) {
      await page.getByTestId('egg-ask-ok').click();
      await expect.poll(async () => (await ch(page)).inventory['grade_reroll'] ?? 0).toBe(left - 1);
      if ((await egg()).roll?.pending) return left - 1;
    }
    throw new Error('không lần nào ra bộ có lên có xuống');
  };
  const old = (await egg()).pet.grades!;
  let left = await waiting(12);
  const had = (await egg()).pet.grades!;
  if (left === 11) expect(had).toEqual(old);
  await expect(page.getByTestId('egg-take-new')).toBeVisible();
  await shots(page, 'p16-4c-chon-bo', 'egg-keep-old');
  await page.setViewportSize({ width: 932, height: 430 });
  await page.waitForTimeout(200);
  const last = (await page.getByTestId('egg-stat-status_resistance').boundingBox())!;
  const pickAt = (await page.getByTestId('egg-ask-why').boundingBox())!;
  expect(last.y + last.height, 'điện thoại ngang phải thấy đủ sáu tư chất khi chọn').toBeLessThanOrEqual(pickAt.y + 1);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('egg-ask')).toHaveCount(0);
  await go(page, { kind: 'npc', id: 'pet_hatch' });
  await page.getByTestId('npc-role-hatch').click({ timeout: 30_000 });
  await page.getByTestId('egg-keep-old').click();
  await expect.poll(async () => (await egg()).roll).toBeNull();
  expect((await egg()).pet.grades).toEqual(had);
  await page.getByTestId('egg-ask-close').count().then((n) => (n ? page.getByTestId('egg-ask-close').click() : undefined));
  await page.getByTestId('egg-tool-all').click();
  left = await waiting(left);
  const fresh = (await egg()).roll!.new;
  await page.getByTestId('egg-take-new').click();
  await expect.poll(async () => (await egg()).pet.grades).toEqual(fresh);
  await page.getByTestId('egg-ask-close').click();

  // Ấp, đưa về trứng, rồi tách: lấy lại đúng hai con đã ghép.
  await page.getByTestId('hatch-go').click();
  await expect(page.getByTestId('hatch-born')).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(220);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/p16-anim-no-${i}.png` });
  }
  await page.getByTestId('hatch-store-born').click(); // cất ngay để ấp tiếp
  await expect.poll(async () => (await ch(page)).party.length).toBe(2);
  await page.getByTestId('nest-mode-return').click();
  await page.getByTestId(`return-${(await ch(page)).pets.find((p) => p.plus === 17)!.id}`).click();
  await shots(page, 'p16-5-hoan-noan', 'return-go');
  await page.getByTestId('return-go').click();
  await page.getByTestId('return-ok').click();
  await expect.poll(async () => (await ch(page)).eggs.length).toBe(1);
  await page.getByTestId('nest-mode-hatch').click();
  await page.getByTestId('egg-tool-split').click();
  await expect(page.getByTestId('egg-ask')).toContainText('Lv 60');
  await shots(page, 'p16-6-tach', 'egg-ask-ok');
  await page.getByTestId('egg-ask-ok').click();
  await expect.poll(async () => (await ch(page)).eggs.length).toBe(0);
  c = await ch(page);
  for (const p of [a, b!]) expect(c.pets.find((x) => x.id === p.id)?.level).toBe(60);
});

test('Ghép thần thú đúng cặp', async ({ page, request }) => {
  test.setTimeout(240_000);
  await newPlayer(page, 'tt');
  await gift(page, request, { gold: 20_000, items: { bp_species_0087: 1, synthesis_soul_myth4: 1, blessing_leaf: 1 }, pets: [{ species_id: 'species_0085', level: 90 }, { species_id: 'species_0123', level: 20 }, { species_id: 'species_0066', level: 40 }] });
  await expect.poll(async () => (await ch(page)).pets.length).toBe(4);
  await page.getByTestId('overlay-close').click();
  await learn(page, ['species_0087']);
  await page.keyboard.press('Escape');
  await page.getByTestId('root-recipes').click();
  await page.getByTestId('recipe-tab-special').click();
  await page.getByTestId('recipe-species_0087').click();
  await expect(page.getByTestId('recipe-species_0087')).toContainText('đủ bố mẹ');
  await expect(page.getByTestId('recipe-formula').locator('.r-pairs span')).toHaveCount(4);
  await shots(page, 'p16-7-cong-thuc');
  await page.getByTestId('overlay-close').click();

  await toHaru(page);
  await page.getByTestId('npc-role-breed').click({ timeout: 40_000 });
  await page.getByTestId('fuse-mode-myth').click();
  await page.getByTestId('breed-target-species_0087').click();
  await expect(page.getByTestId('fuse-list-a').locator('button')).toHaveCount(2); // con thứ ba không thuộc cặp nào
  await page.getByTestId('fuse-list-a').locator('button').first().click();
  await page.getByTestId('fuse-list-b').locator('button').first().click();
  await expect(page.getByTestId('fuse-best')).toContainText('Lv 90');
  await page.getByTestId('fuse-leaf').click(); // chọn Lá mà không có: nói thiếu gì, mua ở đâu, có đường tới tiệm
  await expect(page.getByTestId('fuse-block')).toContainText('Tiệm Tinh Thạch');
  await expect(page.getByTestId('fuse-buy')).toBeVisible();
  await shots(page, 'p16-8b-thieu', 'breed-go');
  await page.getByTestId('fuse-leaf').click();
  await shots(page, 'p16-8-than-thu', 'breed-go');
  await page.getByTestId('breed-go').click();
  await page.getByTestId('breed-ok').click();
  await expect(page.getByTestId('fuse-result')).toContainText('Trứng Bạch Hổ +11');
  expect((await ch(page)).inventory['synthesis_soul_myth4'] ?? 0).toBe(0);
});

test('Kho đầy: nhiều công thức, nhiều trứng, chỉ dùng bàn phím', async ({ page, request }) => {
  test.setTimeout(300_000);
  const sp = (n: number) => `species_${String(n).padStart(4, '0')}`;
  await newPlayer(page, 'day');
  const learnIds = [8, 9, 10, 11, 28, 29, 30, 31, 43, 44, 45, 46, 59, 60, 61, 62, 77, 78, 79, 80, 96, 97].map(sp);
  // Nhiều loại đồ không vừa một túi: chia hai thư.
  await gift(page, request, { gold: 5000, items: Object.fromEntries(learnIds.map((id) => [`bp_${id}`, 1])) });
  await expect.poll(async () => (await ch(page)).inventory[`bp_${learnIds[0]}`] ?? 0).toBe(1);
  await page.getByTestId('overlay-close').click();
  type I = { __phimond: { world: { intent(op: string, d: unknown): Promise<boolean> } } };
  const intent = (op: string, d: unknown) => page.evaluate(([o, x]) => (window as unknown as I).__phimond.world.intent(o as string, x), [op, d] as const);
  for (const id of learnIds) expect(await intent('item.use', { item_id: `bp_${id}` })).toBe(true);
  const roster = [21, 22, 74, 71, 109, 21, 74, 22, 111, 21, 29, 30, 74, 22, 21, 109, 71, 74];
  await gift(page, request, { items: { pet_chest_1: 14, synthesis_soul_2: 5, blessing_leaf_2: 5 }, pets: roster.map((n, i) => ({ species_id: sp(n), level: 1 + ((i * 7) % 60) })) });
  await expect.poll(async () => (await ch(page)).pets.length).toBe(19);
  await page.getByTestId('overlay-close').click();
  for (let i = 0; i < 14; i++) expect(await intent('item.use', { item_id: 'pet_chest_1' })).toBe(true);
  await expect.poll(async () => (await ch(page)).eggs.length).toBe(14);

  await toHaru(page);
  await page.getByTestId('npc-role-breed').click({ timeout: 40_000 });
  await shots(page, 'p16-9-nhieu-cong-thuc');
  // Từ đây chỉ dùng phím: loài đích → hai bố mẹ → Ghép → xác nhận.
  await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 6 && !(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')?.startsWith('breed-target-'))); i++) await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('fuse-list-target')).toBeVisible(); // mũi tên chỉ đưa tới, chưa chọn
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('fuse-list-a').locator('button').first()).toBeFocused();
  await shots(page, 'p16-10-nhieu-bo-me');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('fuse-list-b').locator('button').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('breed-go')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('breed-confirm')).toBeVisible();
  await expect(page.getByTestId('breed-ok')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('fuse-result')).toBeVisible();
  await expect.poll(async () => (await ch(page)).eggs.length).toBe(15);

  await page.getByTestId('fuse-to-nest').click();
  await expect(page.getByTestId('egg-list')).toBeVisible({ timeout: 30_000 }); // mở thẳng ổ ấp
  await expect(page.getByTestId('egg-list').locator('button').first()).toContainText('2★'); // trứng quý đứng đầu
  await page.getByTestId('egg-appraise-all').click();
  await expect(page.getByTestId('egg-appraise-all')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByTestId('egg-tools')).toBeVisible(); // đội đủ 3 vẫn tẩy và tách được
  await shots(page, 'p16-11-nhieu-trung');
});
