import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// P17-S01 — cốt truyện mở đầu và chương 1–2, diễn đủ cảnh (các spec khác bỏ qua cảnh bằng cờ phimond.story).
test.use({ storageState: { cookies: [], origins: [] } });

const GRANT = 'http://127.0.0.1:8096';
type Ch = { id: string; name: string; level: number; gold: number; x: number; y: number; map_id: string; battle?: { id: string; turn: number; story?: string; units: { name: string }[] } | null; quests: Record<string, { progress: number; claimed: boolean }>; pets: { id: string; name: string; level: number }[]; inventory?: Record<string, number> };
type W = { __phimond: { world: { act(a: unknown): void; guideTo(g: unknown): void; intent(op: string, d: unknown): Promise<boolean>; mover: { settled: boolean; paused: boolean } }; session: { character: { value: Ch }; send(op: string, d: unknown): Promise<{ ok: boolean; message?: string }> } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const act = (p: Page, a: unknown) => p.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
const send = (p: Page, op: string, d: unknown) => p.evaluate(([o, x]) => (window as unknown as W).__phimond.session.send(o as string, x), [op, d] as const);
const shot = async (p: Page, name: string) => {
  if (!process.env.SHOT) return;
  for (const [k, width, height] of [['may', 1280, 720], ['ngang', 844, 390], ['doc', 390, 844]] as const) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${process.env.SHOT}/${name}-${k}.png` });
  }
  await p.setViewportSize({ width: 1280, height: 720 });
};
const quest = async (p: Page, id: string) => (await ch(p)).quests[id];

async function login(page: Page, user: string): Promise<void> {
  await page.addInitScript((quality) => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality, fps: 60, dpad: true, hud: 'full', time: 'day' })), process.env.QUALITY ?? 'low');
  await page.goto('/');
  await page.getByTestId('username').fill(user);
  await page.getByTestId('password').fill('matkhau-e2e-12345');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await page.getByTestId('slot-1').click({ timeout: 20_000 });
  await page.getByTestId('gender-male').click({ timeout: 20_000 });
  await page.getByTestId('char-name').fill('An Khê');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(page, { kind: 'pedestal', index: 1 });
  await page.getByTestId('starter-confirm').click({ timeout: 20_000 });
}
/** Đọc tới hết cảnh bằng cách bấm như người chơi; trả các câu đã hiện. */
async function read(page: Page, on: (text: string) => Promise<void> = async () => undefined): Promise<string[]> {
  const seen: string[] = [];
  await expect(page.getByTestId('story-scene')).toBeVisible({ timeout: 40_000 });
  while ((await page.getByTestId('story-scene').count()) > 0) {
    const line = await page.getByTestId('story-line').textContent({ timeout: 1500 }).catch(() => null);
    if (line && line !== seen.at(-1)) {
      seen.push(line);
      await on(line);
    }
    if (await page.getByTestId('story-whistle').count()) await page.getByTestId('story-whistle').click({ timeout: 1000 }).catch(() => undefined);
    else await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
  return seen;
}
/** Đi tới chỗ làm bước hiện tại bằng nút dẫn đường của sổ nhiệm vụ, qua nhiều map nếu cần, tới khi cảnh mở. */
async function goStep(page: Page, id: string, pillar = 'city_farm'): Promise<void> {
  if (process.env.LOG) console.log('tới', id, (await quest(page, id))?.progress, new Date().toISOString());
  for (let i = 0; i < 40 && (await page.getByTestId('story-scene').count()) === 0 && !(await quest(page, id))?.claimed; i++) {
    const c = await ch(page);
    if (process.env.LOG) console.log('  ', c.map_id, c.x, c.y, !!c.battle, await page.getByTestId('overlay').count(), await page.getByTestId('loading').count());
    if (c.battle) {
      await send(page, 'battle.action', { battle_id: c.battle.id, turn: c.battle.turn, choice: 'flee' });
      await page.waitForTimeout(400);
      continue;
    }
    await closeResult(page);
    if ((await page.getByTestId('loading').count()) === 0 && (await page.getByTestId('overlay').count()) === 0) {
      await page.keyboard.press('KeyJ');
      try {
        await page.getByTestId(`quest-row-${id}`).click({ timeout: 8000 });
        await page.getByTestId('quest-goto').click({ timeout: 8000 });
      } catch {
        if (await page.getByTestId('overlay').count()) await page.keyboard.press('Escape'); // máy chậm: thử lại vòng sau
      }
    } else if (await page.getByTestId(`travel-${pillar}`).count()) await page.getByTestId(`travel-${pillar}`).click(); // Phòng thú cưng đi qua Điền Trang
    else if ((await page.getByTestId('loading').count()) === 0) await page.keyboard.press('Escape'); // lỡ bấm thêm một nhịp thì mở lời NPC đứng cạnh
    await page.getByTestId('story-scene').waitFor({ timeout: 6000 }).catch(() => undefined);
  }
}

test('Tài khoản mới: học huýt sáo, tải lại giữa cảnh, bỏ qua được', async ({ page }) => {
  test.setTimeout(180_000);
  await login(page, `md${Date.now().toString(36)}`);
  await expect(page.getByTestId('story-name')).toContainText('Mira', { timeout: 40_000 });
  await shot(page, 'huyt-1');
  // Tải lại giữa cảnh: vào lại đúng cảnh, chưa mất gì.
  await page.reload();
  await expect(page.getByTestId('story-scene')).toBeVisible({ timeout: 40_000 });
  expect((await quest(page, 'p17_0_whistle'))!.claimed).toBe(false);
  const gold = (await ch(page)).gold;
  while ((await page.getByTestId('story-whistle').count()) === 0) await page.keyboard.press('Enter'), await page.waitForTimeout(60);
  await shot(page, 'huyt-2');
  await page.getByTestId('story-whistle').click();
  await page.waitForTimeout(1500);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/huyt-3.png` });
  const seen = await read(page);
  expect(seen.join(' ')).toContain('nhớ mang nó về ăn cơm');
  await expect.poll(async () => (await quest(page, 'p17_0_whistle'))!.claimed).toBe(true);
  expect((await ch(page)).gold).toBe(gold + 10);
  expect((await send(page, 'story.act', { quest_id: 'p17_0_whistle', slot: 0 })).ok).toBe(false);
  expect((await ch(page)).gold).toBe(gold + 10);
  await expect(page.getByTestId('hud-goal')).toBeVisible();
});

