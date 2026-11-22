import { expect, test, type Page } from '@playwright/test';

// Căn Mạch Linh Viên với server thật (devserver, GAME_GARDEN_TIME_SCALE=12 trong playwright.config.ts: Bạc Hà chín
// sau 10 s thay vì 2 phút). Dùng móc __phimond (bản dev) để đọc trạng thái server.

type W = {
  __phimond: {
    world: { act(a: unknown): void; mover: { mapId: string; cell: { x: number; y: number }; settled: boolean } };
    session: { character: { value: { map_id: string; x: number; y: number; gold: number; garden: null | { inside: boolean; level: number; seeds: Record<string, number>; produce: Record<string, number>; cells: { crop: string }[] } } } };
  };
};
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as W).__phimond.world.act(a), a);

async function newPlayer(p: Page): Promise<void> {
  await p.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await p.goto('/');
  await p.getByTestId('username').fill(`vuon${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  await p.getByTestId('slot-1').click({ timeout: 20_000 });
  await p.getByTestId('gender-female').click({ timeout: 20_000 });
  await p.getByTestId('char-name').fill('Nhà Vườn');
  await p.getByTestId('char-create').click();
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(p, { kind: 'pedestal', index: 1 });
  await p.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect.poll(async () => (await ch(p)).map_id, { timeout: 15_000 }).toBe('emerald_forest_main_woods');
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
}

/** Chạm thân chậu (tầng, chỗ 1-based) theo bố cục cảnh vườn (rộng 1920, đáy tầng 1 ở y=430, tầng cách 330, chậu cách 165). */
async function tapPot(p: Page, tier: number, slot: number): Promise<void> {
  const box = (await p.locator('.garden-stage').boundingBox())!;
  const k = box.width / 1920;
  await p.mouse.click(box.x + (142 + (slot - 1) * 165 + 82.5) * k, box.y + (430 + (tier - 1) * 330 - 95) * k);
}

async function leaveToSquare(p: Page): Promise<void> {
  await p.getByTestId('garden-leave').click();
  await expect(p.getByTestId('garden')).toHaveCount(0, { timeout: 10_000 });
  await expect.poll(async () => {
    const c = await ch(p);
    return `${c.map_id}:${c.x},${c.y}`;
  }, { timeout: 15_000 }).toBe('city_square:15,6');
}

test('Menu → Linh Viên ở map bất kỳ, rời vườn về Quảng Trường', async ({ page }) => {
  await newPlayer(page);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
  const c = await ch(page);
  expect(c.garden?.inside).toBe(true);
  expect(c.garden?.seeds['cr-bac-ha']).toBe(5); // quà lần đầu
  expect(c.map_id).toBe('emerald_forest_main_woods'); // vị trí trên map giữ nguyên khi ở trong vườn
  // "Chăm vườn" khóa tới cấp vườn 5 (server test TestGardenTendWholeGarden lo phần luật).
  await expect(page.getByTestId('garden-tend')).toContainText('Cấp 5');
  // Bảng đơn hằng ngày: 3 đơn, chưa đủ hàng thì không giao được.
  await page.getByTestId('garden-orders').click();
  await expect(page.getByTestId('garden-orders-sheet')).toBeVisible();
  await expect(page.getByTestId('garden-order-3')).toBeVisible();
  await expect(page.getByTestId('garden-deliver-1')).toBeDisabled();
  await page.keyboard.press('Escape'); // đóng bảng, chưa rời vườn
  await expect(page.getByTestId('garden-orders-sheet')).toHaveCount(0);
  await expect(page.getByTestId('garden')).toBeVisible();
  await leaveToSquare(page);
});

test('vòng chơi: gieo → khát → tưới → chín → thu → bán', async ({ page }) => {
  test.setTimeout(90_000);
  await newPlayer(page);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1300); // chuyển cảnh rễ
  // Chưa có hạt "vừa dùng": chạm chậu trống mở túi hạt, gieo Bạc Hà.
  await tapPot(page, 1, 1);
  await page.getByTestId('seed-cr-bac-ha').getByText('Gieo').click();
  await expect.poll(async () => (await ch(page)).garden?.cells[0]?.crop).toBe('cr-bac-ha');
  // Từ giờ một chạm = gieo hạt vừa dùng.
  await tapPot(page, 1, 2);
  await expect.poll(async () => (await ch(page)).garden?.cells[1]?.crop).toBe('cr-bac-ha');
  // Tưới để cây lớn liên tục (bắt sâu nếu có), chạm lại tới khi thu hoạch xong cả hai chậu.
  await expect
    .poll(
      async () => {
        await tapPot(page, 1, 1);
        await page.waitForTimeout(300);
        await tapPot(page, 1, 2);
        const g = (await ch(page)).garden!;
        return (g.produce['cr-bac-ha'] ?? 0) > 0 && !g.cells[0]!.crop;
      },
      { timeout: 60_000, intervals: [1500] },
    )
    .toBe(true);
  await expect(page.getByTestId('garden-level')).toBeVisible();
  // Kho: Bạc Hà đang được đơn hàng cần nên "Bán phần dư" chừa lại; bán cả hàng giữ cho đơn để lấy vàng.
  const gold = (await ch(page)).gold;
  await page.getByTestId('garden-store').click();
  await expect(page.getByTestId('garden-sell-all')).toContainText('chừa hàng cho đơn');
  await page.getByTestId('garden-sell-everything').click();
  await expect.poll(async () => (await ch(page)).gold).toBeGreaterThan(gold);
  expect(Object.keys((await ch(page)).garden!.produce)).toHaveLength(0);
  await page.getByTestId('garden-store').click();
  await leaveToSquare(page);
});

test('giếng ở Điền Trang: đứng kề, bấm Chọn để xuống vườn', async ({ page }) => {
  test.setTimeout(90_000);
  await newPlayer(page);
  // Vào vườn bằng Menu rồi rời để về Quảng Trường, dùng trụ đá sang Điền Trang.
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
  await leaveToSquare(page);
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(page, { kind: 'pillar' });
  await page.getByTestId('travel-city_farm').click({ timeout: 20_000 });
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 15_000 }).toBe('city_farm');
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  // Chạm vào giếng (21,5): nhân vật tự đi tới cạnh giếng rồi xuống vườn.
  await act(page, { kind: 'ground', cell: { x: 21, y: 5 } });
  await expect(page.getByTestId('garden')).toBeVisible({ timeout: 30_000 });
  expect((await ch(page)).garden?.inside).toBe(true);
  await leaveToSquare(page);
});
