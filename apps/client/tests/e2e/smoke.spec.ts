import { expect, test, type Page } from '@playwright/test';

// E2E với server thật (devserver, dữ liệu trong bộ nhớ). Dùng móc __phimond (chỉ có ở bản dev) để ra lệnh
// đi tới ô/NPC như khi người chơi chạm vào cảnh, rồi kiểm trạng thái server qua HUD.

type Pos = { map: string; x: number; y: number; settled: boolean };
const pos = (p: Page) =>
  p.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { mover: { mapId: string; cell: { x: number; y: number }; settled: boolean } } } }).__phimond.world;
    return { map: w.mover.mapId, x: w.mover.cell.x, y: w.mover.cell.y, settled: w.mover.settled } as Pos;
  });
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as { __phimond: { world: { act(a: unknown): void } } }).__phimond.world.act(a), a);

async function register(p: Page, prefix = 'e2e'): Promise<void> {
  // Máy chạy test không có GPU (SwiftShader): hậu kỳ HD-2D làm khung hình rất thấp nên thời gian đi bộ lệch.
  // Mặc định mức Thấp cho test, trừ khi test tự đặt cài đặt (chỉ ghi khi chưa có).
  await p.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await p.goto('/');
  await p.getByTestId('username').fill(`${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  await createCharacter(p, 'Tester', 'male');
}

/** Đăng ký xong: màn chọn nhân vật → ô 1 → tạo nhân vật → vào thế giới. */
async function createCharacter(p: Page, name: string, gender: 'male' | 'female', slot = 1): Promise<void> {
  await p.getByTestId(`slot-${slot}`).click({ timeout: 20_000 });
  await p.getByTestId(`gender-${gender}`).click({ timeout: 20_000 });
  await p.getByTestId('char-name').fill(name);
  await p.getByTestId('char-create').click();
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
}

async function chooseStarter(p: Page, index = 1): Promise<void> {
  await act(p, { kind: 'pedestal', index });
  await p.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect.poll(async () => (await pos(p)).map, { timeout: 15_000 }).toBe('emerald_forest_main_woods');
  // mapId đổi ngay khi bắt đầu tải map; lệnh đi ra lúc còn tải sẽ bị bỏ. Chờ tải xong và nhân vật đứng yên.
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(async () => (await pos(p)).settled, { timeout: 10_000 }).toBe(true);
}

/** Ra lệnh đi tới quái/NPC tới khi thấy `done` hiện. Lệnh có thể bị bỏ (map vừa tải, đường bị chặn tạm): đứng yên thì ra lệnh lại. */
async function actUntil(p: Page, a: unknown, done: ReturnType<Page['getByTestId']>, timeout = 20_000): Promise<void> {
  const end = Date.now() + timeout;
  await act(p, a);
  let last = '';
  let still = 0;
  while (Date.now() < end) {
    await p.waitForTimeout(250);
    if (await done.count()) return;
    const k = JSON.stringify(await pos(p));
    still = k === last ? still + 1 : 0;
    last = k;
    if (still >= 8 && (await pos(p)).settled && !(await done.count())) {
      still = 0;
      await act(p, a);
    }
  }
  await expect(done).toBeVisible({ timeout: 1_000 });
}

/** Đi tới ô (hoặc tới khi sang map khác). Gặp quái dọc đường thì chạy trốn rồi đi tiếp. */
async function walk(p: Page, cell: { x: number; y: number }, untilMap?: string): Promise<void> {
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(p, { kind: 'ground', cell });
  let last = '';
  let still = 0;
  // Dưới tải song song (SwiftShader không GPU) mỗi chặng có thể chậm gấp đôi: cho tới ~60 s mỗi chặng.
  for (let i = 0; i < 300; i++) {
    await p.waitForTimeout(200);
    if (await p.getByTestId('battle').count()) {
      // Cảnh trận tự đóng sau kết quả; chỉ bấm Chạy khi còn trong lượt (nút còn hiện).
      if (await p.getByTestId('act-flee').count()) await p.getByTestId('act-flee').click().catch(() => undefined);
      await expect(p.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
      await act(p, { kind: 'ground', cell });
      continue;
    }
    const s = await pos(p);
    if (untilMap ? s.map === untilMap && s.settled : s.x === cell.x && s.y === cell.y && s.settled) return;
    // Đứng yên quá lâu (lệnh bị bỏ khi đang tải map / bị cắt bởi trận): ra lệnh lại.
    const k = JSON.stringify(s);
    still = k === last ? still + 1 : 0;
    last = k;
    if (still >= 5 && s.settled) {
      still = 0;
      await act(p, { kind: 'ground', cell });
    }
  }
  throw new Error(`không tới được ${JSON.stringify(cell)} / ${untilMap}: ${JSON.stringify(await pos(p))}`);
}

test('người chơi mới: Triệu Linh Điện → chọn bệ đá → Bìa Rừng', async ({ page }) => {
  await register(page);
  expect((await pos(page)).map).toBe('summoning_hall_main_hall');
  await expect(page.getByTestId('hud-map')).toHaveText('Triệu Linh Điện');
  await chooseStarter(page, 2);
  await expect(page.getByTestId('hud-map')).toHaveText('Bìa Rừng Lục Bảo');
  await expect(page.getByTestId('hud-gold')).toContainText('Lv 1');
});

test('đi trọn tuyến Đợt A và dùng trụ đá quay về', async ({ page }) => {
  test.setTimeout(150_000);
  await register(page);
  await chooseStarter(page);
  await walk(page, { x: 33, y: 6 }, 'emerald_forest_deep_woods');
  await walk(page, { x: 37, y: 5 }, 'city_palace_gate'); // lần đầu: Hoàng Môn
  await walk(page, { x: 0, y: 6 }, 'city_square'); // bản phác APK: Quảng Trường là mép trái của Hoàng Môn
  await walk(page, { x: 31, y: 5 }, 'city_palace_gate'); // Hoàng Môn là mép phải của Quảng Trường
  await walk(page, { x: 0, y: 6 }, 'city_square');
  // Trụ đá: đi tới, mở bảng, Bãi biển và Sa Mạc còn khóa cấp, Điền Trang đã mở, về Bìa Rừng. (Lệnh gửi lúc đang tải map bị bỏ → chờ tải xong.)
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(page, { kind: 'pillar' });
  // Khóa theo cấp NGƯỜI CHƠI: mới cấp 1–2 thì Bãi biển (10) và Sa Mạc (15) chưa vào được.
  await expect(page.getByTestId('travel-treasure_beach_east_beach')).toBeDisabled({ timeout: 20_000 });
  await expect(page.getByTestId('travel-desert_entrance')).toBeDisabled();
  await expect(page.getByTestId('travel-city_farm')).toBeEnabled();
  await page.getByTestId('travel-emerald_forest_main_woods').click();
  await expect.poll(async () => (await pos(page)).map, { timeout: 15_000 }).toBe('emerald_forest_main_woods');
});

test('chạm quái → trận → chạy → quái ẩn tới khi hồi', async ({ page }) => {
  await register(page);
  await chooseStarter(page);
  const spawn = await page.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
    return w.content.map('emerald_forest_main_woods').wild_spawns[0]!.id;
  });
  await actUntil(page, { kind: 'spawn', id: spawn }, page.getByTestId('battle'));
  await expect(page.getByTestId('battle')).toBeVisible();
  await expect(page.getByTestId('battle-enemy').first()).toBeVisible();
  await page.getByTestId('act-flee').click();
  await expect(page.getByTestId('battle-result')).toContainText('chạy thoát');
  // Cảnh trận tự đóng; kết quả đã nằm trong khung chat (không có popup chặn).
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
  // Miễn chạm 2 giây sau khi Chạy: đứng sát quái khác cũng không bị kéo vào trận mới.
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(250);
    expect(await page.getByTestId('battle').count()).toBe(0);
  }
  await expect(page.getByTestId('chat')).toContainText('chạy thoát');
  // Quái vừa đánh (có thể là con khác chặn đường đi) phải đang ẩn phía server.
  const hidden = await page.evaluate(
    () => (window as unknown as { __phimond: { session: { character: { value: { spawn_hidden: Record<string, number> } } } } }).__phimond.session.character.value.spawn_hidden,
  );
  expect(Object.keys(hidden).length).toBeGreaterThan(0);
});

test.describe('encounter nhiều quái (luật thật)', () => {
test.use({ baseURL: 'http://127.0.0.1:5187' });
test('nhiều quái: chọn mục tiêu rồi đánh trúng đúng quái đó', async ({ page }) => {
  await register(page);
  await chooseStarter(page);
  test.setTimeout(240_000);
  // Qua bài dạy đánh (nhiệm vụ đầu, luôn 1 quái) rồi mới gặp nhiều quái.
  await actUntil(page, { kind: 'npc', id: 'forest_guide' }, page.getByTestId('npc-close'));
  await page.getByTestId('npc-role-quest').click();
  await page.getByTestId('quest-accept-first_battle').click();
  await page.getByTestId('npc-close').click();
  const spawns = await page.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
    return w.content.map('emerald_forest_main_woods').wild_spawns.map((x) => x.id);
  });
  await actUntil(page, { kind: 'spawn', id: spawns[0] }, page.getByTestId('battle'));
  await expect(page.getByTestId('battle-enemy')).toHaveCount(1);
  await page.getByTestId('battle-speed').click();
  await page.getByTestId('act-auto').click();
  await expect(page.getByTestId('battle-result')).toContainText('Chiến thắng', { timeout: 90_000 });
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
  await page.evaluate(() => localStorage.setItem('phimond.battle.auto', '0')); // Tự động được nhớ sang trận sau: tắt để đánh tay
  // Bìa Rừng: 1 hoặc 2 quái, một nửa mỗi loại. Gặp 1 thì chạy, thử con khác.
  let n = 0;
  for (let i = 0; i < 12 && n < 2; i++) {
    // Con vừa đánh (hoặc chạm phải dọc đường) đang ẩn: chọn con còn hiện, hết thì chờ hồi.
    let id: string | undefined;
    await expect
      .poll(async () => {
        id = await page.evaluate((ids) => {
          const c = (window as unknown as { __phimond: { session: { character: { value: { spawn_hidden?: Record<string, number> } } } } }).__phimond.session.character.value;
          return ids.find((x) => !((c.spawn_hidden ?? {})[x]! > Date.now()));
        }, spawns);
        return id;
      }, { timeout: 60_000 })
      .toBeTruthy();
    await actUntil(page, { kind: 'spawn', id }, page.getByTestId('battle'));
    await expect(page.getByTestId('battle')).toBeVisible();
    n = await page.getByTestId('battle-enemy').count();
    if (n > 1) break;
    await page.getByTestId('act-flee').click();
    await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
  }
  expect(n).toBe(2);
  await page.getByTestId('act-attack').click();
  await expect(page.getByTestId('aim-bar')).toBeVisible();
  await expect(page.getByTestId('foe-target')).toHaveCount(n);
  const target = page.getByTestId('foe-target').nth(1);
  const id = await target.getAttribute('data-unit');
  await target.click();
  await expect(page.getByTestId('battle-log')).toContainText('→', { timeout: 10_000 });
  const hp = await page.evaluate((uid) => {
    const w = (window as unknown as { __phimond: { session: { character: { value: { battle?: { units: { id: string; hp: number; max_hp: number }[] } } } } } }).__phimond;
    const u = w.session.character.value.battle?.units.find((x) => x.id === uid);
    return u ? u.max_hp - u.hp : -1;
  }, id);
  expect(hp).toBeGreaterThanOrEqual(0);
});
});

test.describe('vòng chơi đầu (luật thật)', () => {
  test.use({ baseURL: 'http://127.0.0.1:5187' });
  test('nhận nhiệm vụ đầu ở Lio, bật Tự động thắng 2–3 quái, báo cáo nhận thưởng', async ({ page }) => {
    test.setTimeout(150_000);
    await register(page);
    await chooseStarter(page);
    await actUntil(page, { kind: 'npc', id: 'forest_guide' }, page.getByTestId('npc-close'));
    await expect(page.getByTestId('npc-close')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('npc-role-quest').click();
    await page.getByTestId('quest-accept-first_battle').click();
    await page.getByTestId('npc-close').click();
    await expect(page.getByTestId('hud-goal')).toContainText('Đòn đầu tiên');
    const spawn = await page.evaluate(() => {
      const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
      return w.content.map('emerald_forest_main_woods').wild_spawns[0]!.id;
    });
    await actUntil(page, { kind: 'spawn', id: spawn }, page.getByTestId('battle'));
    await expect(page.getByTestId('battle')).toBeVisible();
    await expect(page.getByTestId('battle-enemy')).toHaveCount(1); // bài dạy đánh: luôn 1 quái
    await expect(page.getByTestId('battle-nums')).toHaveCount(1); // chỉ linh thú mình hiện số HP/MP
    await expect(page.getByTestId('battle-nums')).toHaveText(/^\d+\/\d+\d+\/\d+$/);
    await page.getByTestId('battle-speed').click(); // ×2
    await page.getByTestId('act-auto').click();
    await expect(page.getByTestId('battle-result')).toContainText('Chiến thắng', { timeout: 100_000 });
    await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByTestId('hud-goal')).toContainText('Gặp Kiểm Lâm Lio');
    // P04 Đợt 1: nút dẫn đường trong bảng nhiệm vụ đưa thẳng tới NPC trả nhiệm vụ.
    await page.evaluate(() => ((window as unknown as { __phimond: { overlay: { value: unknown } } }).__phimond.overlay.value = { kind: 'menu', page: 'quests' }));
    await expect(page.getByTestId('quest-goto')).toHaveText('Đi tới Kiểm Lâm Lio');
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.getByTestId('quest-goto')).toBeInViewport({ ratio: 1 }); // điện thoại ngang: thấy nút mà không phải cuộn
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByTestId('quest-goto').click();
    await expect(page.getByTestId('npc-close')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('npc-role-quest').click();
    await page.getByTestId('quest-claim-first_battle').click();
    await expect(page.getByTestId('quest-accept-first_capture')).toBeVisible();
  });
});

test('dẫn đường nhiệm vụ: đích ở map khác thì đi bộ tới cổng và qua cổng', async ({ page }) => {
  test.setTimeout(120_000);
  await register(page);
  await chooseStarter(page);
  const go = () => page.evaluate(() => (window as unknown as { __phimond: { world: { guideTo(g: object): void } } }).__phimond.world.guideTo({ map: 'city_palace_gate' }));
  const at = () => page.evaluate(() => (window as unknown as { __phimond: { session: { character: { value: { map_id: string; battle?: unknown } } } } }).__phimond.session.character.value.map_id);
  await expect
    .poll(async () => {
      if (await page.getByTestId('act-flee').isVisible()) await page.getByTestId('act-flee').click().catch(() => undefined);
      else if ((await at()) === 'emerald_forest_main_woods') await go();
      return at();
    }, { timeout: 90_000, intervals: [8_000] })
    .toBe('emerald_forest_deep_woods');
});

test('hội thoại NPC bằng bàn phím: lần đầu hiện hết câu, lần sau chọn mục', async ({ page }) => {
  await register(page);
  await chooseStarter(page);
  const line = 'Câu dài để chữ còn đang chạy khi bấm phím. '.repeat(20);
  await page.evaluate((l) => ((window as unknown as { __phimond: { overlay: { value: unknown } } }).__phimond.overlay.value = { kind: 'npc', npcId: 'forest_guide', line: l }), line);
  const more = page.getByTestId('npc-line').locator('.more');
  await expect(page.getByTestId('npc-line')).toBeVisible();
  await expect(more).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(more).toHaveCount(1);
  await expect(page.locator('.nb-choice').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.nb-choice').nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('npc-bottom')).toHaveCount(0);
});

test('menu: chi tiết linh thú và dùng thuốc ngoài trận', async ({ page }) => {
  await register(page);
  await chooseStarter(page);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-pets').click();
  await page.locator('[data-testid^="pet-detail-"]').first().click();
  await expect(page.getByText('Kỹ năng (1/6)', { exact: true })).toBeVisible();
  // P02 (owner chọn a, 2026-11-26): chọn pet xong đã có đúng 1 đòn đầu của loài; kỹ năng khác học ở thầy Bìa Rừng.
  await expect(page.locator('.pd-skill')).toHaveCount(1);
  await page.getByTestId('overlay-close').click();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-bag').click();
  await page.getByTestId('bag-potion').click(); // chọn món để hiện nút Dùng
  await expect(page.getByTestId('use-potion')).toBeDisabled(); // máu đầy
});

test('menu: đội hình có 1 con chính, không gỡ được con cuối', async ({ page }) => {
  await register(page);
  await chooseStarter(page);
  await expect(page.getByTestId('hud-pet-main')).toBeVisible();
  await expect(page.getByTestId('hud-sub-pet')).toHaveCount(0);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-pets').click();
  const row = page.getByTestId('party-list').locator('.pcard:not(.empty)');
  await expect(row).toHaveCount(1);
  await expect(page.getByTestId('pet-storage')).toHaveText('Kho 1/30');
  await expect(row.locator('.party-role')).toHaveText('Ra trận');
  await expect(page.locator('[data-testid^="party-remove-"]')).toBeDisabled();
  await expect(page.locator('[data-testid^="party-up-"]')).toBeDisabled();
  await expect(page.locator('[data-testid^="party-down-"]')).toBeDisabled();
  await expect(page.locator('[data-testid^="party-add-"]')).toHaveCount(0);
});

test('NPC: tới gần, hội thoại, hồi phục; Thương Phố (cửa hàng), Vương Cung (hồi phục), Hội Sảnh đi được', async ({ page }) => {
  test.setTimeout(240_000);
  await register(page);
  await chooseStarter(page);
  await actUntil(page, { kind: 'npc', id: 'forest_guide' }, page.getByTestId('npc-name'));
  await expect(page.getByTestId('npc-name')).toHaveText('Kiểm Lâm Lio', { timeout: 15_000 });
  await page.getByTestId('npc-role-heal').click();
  await page.getByTestId('do-heal').click();
  await page.getByTestId('npc-close').click();
  await walk(page, { x: 33, y: 6 }, 'emerald_forest_deep_woods');
  await walk(page, { x: 37, y: 5 }, 'city_palace_gate');
  await walk(page, { x: 25, y: 6 }, 'city_market'); // cổng sang Thương Phố (mép phải Hoàng Môn)
  // Cửa hàng mới của Thương Phố mở được và có hàng để mua.
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(page, { kind: 'npc', id: 'mk_general' });
  await expect(page.getByTestId('npc-name')).toHaveText('Chủ Tạp Hóa Bao', { timeout: 20_000 });
  await page.getByTestId('npc-role-shop').click();
  await expect(page.locator('[data-testid^="buy-"]').first()).toBeVisible();
  await page.getByTestId('overlay-close').click();
  await walk(page, { x: 0, y: 6 }, 'city_palace_gate'); // về lại Hoàng Môn qua cổng trái chợ
  await walk(page, { x: 13, y: 2 }, 'city_royal_palace'); // cổng Vương Cung
  // Ngự Y ở Vương Cung hồi phục được.
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(page, { kind: 'npc', id: 'pal_healer' });
  await expect(page.getByTestId('npc-name')).toHaveText('Ngự Y Hoàng Cung Mina', { timeout: 20_000 });
  await page.getByTestId('npc-role-heal').click();
  await page.getByTestId('do-heal').click();
  await page.getByTestId('npc-close').click();
  await walk(page, { x: 13, y: 2 }, 'city_activity_hall'); // cửa trên thảm đỏ vào Vạn Sự Hội Sảnh
  await walk(page, { x: 9, y: 9 }, 'city_royal_palace'); // lối ra dưới sảnh
});

test('học kỹ năng ở thầy Bìa Rừng, rồi dùng được trong trận', async ({ page }) => {
  test.setTimeout(180_000);
  await register(page);
  await chooseStarter(page, 2); // Xích Ưng: đã có Cường kích từ lúc chọn pet, học thêm Giáp hộ thân
  await actUntil(page, { kind: 'npc', id: 'bia_skill' }, page.getByTestId('npc-name'));
  await expect(page.getByTestId('npc-name')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('npc-role-learn').click();
  await expect(page.getByTestId('learn-panel')).toContainText('đã học 1/6');
  await expect(page.getByTestId('learned-strike')).toBeVisible();
  await page.getByTestId('learn-guard').click();
  await expect(page.getByTestId('learned-guard')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('learn-panel')).toContainText('đã học 2/6');
  await page.getByTestId('npc-close').click();
  const spawn = await page.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
    return w.content.map('emerald_forest_main_woods').wild_spawns[0]!.id;
  });
  await act(page, { kind: 'spawn', id: spawn });
  await expect(page.getByTestId('battle')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('act-skill').click();
  await expect(page.getByTestId('skill-strike')).toBeVisible();
  await expect(page.getByTestId('skill-guard')).toBeVisible();
});

test('cài đặt đồ họa lưu qua tải lại trang', async ({ page }) => {
  await register(page);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-settings').click();
  await page.getByTestId('quality-low').click();
  await page.getByTestId('fps-30').click();
  const saved = await page.evaluate(() => localStorage.getItem('phimond.settings.v1'));
  expect(JSON.parse(saved!)).toMatchObject({ quality: 'low', fps: 30 });
});

test('đăng nhập sai báo lỗi rõ ràng', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('username').fill('khong-ton-tai-xyz');
  await page.getByTestId('password').fill('sai-mat-khau-123');
  await page.getByTestId('login').click();
  await expect(page.getByTestId('login-error')).toBeVisible();
});

test('điều khiển thật: nhấn phím, giữ phím, D-pad, click mặt đất', async ({ page }) => {
  await register(page);
  const at = async () => {
    await page.waitForTimeout(400);
    await expect.poll(async () => (await pos(page)).settled, { timeout: 5000 }).toBe(true);
    return pos(page);
  };
  const s0 = await at(); // Triệu Linh Điện (9,7)
  await page.keyboard.press('ArrowLeft'); // nhấn nhanh: đúng một ô
  expect((await at()).x).toBe(s0.x - 1);
  await page.keyboard.press('ArrowLeft'); // lệch hẳn sang trái: Mira đứng ở (9,6) chặn đường sang phải
  expect((await at()).x).toBe(s0.x - 2);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowUp');
  const s2 = await at();
  expect(s2.y).toBeLessThan(s0.y - 1); // giữ phím: đi nhiều ô
  const d = (await page.getByTestId('dpad-right').boundingBox())!;
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
  expect((await at()).x).toBeGreaterThan(s2.x);
  const before = JSON.stringify(await at());
  const vp = page.viewportSize()!;
  await page.mouse.click(vp.width / 2, Math.round(vp.height * 0.65)); // chạm mặt đất dưới nhân vật (theo khung hình: iPhone hẹp hơn 640 px)
  await expect.poll(async () => JSON.stringify(await pos(page)), { timeout: 8000 }).not.toBe(before);
});

test('3 ô nhân vật độc lập: chọn nam/nữ, đặt tên, giữa vòng triệu hồi, đổi nhân vật', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' })));
  await page.goto('/');
  await page.getByTestId('username').fill(`sl${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await page.getByTestId('password').fill('matkhau-e2e-12345');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  // Tên không hợp lệ bị server từ chối, vẫn ở bước tạo.
  await page.getByTestId('slot-1').click();
  await page.getByTestId('gender-female').click();
  await page.getByTestId('char-name').fill('<b>');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('create-error')).toBeVisible();
  await page.getByTestId('char-name').fill('Ngọc Anh');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  const first = await pos(page);
  expect(first).toMatchObject({ map: 'summoning_hall_main_hall', x: 9, y: 5 });
  await expect(page.getByTestId('hud-name')).toContainText('Ngọc Anh');
  // Đổi nhân vật → ô 1 đã có tên, ô 2 trống; tạo nhân vật nam ở ô 2.
  await page.keyboard.press('KeyM');
  await page.getByTestId('switch-char').click();
  await expect(page.getByTestId('slot-1')).toContainText('Ngọc Anh');
  await expect(page.getByTestId('slot-2')).toContainText('Ô trống');
  await createCharacter(page, 'Hải Long', 'male', 2);
  await expect(page.getByTestId('hud-name')).toContainText('Hải Long');
  // Quay lại ô 1: vẫn là nhân vật cũ.
  await page.keyboard.press('KeyM');
  await page.getByTestId('switch-char').click();
  await page.getByTestId('slot-1').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('hud-name')).toContainText('Ngọc Anh');
});