test('Tài khoản mới bỏ qua cảnh thì đi được ngay', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page, `bq${Date.now().toString(36)}`);
  await page.getByTestId('story-skip').click({ timeout: 40_000 });
  await expect(page.getByTestId('story-scene')).toHaveCount(0);
  await expect.poll(async () => (await quest(page, 'p17_0_whistle'))?.claimed).toBe(true);
  const x = (await ch(page)).x;
  await act(page, { kind: 'ground', cell: { x: x + 3, y: 7 } });
  await expect.poll(async () => (await ch(page)).x, { timeout: 15_000 }).toBe(x + 3);
});

test('Tài khoản cũ đi liền hai chương', async ({ page, request }) => {
  test.setTimeout(900_000);
  await login(page, `lv30${Date.now().toString(36)}`);
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 30_000 }).toBe('emerald_forest_main_woods');
  await expect(page.getByTestId('starter-rite')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
  expect((await quest(page, 'p17_0_whistle'))!.claimed).toBe(true);
  await expect(page.getByTestId('story-scene')).toHaveCount(0);
  await strong(page, request);

  await goStep(page, 'p17_1_lost_man');
  let shown = false;
  const dune = await read(page, async (l) => {
    if (l.includes('ngược') || shown) return;
    shown = true;
    await shot(page, 'dune');
  });
  expect(dune.join(' ')).toContain('Tôi tên Dune.');
  await expect.poll(async () => (await quest(page, 'p17_1_lost_man'))!.claimed).toBe(true);

  await goStep(page, 'p17_1_pack_circle');
  await read(page);
  for (let i = 0; i < 4; i++) {
    await expect.poll(async () => (await quest(page, 'p17_1_pack_circle'))!.progress).toBe(i + 1);
    await goStep(page, 'p17_1_pack_circle');
    if (i === 0) await shot(page, 'dau-chan');
    await read(page);
  }
  await expect.poll(async () => (await quest(page, 'p17_1_alpha'))?.progress).toBe(0);
  await goStep(page, 'p17_1_alpha');
  await shot(page, 'soi');
  await read(page);
  await expect.poll(async () => (await ch(page)).battle?.story, { timeout: 15_000 }).toBe('p17_1_alpha');
  await page.waitForTimeout(1500);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/tran.png` });
  // Bỏ chạy rồi quay lại: vào trận luôn, không phải nghe lại lời dặn.
  const first = (await ch(page)).battle!;
  await send(page, 'battle.action', { battle_id: first.id, turn: first.turn, choice: 'flee' });
  await expect.poll(async () => (await ch(page)).battle ?? null).toBe(null);
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 20_000 });
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await ch(page)).battle?.story, { timeout: 15_000 }).toBe('p17_1_alpha');
  await expect(page.getByTestId('story-scene')).toHaveCount(0);
  await fight(page);
  expect((await quest(page, 'p17_1_alpha'))!.progress).toBe(1); // thắng xong cảnh quả trứng tự mở
  await expect(page.getByTestId('story-scene')).toBeVisible({ timeout: 40_000 });
  await page.waitForTimeout(1200);
  await shot(page, 'trung');
  await read(page);

  await goStep(page, 'p17_1_listen');
  await read(page);
  await expect(page.getByTestId('btn-select')).toHaveText('Huýt sáo');
  await shot(page, 'nut-huyt-sao');
  await page.keyboard.press('KeyE');
  const listen = await read(page, async (l) => {
    if (l === 'Phải về rồi.') await page.waitForTimeout(850), await shot(page, 'phai-ve-roi');
    if (l.startsWith('Cháu vừa nghe')) await page.keyboard.press('Enter'), await shot(page, 'chon');
  });
  expect(listen).toContain('Phải về rồi.');
  await expect.poll(async () => (await quest(page, 'p17_1_listen'))!.claimed).toBe(true);

  await goStep(page, 'p17_2_ninth_egg');
  await shot(page, 'nimu');
  await read(page);
  await goStep(page, 'p17_2_blank_sign');
  await shot(page, 'haru');
  await read(page);
  await goStep(page, 'p17_2_king_story');
  await read(page);
  await expect.poll(async () => (await quest(page, 'p17_2_king_story'))!.progress).toBe(1);
  await goStep(page, 'p17_2_king_story');
  await shot(page, 'tuong-vua');
  await read(page);
  await goStep(page, 'p17_2_surveyor');
  const names: string[] = [];
  await shot(page, 'ezra');
  names.push(...(await read(page)));
  expect(names.join(' ')).toContain('An Khê');
  for (const id of ['p17_2_ninth_egg', 'p17_2_blank_sign', 'p17_2_king_story', 'p17_2_surveyor']) await expect.poll(async () => (await quest(page, id))!.claimed).toBe(true);
  await page.keyboard.press('KeyJ');
  await page.getByTestId('quest-tab-done').click();
  await page.getByTestId('quest-row-p17_2_surveyor').click();
  await shot(page, 'so-nhiem-vu');
});

/** Tài khoản dev vào thẳng chương `n`, có một linh thú đủ sức. */
async function enterChapter(page: Page, request: APIRequestContext, n: number, level: number): Promise<void> {
  await login(page, `lv30chuong${n}${Date.now().toString(36)}`);
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 30_000 }).toBe('emerald_forest_main_woods');
  await expect(page.getByTestId('starter-rite')).toHaveCount(0, { timeout: 30_000 });
  const me = await ch(page);
  expect((await request.post(`${GRANT}/grant`, { data: { character_id: me.id, items: { potion_mid: 30 }, pets: [{ species_id: 'species_0074', level }] } })).ok()).toBe(true);
  await send(page, 'mail.claim_all', {});
  const wolf = (await ch(page)).pets.find((x) => x.level === level)!;
  expect((await send(page, 'pet.party_set', { pet_ids: [wolf.id] })).ok).toBe(true);
}
/** Làm hết một nhiệm vụ; trả mọi câu đã hiện. */
async function playQuest(page: Page, id: string, pillar: string, on?: (l: string) => Promise<void>): Promise<string> {
  const all: string[] = [];
  await expect.poll(async () => !!(await quest(page, id)), { timeout: 15_000 }).toBe(true);
  for (let i = 0; i < 6 && !(await quest(page, id))!.claimed; i++) {
    const at = (await quest(page, id))!.progress;
    await goStep(page, id, pillar);
    if ((await quest(page, id))!.claimed && (await page.getByTestId('story-scene').count()) === 0) break; // máy chậm: phần thưởng tới muộn một nhịp
    all.push(...(await read(page, on)));
    await expect.poll(async () => (await quest(page, id))!.progress > at || !!(await ch(page)).battle, { timeout: 15_000 }).toBe(true);
    if ((await ch(page)).battle?.story === id) await fight(page);
    // Chỗ kế tiếp có khi ngay bên cạnh (Edda sát bụi hoa đầu): nhịp Enter thừa mở luôn bước sau, vẫn đúng thứ tự.
    expect((await quest(page, id))!.progress).toBeGreaterThan(at);
  }
  expect((await quest(page, id))!.claimed).toBe(true);
  return all.join(' ');
}

test('Chương 3: từ đàn rồng trên cát tới tiếng huýt trong bão', async ({ page, request }) => {
  test.setTimeout(900_000);
  await enterChapter(page, request, 3, 15);
  const SEA = 'treasure_beach_east_beach';
  const play = (id: string, on?: (l: string) => Promise<void>) => playQuest(page, id, SEA, on);
  expect(await play('p17_3_fallen')).toContain('Mười hai con. Hôm qua có bảy.');
  await play('p17_3_lighthouse');

  // Xếp tranh: xếp bừa thì Sen nhắc và cho xếp lại, xếp đúng thì đi tiếp.
  await goStep(page, 'p17_3_paintings', SEA);
  while ((await page.getByTestId('story-order').count()) === 0) await page.keyboard.press('Enter'), await page.waitForTimeout(80);
  await shot(page, 'xep-tranh');
  for (let k = 0; k < 5; k++) await page.getByTestId(`story-order-${k}`).click();
  await expect(page.getByTestId('story-line')).toContainText('Chưa phải', { timeout: 5000 });
  const slot: number[] = [];
  for (let k = 0; k < 5; k++) slot[Number(await page.getByTestId(`story-order-${k}`).getAttribute('data-pic'))] = k;
  for (const k of slot) await page.keyboard.press(`Digit${k + 1}`);
  await expect(page.getByTestId('story-picture')).toBeVisible({ timeout: 5000 });
  await read(page);
  await expect.poll(async () => (await quest(page, 'p17_3_paintings'))!.claimed).toBe(true);

  const bridge = await play('p17_3_bridge', async (l) => {
    if (l.startsWith('Dưới chân Dune')) await page.waitForTimeout(950), await shot(page, 'tranh-dune');
  });
  expect(bridge).toContain('Ở đây chưa bao giờ có cầu.');
  await play('p17_3_seabed');
  await play('p17_3_dream_coin');
  await play('p17_3_storm', async (l) => {
    if (l.startsWith('Cả bến ghì tấm bạt')) await page.waitForTimeout(900), await shot(page, 'trum-bat');
  });
  // Tải lại giữa đêm bão: vẫn đang chờ gọi đàn.
  await page.reload();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 40_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 40_000 });
  expect((await quest(page, 'p17_3_call_down'))!.claimed).toBe(false);
  await goStep(page, 'p17_3_call_down', SEA).catch(() => undefined);
  if ((await page.getByTestId('story-scene').count()) === 0) await page.keyboard.press('KeyE');
  expect((await read(page)).join(' ')).toContain('Cát bay.');
  await expect.poll(async () => (await quest(page, 'p17_3_call_down'))!.claimed).toBe(true);
});

test('Chương 4: gọi cả đàn tới xoay đĩa đá, linh thú gọi tên mình', async ({ page, request }) => {
  test.setTimeout(1_800_000); // bảy nhiệm vụ, chương dài nhất: máy hai nhân đi hết khoảng 15 phút
  await enterChapter(page, request, 4, 22);
  const play = (id: string, on?: (l: string) => Promise<void>) => playQuest(page, id, 'desert_entrance', on);
  for (const id of ['p17_4_dry_basin', 'p17_4_red_flower', 'p17_4_gourds', 'p17_4_compass', 'p17_4_three_flags', 'p17_4_old_tiger']) await play(id);
  const me = await ch(page);
  const said = await play('p17_4_turn_seal', async (l) => {
    if (l === `…${me.name}.`) await page.waitForTimeout(400), await shot(page, 'goi-ten');
  });
  expect(said).toContain(`…${me.name}.`);
  expect(said).toContain('Giếng tràn rồi!');
});

test('Chương 5: rình trộm cừu, gọi đàn khỏi mép vực, thấy đảo lạ', async ({ page, request }) => {
  test.setTimeout(900_000);
  await enterChapter(page, request, 5, 27);
  const play = (id: string, on?: (l: string) => Promise<void>) => playQuest(page, id, 'windrock_mountain_stone_bridge', on);
  expect(await play('p17_5_night_watch')).toContain('sợ cả bướm');
  await play('p17_5_giant_steps');
  await play('p17_5_cliff');
  const said = await play('p17_5_bring_home', async (l) => {
    if (l.startsWith('Hôm qua làm gì')) await page.waitForTimeout(400), await shot(page, 'dao-la');
  });
  expect(said).toContain('Hôm qua làm gì có đảo?');
});

test('Chương 6: xếp sáu bức của Talia, đón thuyền trống, trả sổ cho người soát bến', async ({ page, request }) => {
  test.setTimeout(900_000);
  await enterChapter(page, request, 6, 32);
  const ISLE = 'nightmare_island_east_magic_island';
  const play = (id: string) => playQuest(page, id, ISLE);
  await play('p17_6_camp');
  await goStep(page, 'p17_6_sketches', ISLE);
  while ((await page.getByTestId('story-order').count()) === 0) await page.keyboard.press('Enter'), await page.waitForTimeout(80);
  await shot(page, 'xep-cua-so');
  // Điện thoại nằm ngang: cả hai hàng tranh phải nằm trọn phía trên khung thoại.
  const pc = page.viewportSize()!;
  await page.setViewportSize({ width: 844, height: 390 });
  const box = (await page.locator('.story-box').boundingBox())!;
  for (let k = 0; k < 6; k++) {
    const b = (await page.getByTestId(`story-order-${k}`).boundingBox())!;
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThanOrEqual(box.y + 2);
  }
  await page.setViewportSize(pc);
  const slot: number[] = [];
  for (let k = 0; k < 6; k++) slot[Number(await page.getByTestId(`story-order-${k}`).getAttribute('data-pic'))] = k;
  for (const k of slot) await page.getByTestId(`story-order-${k}`).click();
  await expect(page.getByTestId('story-picture')).toBeVisible({ timeout: 5000 });
  await read(page);
  await expect.poll(async () => (await quest(page, 'p17_6_sketches'))!.claimed).toBe(true);
  for (const id of ['p17_6_tally_gate', 'p17_6_true_name', 'p17_6_empty_boats']) await play(id);
  const said = await play('p17_6_ticket_keeper');
  expect(said).toContain('Đã tiễn hết.');
  expect(said).toContain('Và nó đang lặp lại.');
});

/** Nuôi linh thú tới cấp 7 ở bãi đầu Bìa Rừng (có Song Tinh Đan ×3), như người chơi thật trước khi gặp con đầu đàn. */
async function strong(page: Page, request: APIRequestContext): Promise<void> {
  const c = await ch(page);
  const res = await request.post(`${GRANT}/grant`, { data: { character_id: c.id, items: { exp_boost_x3_60: 1, potion: 30 } } });
  expect(res.ok()).toBe(true);
  await send(page, 'mail.claim_all', {});
  await send(page, 'item.use', { item_id: 'exp_boost_x3_60' });
  for (let i = 0; i < 60 && (await ch(page)).pets[0]!.level < 7; i++) {
    await page.evaluate(() => (window as unknown as W).__phimond.world.guideTo({ map: 'emerald_forest_main_woods', species: '' }));
    await expect.poll(async () => !!(await ch(page)).battle, { timeout: 12_000 }).toBe(true).catch(() => undefined);
    await fight(page);
    if (process.env.LOG) console.log('nuôi', i, (await ch(page)).pets[0]!.level, new Date().toISOString());
    await send(page, 'item.use', { item_id: 'potion', pet_id: c.pets[0]!.id });
  }
  expect((await ch(page)).pets[0]!.level).toBeGreaterThanOrEqual(7);
}
/** Đánh tự động, yếu thì uống thuốc, rồi đóng bảng kết quả. */
async function fight(page: Page): Promise<void> {
  for (let i = 0; i < 60; i++) {
    const b = (await ch(page)).battle as (Ch['battle'] & { units: { hp: number; max_hp: number }[] }) | null | undefined;
    if (!b) break;
    const weak = b.units[0]!.hp * 2 < b.units[0]!.max_hp;
    await send(page, 'battle.action', weak ? { battle_id: b.id, turn: b.turn, choice: 'item', item_id: ((await ch(page)).inventory?.potion_mid ?? 0) > 0 ? 'potion_mid' : 'potion' } : { battle_id: b.id, turn: b.turn, choice: 'auto' });
  }
  await closeResult(page);
}
async function closeResult(page: Page): Promise<void> {
  for (let i = 0; i < 60 && (await page.getByTestId('battle').count()) && !(await page.getByTestId('story-scene').count()); i++) await page.keyboard.press('Enter'), await page.waitForTimeout(250);
}
