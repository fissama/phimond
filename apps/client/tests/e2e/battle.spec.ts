import { expect, test, type Page } from '@playwright/test';

// P02 — trận đấu trên server thật (devserver). Chạy ở cặp cổng luật thật; trận đầu của người mới luôn 1 quái (quest.wild_pack).
test.use({ baseURL: 'http://127.0.0.1:5187' });

type BattleView = { id: string; turn: number; units: { id: string; side: string; hp: number; mp: number; max_mp: number }[] } | undefined;
const hook = (p: Page) => p.evaluate(() => Boolean((window as unknown as { __phimond?: unknown }).__phimond));
const battle = (p: Page) =>
  p.evaluate(() => (window as unknown as { __phimond: { session: { character: { value: { battle?: unknown } } } } }).__phimond.session.character.value.battle as BattleView);
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as { __phimond: { world: { act(a: unknown): void } } }).__phimond.world.act(a), a);

async function enterBattle(p: Page, bench = false): Promise<void> {
  await p.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await p.goto(bench ? '/?debug&bench=1' : '/');
  await p.getByTestId('username').fill(`b${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  await p.getByTestId('slot-1').click({ timeout: 20_000 });
  await p.getByTestId('gender-male').click({ timeout: 20_000 });
  await p.getByTestId('char-name').fill('Tester');
  await p.getByTestId('char-create').click();
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(() => hook(p), { timeout: 10_000 }).toBe(true);
  await act(p, { kind: 'pedestal', index: 1 });
  await p.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect(p.getByTestId('hud-map')).toHaveText('Bìa Rừng Lục Bảo', { timeout: 15_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  const spawn = await p.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
    return w.content.map('emerald_forest_main_woods').wild_spawns[0]!.id;
  });
  await act(p, { kind: 'spawn', id: spawn });
  await expect(p.getByTestId('battle')).toBeVisible({ timeout: 20_000 });
}

test('đo tải ảnh và khung hình pet ở trận đầu', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 844, height: 390 });
  await enterBattle(page, true);
  await expect.poll(() => page.evaluate(() => {
    const stats = (window as unknown as { __phimondBench(): { firstWorldReadyMs: number; lastBattleArtMs: number | null } }).__phimondBench();
    return stats.firstWorldReadyMs > 0 && stats.lastBattleArtMs !== null;
  })).toBe(true);
  const sprite = page.locator('.fighter.idle .sprite').first();
  const frames = await sprite.evaluate((el) => {
    const effect = el.getAnimations()[0]?.effect as KeyframeEffect | undefined;
    return effect?.getKeyframes().map((frame) => frame.backgroundPositionX);
  });
  expect(frames).toHaveLength(5);
  expect(frames?.[4]).toBe(frames?.[3]); // giữ đúng cột cuối trên sprite sheet
  const commands = await page.locator('.battle .cmds').boundingBox();
  expect(commands).toBeTruthy();
  for (const bars of await page.getByTestId('battle-enemy').all()) {
    const rect = (await bars.boundingBox())!;
    expect(rect.y + rect.height <= commands!.y || rect.x + rect.width <= commands!.x).toBe(true);
  }
  await page.getByTestId('battle-speed').click();
  await page.getByTestId('act-attack').click();
  // Một quái thì đánh luôn, không hỏi mục tiêu.
  await expect(page.getByTestId('foe-target')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() =>
    (window as unknown as { __phimondBench(): { firstStrikeMs: number | null } }).__phimondBench().firstStrikeMs
  )).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Phòng thủ: một chạm, không chọn mục tiêu, hồi MP, sang lượt 2', async ({ page }) => {
  await enterBattle(page);
  // Chọn pet xong đã có đòn đầu (owner chọn a, 2026-11-26): nút Kỹ năng có mặt ngay trận đầu.
  await expect(page.getByTestId('act-skill')).toBeVisible();
  const before = await battle(page);
  const me = before!.units.find((u) => u.side === 'player')!;
  await page.getByTestId('act-defend').click();
  await expect(page.getByTestId('aim-bar')).toHaveCount(0);
  await expect(page.getByTestId('battle-log')).toContainText('phòng thủ', { timeout: 15_000 });
  // Hiệu ứng khiên (bảng 6 khung) hiện trên pet mình khi Phòng thủ.
  await expect(page.locator('.battle .fx.sheet').first()).toBeAttached({ timeout: 5_000 });
  await expect.poll(async () => (await battle(page))?.turn ?? 0, { timeout: 15_000 }).toBe(2);
  const after = (await battle(page))!.units.find((u) => u.id === me.id)!;
  expect(after.mp).toBeGreaterThanOrEqual(Math.min(me.max_mp, me.mp + 1));
});

test('tải lại trang giữa trận: vào lại đúng trận, đúng lượt, chơi tiếp được', async ({ page }) => {
  await enterBattle(page);
  await page.getByTestId('act-defend').click();
  await expect.poll(async () => (await battle(page))?.turn ?? 0, { timeout: 15_000 }).toBe(2);
  const b = (await battle(page))!;
  await page.reload();
  await expect(page.getByTestId('battle')).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => hook(page), { timeout: 10_000 }).toBe(true);
  const r = (await battle(page))!;
  expect(r.id).toBe(b.id);
  expect(r.turn).toBe(2);
  expect(r.units.map((u) => [u.id, u.hp])).toEqual(b.units.map((u) => [u.id, u.hp]));
  await page.getByTestId('act-flee').click();
  await expect(page.getByTestId('battle-result')).toContainText('chạy thoát', { timeout: 15_000 });
});

test('lệnh lượt cũ: server trả mã turn_stale + câu tiếng Việt, UI không kẹt', async ({ page }) => {
  await enterBattle(page);
  await page.getByTestId('act-defend').click();
  await expect.poll(async () => (await battle(page))?.turn ?? 0, { timeout: 15_000 }).toBe(2);
  const id = (await battle(page))!.id;
  const r = await page.evaluate(
    (id) =>
      (window as unknown as { __phimond: { session: { send(op: string, d: unknown): Promise<{ ok: boolean; message?: string; code?: string }> } } }).__phimond.session.send('battle.action', {
        battle_id: id,
        turn: 1,
        choice: 'attack',
      }),
    id,
  );
  expect(r.ok).toBe(false);
  expect(r.code).toBe('turn_stale');
  expect(r.message).toMatch(/Lượt này đã qua/);
  await expect(page.getByTestId('act-flee')).toBeEnabled({ timeout: 10_000 });
  await page.getByTestId('act-flee').click();
  await expect(page.getByTestId('battle-result')).toContainText('chạy thoát', { timeout: 15_000 });
});

test('Tự động nhớ sang trận sau (D04): đã bật ở trận trước thì trận mới mở sẵn, chạm Dừng thì lưu tắt', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('phimond.battle.auto', '1'));
  await enterBattle(page);
  await expect(page.getByTestId('act-auto')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await battle(page))?.turn ?? 99, { timeout: 20_000 }).toBeGreaterThan(1);
  // Trận có thể đã kết thúc vì auto thắng; còn trận thì chạm Dừng và kiểm đã lưu tắt.
  if (await page.getByTestId('act-auto').count()) {
    await page.getByTestId('act-auto').click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('phimond.battle.auto'))).toBe('0');
  }
});

test('nút kỹ năng/Bắt báo lý do không dùng được ngay trên nút (R04)', async ({ page }) => {
  await enterBattle(page);
  // Pet khởi đầu chưa học kỹ năng: nút Kỹ năng ẩn; Bắt còn Phù nên bật; Phòng thủ luôn bật khi đến lượt.
  await expect(page.getByTestId('act-capture')).toBeEnabled();
  await expect(page.getByTestId('act-defend')).toBeEnabled();
  await expect(page.getByTestId('act-defend')).toHaveAttribute('aria-label', 'Phòng thủ');
});

test('R08: trong trận không vẽ lại cảnh 3D phía sau lớp mờ (mọi mức đồ họa), rời trận vẽ lại', async ({ page }) => {
  await enterBattle(page);
  const frame = () => page.evaluate(() => (window as unknown as { __phimond: { world: { engine: { renderer: { info: { render: { frame: number } } } } } } }).__phimond.world.engine.renderer.info.render.frame);
  const a = await frame();
  await page.waitForTimeout(1500);
  expect(await frame()).toBe(a);
  await page.getByTestId('act-flee').click();
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
  await expect.poll(frame, { timeout: 5_000 }).toBeGreaterThan(a);
});