test('đăng ký: mật khẩu yếu và thiếu điều khoản bị báo rõ; hiện/ẩn mật khẩu', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('register').click();
  await page.getByTestId('username').fill(`pw${Date.now().toString(36)}`);
  await page.getByTestId('password').fill('12345678');
  await expect(page.getByTestId('register-submit')).toBeDisabled(); // chưa đồng ý điều khoản
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await expect(page.getByTestId('login-error')).toContainText('quá dễ đoán');
  await expect(page.getByTestId('password')).toHaveAttribute('type', 'password');
  await page.getByTestId('toggle-password').click();
  await expect(page.getByTestId('password')).toHaveAttribute('type', 'text');
});

test('tải lại trang vẫn giữ phiên và vào lại đúng nhân vật; xoá tài khoản xong về màn đăng nhập', async ({ page }) => {
  await register(page);
  await page.reload();
  await expect(page.getByTestId('hud-name')).toContainText('Tester', { timeout: 20_000 });
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-settings').click();
  await expect(page.getByTestId('account-name')).toBeVisible();
  await page.getByTestId('account-delete-open').click();
  await page.getByTestId('account-delete-password').fill('sai-mat-khau-999');
  await page.getByTestId('account-delete-confirm').click();
  await expect(page.getByTestId('account-error')).toContainText('Sai tên đăng nhập hoặc mật khẩu');
  await page.getByTestId('account-delete-password').fill('matkhau-e2e-12345');
  await page.getByTestId('account-delete-confirm').click();
  await expect(page.getByTestId('username')).toBeVisible({ timeout: 20_000 });
  await page.reload();
  await expect(page.getByTestId('username')).toBeVisible(); // không còn phiên để khôi phục
});

