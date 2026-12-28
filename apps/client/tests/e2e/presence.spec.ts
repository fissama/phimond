import { expect, test, type Page } from '@playwright/test';

// P06-S01: hai người thật trên cùng một map nhìn thấy nhau. Server thứ hai của bộ e2e bật GAME_PRESENCE.
test.use({ baseURL: 'http://127.0.0.1:5187' });

type World = { mover: { mapId: string; cell: { x: number; y: number }; settled: boolean }; act(a: unknown): void; session: { others: { value: { actors: Map<string, { name: string; x: number; y: number }> } } } };
const cell = (p: Page) => p.evaluate(() => { const m = (window as unknown as { __phimond: { world: World } }).__phimond.world.mover; return { map: m.mapId, ...m.cell, settled: m.settled }; });
const go = (p: Page, x: number, y: number) => p.evaluate(([x, y]) => (window as unknown as { __phimond: { world: World } }).__phimond.world.act({ kind: 'ground', cell: { x, y } }), [x, y] as const);
const sees = (p: Page) => p.evaluate(() => [...(window as unknown as { __phimond: { world: World } }).__phimond.world.session.others.value.actors.values()].map((a) => `${a.name}@${a.x},${a.y}`));

async function enter(p: Page, name: string, gender: 'male' | 'female'): Promise<void> {
  await p.addInitScript(() => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' })));
  await p.goto('/');
  await p.getByTestId('username').fill(`lv30${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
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
  expect(await sees(p)).toEqual([]);
  await p.evaluate(() => (window as unknown as { __phimond: { world: World } }).__phimond.world.act({ kind: 'pedestal', index: 1 }));
  await p.getByTestId('starter-confirm').click({ timeout: 20_000 });
  await expect.poll(async () => (await cell(p)).map, { timeout: 30_000 }).toBe('emerald_forest_main_woods');
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 40_000 });
}

test('hai người cùng map thấy nhau đi lại, rồi thấy nhau rời đi', async ({ browser }) => {
  test.setTimeout(240_000);
  const [ca, cb] = [await browser.newContext(), await browser.newContext()];
  const [a, b] = [await ca.newPage(), await cb.newPage()];
  await enter(a, 'An Nhiên', 'female');
  await enter(b, 'Bình An', 'male');
  const pa = await cell(a);
  expect((await cell(b)).map).toBe(pa.map);
  await expect.poll(() => sees(a), { timeout: 15_000 }).toHaveLength(1);
  await expect(a.locator('.label-other')).toHaveCount(1);
  await go(b, pa.x + 3, pa.y);
  await expect.poll(async () => { const c = await cell(b); return c.settled && c.x === pa.x + 3; }, { timeout: 20_000 }).toBe(true);
  await expect.poll(async () => (await sees(a))[0], { timeout: 10_000 }).toContain(`@${pa.x + 3},${pa.y}`);
  await expect(a.locator('.label-other')).toBeVisible();
  if (process.env.SHOT) await a.waitForTimeout(1500), await a.screenshot({ path: `${process.env.SHOT}/p06-thay-nhau.png` });
  await cb.close();
  await expect.poll(() => sees(a), { timeout: 15_000 }).toHaveLength(0);
  await expect(a.locator('.label-other')).toHaveCount(0);
  await ca.close();
});
