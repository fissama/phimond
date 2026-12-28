import { expect, type Page } from '@playwright/test';

// Dùng chung cho các test hai người (server thứ hai của bộ e2e bật GAME_PRESENCE).
export const PASS = 'matkhau-e2e-12345';
type World = { mover: { mapId: string; cell: { x: number; y: number }; settled: boolean }; act(a: unknown): void; session: { others: { value: { actors: Map<string, { name: string; x: number; y: number }> } } } };
export const cell = (p: Page) => p.evaluate(() => { const m = (window as unknown as { __phimond: { world: World } }).__phimond.world.mover; return { map: m.mapId, ...m.cell, settled: m.settled }; });
export const go = (p: Page, x: number, y: number) => p.evaluate(([x, y]) => (window as unknown as { __phimond: { world: World } }).__phimond.world.act({ kind: 'ground', cell: { x, y } }), [x, y] as const);
/** Người khác mà `p` đang thấy; chỉ tính đúng bạn chơi `who`, vì test khác cũng có thể đang ở trên map này. */
export const sees = (p: Page, who: string) => p.evaluate((who) => [...(window as unknown as { __phimond: { world: World } }).__phimond.world.session.others.value.actors.values()].filter((a) => a.name === who).map((a) => `${a.name}@${a.x},${a.y}`), who);

/** Đăng ký, tạo nhân vật, nhận linh thú và ra Bìa Rừng. Trả tên đăng nhập. */
export async function enter(p: Page, name: string, gender: 'male' | 'female'): Promise<string> {
  const user = `lv30${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
  await p.addInitScript(() => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' })));
  await p.goto('/');
  await p.getByTestId('username').fill(user);
  await p.getByTestId('password').fill(PASS);
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  await p.getByTestId('slot-1').click({ timeout: 20_000 });
  const pick = p.getByTestId(`gender-${gender}`);
  await expect(pick.or(p.getByTestId('hud-status'))).toBeVisible({ timeout: 30_000 });
  if (await pick.count()) {
    await pick.click();
    await p.getByTestId('char-name').fill(name);
    await p.getByTestId('char-create').click();
  }
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 30_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 40_000 });
  // Triệu Linh Điện là chỗ riêng: ở đây chưa ai thấy ai. Chọn linh thú xong thì ra rừng chung.
  expect(await p.evaluate(() => (window as unknown as { __phimond: { world: World } }).__phimond.world.session.others.value.actors.size)).toBe(0);
  await p.evaluate(() => (window as unknown as { __phimond: { world: World } }).__phimond.world.act({ kind: 'pedestal', index: 1 }));
  await p.getByTestId('starter-confirm').click({ timeout: 20_000 });
  await expect.poll(async () => (await cell(p)).map, { timeout: 30_000 }).toBe('emerald_forest_main_woods');
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 40_000 });
  return user;
}