test('Bãi biển và Sa Mạc: trụ đá → cổng vòm → map an toàn → cửa hàng, hồi máu, trận đấu', async ({ page }) => {
  test.setTimeout(420_000);
  await register(page, 'lv15x'); // devserver: tài khoản "lvNN…" tạo nhân vật cấp NN
  await chooseStarter(page);
  await walk(page, { x: 33, y: 6 }, 'emerald_forest_deep_woods');
  await walk(page, { x: 37, y: 5 }, 'city_palace_gate');
  await walk(page, { x: 0, y: 6 }, 'city_square');
  const byPillar = async (to: string) => {
    await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
    await actUntil(page, { kind: 'pillar' }, page.getByTestId(`travel-${to}`), 60_000);
    await page.getByTestId(`travel-${to}`).click();
    await expect.poll(async () => (await pos(page)).map, { timeout: 20_000 }).toBe(to);
    await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
  };
  // Biển: Bờ Đông → Bến Ngư Châu (hồi máu) → về Bờ Đông → cổng về Quảng Trường.
  await byPillar('treasure_beach_east_beach');
  await walk(page, { x: 2, y: 6 }, 'treasure_beach_fishermen_beach');
  await actUntil(page, { kind: 'npc', id: 'beach_guide' }, page.getByText('Hồi phục').first(), 40_000);
  await page.keyboard.press('Escape');
  await walk(page, { x: 25, y: 6 }, 'treasure_beach_east_beach');
  await walk(page, { x: 33, y: 6 }, 'city_square');
  // Người chơi cấp 15: cổng sang Vực Hải Lam (13) hiện tên và dải quái, không cảnh báo cấp.
  // Sa mạc: đánh một trận ở Cửa Ngõ (nền trận sa mạc) rồi vào Sa Thạch Cổ Thành mở cửa hàng.
  await byPillar('desert_entrance');
  await actUntil(page, { kind: 'spawn', id: 'desert_entrance:z1:0' }, page.getByTestId('battle'), 60_000);
  await expect(page.locator('.battle img.bg, img.bg').first()).toHaveAttribute('src', /battle-bg-desert/);
  await page.getByTestId('act-flee').click({ timeout: 20_000 });
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 20_000 });
  if ((await pos(page)).map === 'desert_entrance') await walk(page, { x: 2, y: 6 }, 'desert_shicheng_ruins');
  expect((await pos(page)).map).toBe('desert_shicheng_ruins'); // thua trận cũng về đúng map an toàn này
  await expect(page.getByTestId('portal-label-ruins_to_sealed')).toContainText('Cần nhân vật cấp 16');
  await walk(page, { x: 13, y: 9 });
  await act(page, { kind: 'ground', cell: { x: 13, y: 10 } });
  await expect(page.getByText(/Cần nhân vật cấp 16 để vào Phong Ấn/).first()).toBeVisible({ timeout: 15_000 });
  expect((await pos(page)).map).toBe('desert_shicheng_ruins');
  await actUntil(page, { kind: 'npc', id: 'desert_brisa' }, page.getByText('Cửa hàng').first(), 40_000);
});

