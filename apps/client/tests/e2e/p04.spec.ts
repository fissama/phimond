import { expect, test, type Page } from '@playwright/test';

// P04 Đợt 2 — cảnh nhận linh thú, tỉ lệ bắt, bảng lên cấp, NPC nhớ việc, dòng mục tiêu trên điện thoại ngang.
test.use({ baseURL: 'http://127.0.0.1:5187' });

type Unit = { id: string; side: string; hp: number; capture_pm?: Record<string, number> };
type Ch = { map_id: string; pets: { id: string; name: string; level: number; hp: number; max_hp: number }[]; battle?: { turn: number; units: Unit[] }; spawn_hidden?: Record<string, number> };
type W = { __phimond: { world: { act(a: unknown): void; content: { map(id: string): { wild_spawns: { id: string }[] } } }; session: { character: { value: Ch } }; overlay: { value: unknown } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as W).__phimond.world.act(a), a);
const shot = async (p: Page, n: string) => void (process.env.SHOT && (await p.screenshot({ path: `${process.env.SHOT}/${n}.png` })));

async function hall(p: Page, quality = 'low'): Promise<void> {
  await p.addInitScript((q) => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: q, fps: 60, dpad: true, hud: 'full', time: 'day' })), quality);
  await p.goto('/');
  await p.getByTestId('username').fill(`f${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  await p.getByTestId('slot-1').click({ timeout: 20_000 });
  await p.getByTestId('gender-male').click({ timeout: 20_000 });
  await p.getByTestId('char-name').fill('Tester');
  await p.getByTestId('char-create').click();
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(() => p.evaluate(() => Boolean((window as unknown as Partial<W>).__phimond)), { timeout: 10_000 }).toBe(true);
}

async function meet(p: Page): Promise<void> {
  await expect
    .poll(async () => {
      if ((await ch(p)).battle) return true;
      if (await p.getByTestId('battle').count()) return false;
      await p.evaluate(() => {
        const w = (window as unknown as W).__phimond;
        const c = w.session.character.value;
        const s = w.world.content.map(c.map_id).wild_spawns.find((x) => !((c.spawn_hidden ?? {})[x.id]! > Date.now()));
        if (s) w.world.act({ kind: 'spawn', id: s.id });
      });
      return false;
    }, { timeout: 60_000, intervals: [2500] })
    .toBe(true);
}

for (const [i, name, elder] of [[0, 'Tiên Chưởng', 'Linh Tiên Hoa Hương'], [1, 'Sa Hạt', 'Độc Hạt Vương'], [2, 'Xích Ưng', 'Kim Kỳ Lân']] as const) {
  test(`nhận ${name}: bảng ghi hậu duệ của ai, linh thú bước khỏi bệ, bỏ qua được`, async ({ page }) => {
    if (i === 2) await page.setViewportSize({ width: 844, height: 390 });
    await hall(page);
    await act(page, { kind: 'pedestal', index: i });
    await expect(page.getByTestId('starter-elder')).toContainText(`Hậu duệ của ${elder}`, { timeout: 15_000 });
    await expect(page.locator('.starter-mira')).toContainText('trao lại con cháu');
    await expect(page.getByTestId('starter-confirm')).toBeInViewport({ ratio: 1 });
    // Cả năm thanh chỉ số nằm trên hàng nút, không bị che.
    const go = (await page.getByTestId('starter-confirm').boundingBox())!;
    const last = (await page.locator('.st-bar').last().boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual(go.y);
    await shot(page, `starter-${i}`);
    await page.getByTestId('starter-confirm').click();
    const rv = page.getByTestId('starter-reveal');
    await expect(rv).toContainText(name);
    await expect(rv).toContainText('Đòn đầu tiên:');
    if (i === 1) {
      await page.waitForTimeout(400);
      await page.keyboard.press('Space');
      await expect(rv).toHaveCount(0, { timeout: 1500 });
    } else {
      await page.waitForTimeout(1500);
      await shot(page, `reveal-${i}`);
      await expect(rv).toHaveCount(0, { timeout: 6000 });
    }
    await expect(page.getByTestId('hud-map')).toHaveText('Bìa Rừng Lục Bảo', { timeout: 15_000 });
    if (i === 2) {
      // Q6: một dòng mục tiêu, không đè lên cụm linh thú, menu, D-pad, chat.
      await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
      const goal = page.getByTestId('hud-goal-line');
      await expect(goal).toBeVisible();
      const g = (await goal.boundingBox())!;
      expect(g.height).toBeLessThan(47);
      expect(Math.abs(g.x + g.width / 2 - 422)).toBeLessThan(3); // giữa màn, dưới tên map
      for (const sel of ['.pet-stack', '.uf.me', '.hud-map', '.hud-menu', '.dpad', '[data-testid=chat]']) {
        const b = (await page.locator(sel).first().boundingBox())!;
        expect(g.x < b.x + b.width && b.x < g.x + g.width && g.y < b.y + b.height && b.y < g.y + g.height, `mục tiêu đè lên ${sel}`).toBe(false);
      }
      await page.waitForTimeout(3500);
      await shot(page, 'goal-844');
      await goal.click();
      await expect(page.getByTestId('quest-detail')).toBeVisible();
    }
  });
}

test('trận: tỉ lệ bắt đúng số server gửi, tăng khi quái yếu; thắng thì hiện bảng lên cấp', async ({ page }) => {
  test.setTimeout(240_000);
  await hall(page);
  await act(page, { kind: 'pedestal', index: 2 });
  await page.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect(page.getByTestId('hud-map')).toHaveText('Bìa Rừng Lục Bảo', { timeout: 15_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await meet(page);
  const pct = async () => {
    await expect(page.getByTestId('act-capture')).toBeEnabled({ timeout: 20_000 });
    await page.getByTestId('act-capture').click();
    const shown = Number((await page.getByTestId('capture-pct').first().textContent())!.replace('%', '').trim());
    const foe = (await ch(page)).battle!.units.find((u) => u.side === 'enemy' && u.hp > 0)!;
    expect(shown).toBe(Math.round(foe.capture_pm!['capture_seal']! / 10));
    await shot(page, `capture-${shown}`);
    await page.getByTestId('aim-cancel').click();
    return shown;
  };
  const full = await pct();
  await page.getByTestId('act-attack').click();
  await expect.poll(async () => (await ch(page)).battle?.turn ?? 0, { timeout: 20_000 }).toBe(2);
  expect(await pct()).toBeGreaterThan(full);
  // Đánh tay tới khi lên cấp (bảng lên cấp để lâu hơn khi không bật Tự động).
  const lv = (await ch(page)).pets[0]!.level;
  for (let i = 0; i < 60 && (await ch(page)).pets[0]!.level === lv; i++) {
    if (!(await ch(page)).battle) await meet(page);
    const atk = page.getByTestId('act-attack');
    if (await atk.isEnabled().catch(() => false)) {
      await atk.click();
      const t = page.getByTestId('foe-target');
      if (await t.count()) await t.first().click();
    }
    await page.waitForTimeout(900);
  }
  const up = page.getByTestId('level-up');
  await expect(up).toContainText(new RegExp(`Lv ${lv} → \\d`), { timeout: 15_000 });
  await expect(up).toContainText(/Máu \d+ → \d+ \+\d+/);
  await shot(page, 'levelup');
  await expect(page.getByTestId('battle')).toHaveCount(0, { timeout: 10_000 });
});

test('NPC nhớ việc đã giao: câu chào lúc đang làm khác lần đầu', async ({ page }) => {
  await hall(page);
  await act(page, { kind: 'pedestal', index: 0 });
  await page.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect(page.getByTestId('hud-map')).toHaveText('Bìa Rừng Lục Bảo', { timeout: 15_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(page, { kind: 'npc', id: 'forest_guide' });
  await expect(page.getByTestId('npc-line')).toContainText('Rừng Lục Bảo hiền hòa', { timeout: 20_000 });
  await page.getByTestId('npc-role-quest').click();
  await page.getByTestId('quest-accept-first_battle').click();
  await page.getByTestId('npc-close').click();
  await act(page, { kind: 'npc', id: 'forest_guide' });
  await expect(page.getByTestId('npc-line')).toContainText('bấm Tự động mà xem trước', { timeout: 20_000 });
});
