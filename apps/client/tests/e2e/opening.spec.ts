import { expect, test, type Page } from '@playwright/test';

// P04 — đoạn mở đầu: thần thú trao hậu duệ, lễ nhận linh thú, % bắt, bảng lên cấp, dòng mục tiêu trên điện thoại ngang.

type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: { map_id: string; battle?: { capture_odds?: Record<string, Record<string, number>> } | null; pets: { level: number }[] } } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const act = (p: Page, a: unknown) => p.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
const VIEWS = { may: [1280, 720], ngang: [844, 390], doc: [390, 844] } as const;
async function shots(page: Page, name: string, primary?: string): Promise<void> {
  for (const [k, [width, height]] of Object.entries(VIEWS)) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    if (primary) {
      const box = await page.getByTestId(primary).boundingBox();
      expect(box!.y + box!.height, `${name} ${k}: nút chính phải nằm trong màn`).toBeLessThanOrEqual(height);
    }
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${name}-${k}.png` });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
}

test('Từ bệ thần thú tới trận thắng đầu tiên', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' })));
  await page.goto('/');
  await page.getByTestId('username').fill(`md${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await page.getByTestId('password').fill('conmeo-an-ca-77');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await page.getByTestId('slot-1').click({ timeout: 20_000 });
  await page.getByTestId('gender-male').click({ timeout: 20_000 });
  await page.getByTestId('char-name').fill('Mở Đầu');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });

  // Bệ kỳ lân: thần thú nói, nút ghi đúng con sẽ nhận.
  await act(page, { kind: 'pedestal', index: 2 });
  await expect(page.getByTestId('pedestal-guardian')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('starter-confirm')).toHaveText('Nhận Xích Ưng');
  await page.waitForTimeout(3500);
  await shots(page, 'be', 'starter-confirm');
  await page.getByTestId('starter-confirm').click();
  await expect(page.getByTestId('starter-rite')).toContainText('Kim Kỳ Lân');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/le-1.png` });
  await expect(page.getByTestId('starter-rite')).toContainText('Xích Ưng đã chọn bạn!');
  if (process.env.SHOT) await page.waitForTimeout(700);
  if (process.env.SHOT) for (const [k, [width, height]] of Object.entries(VIEWS)) await page.setViewportSize({ width, height }), await page.screenshot({ path: `${process.env.SHOT}/le-2-${k}.png` });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByTestId('starter-rite')).toHaveCount(0, { timeout: 20_000 });
  expect((await ch(page)).map_id).toBe('emerald_forest_main_woods');

  // Điện thoại ngang vẫn thấy mục tiêu, một dòng, nằm dưới thẻ linh thú.
  await page.setViewportSize({ width: 844, height: 390 });
  const [goal, pets] = [await page.getByTestId('hud-goal').boundingBox(), await page.getByTestId('hud-pets').boundingBox()];
  expect(goal!.height).toBeLessThan(34);
  expect(goal!.y).toBeGreaterThanOrEqual(pets!.y + pets!.height);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(3500);
  await shots(page, 'muc-tieu');

  // Trận đầu (một quái): nút Bắt ghi % bằng số server gửi.
  await page.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { content: { cat: { maps: Record<string, { wild_spawns: { id: string }[] }> } }; act(a: unknown): void } } }).__phimond.world;
    w.act({ kind: 'spawn', id: w.content.cat.maps.emerald_forest_main_woods!.wild_spawns[0]!.id });
  });
  await expect(page.getByTestId('act-capture')).toBeEnabled({ timeout: 40_000 });
  const odds = Object.values((await ch(page)).battle!.capture_odds!)[0]!.capture_seal;
  expect(odds).toBeGreaterThan(0);
  await expect(page.getByTestId('act-capture')).toContainText(`${odds}%`);
  await shots(page, 'tran');
  await page.getByTestId('act-auto').click();
  // Đọc một lần: bảng tự đóng sau vài giây.
  await expect(page.getByTestId('level-up')).toContainText(/Xích Ưng.*Lv 1 → \d+.*HP.*265 → \d+/s, { timeout: 120_000 });
  if (process.env.SHOT) for (const [k, [width, height]] of Object.entries(VIEWS)) await page.setViewportSize({ width, height }), await page.screenshot({ path: `${process.env.SHOT}/len-cap-${k}.png` });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByTestId('battle-result')).toHaveCount(0, { timeout: 10_000 });
});