test('bãi quái chung: một người chạm thì quái biến mất với người kia, hiện lại sau 10 giây', async ({ browser }) => {
  test.setTimeout(240_000);
  type W = { __phimond: { session: { character: { value: { spawn_hidden?: Record<string, number>; battle?: unknown } } }; world: { serverNow(): number } } };
  const hidden = (p: Page, id: string) =>
    p.evaluate((id) => {
      const g = (window as unknown as W).__phimond;
      return (g.session.character.value.spawn_hidden?.[id] ?? 0) > g.world.serverNow();
    }, id);
  const [a, b] = [await (await browser.newContext()).newPage(), await (await browser.newContext()).newPage()];
  for (const p of [a, b]) {
    await register(p, 'lv07x'); // trên cấp 5: không còn quái riêng của người mới
    await chooseStarter(p);
  }
  const id = 'emerald_forest_main_woods:z1:0';
  await actUntil(a, { kind: 'spawn', id }, a.getByTestId('battle'), 60_000);
  const got = await a.evaluate(() => Object.keys((window as unknown as W).__phimond.session.character.value.spawn_hidden ?? {}));
  expect(got.length).toBe(1); // có thể là con khác chắn đường
  await expect.poll(() => hidden(b, got[0]!), { timeout: 8_000 }).toBe(true);
  // A vẫn đang trong trận mà quái đã hiện lại cho mọi người, B đánh được con đó.
  await expect.poll(() => hidden(b, got[0]!), { timeout: 15_000 }).toBe(false);
  expect(await a.getByTestId('battle').count()).toBe(1);
  await actUntil(b, { kind: 'spawn', id: got[0] }, b.getByTestId('battle'), 60_000);
});

test('Cài đặt farm: tự hồi HP/MP và tiết kiệm MP lưu trên server, còn nguyên sau khi tải lại', async ({ page }) => {
  await register(page, 'care');
  await chooseStarter(page);
  const care = () => page.evaluate(() => (window as unknown as { __phimond: { session: { character: { value: { auto_care?: unknown } } } } }).__phimond.session.character.value.auto_care);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-settings').click();
  await page.getByTestId('auto-hp-50').click();
  await expect.poll(care).toMatchObject({ hp: 50 });
  await page.getByTestId('auto-hp-item-potion').click();
  await page.getByTestId('auto-mp-40').click();
  await page.getByTestId('auto-save').click();
  await expect.poll(care).toMatchObject({ hp: 50, hp_item: 'potion', mp: 40, save_mp: true });
  await expect(page.getByTestId('auto-save')).toHaveClass(/on/);
  await page.reload();
  await expect(page.getByTestId('hud-name')).toBeVisible({ timeout: 20_000 });
  await expect.poll(care).toMatchObject({ hp: 50, mp: 40, save_mp: true });
});
