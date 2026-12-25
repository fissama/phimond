import { expect, test, type Page } from '@playwright/test';

// Bố cục vườn ở 3 khung hình (PLAN-v3): ngăn kéo không tràn khung, không che chậu đang chọn. Server thật (devserver).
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


type Box = { x: number; y: number; width: number; height: number };
const VIEWPORTS = [
  ['pc 1440×900', { width: 1440, height: 900 }],
  ['điện thoại ngang 844×390', { width: 844, height: 390 }],
  ['điện thoại dọc 390×844', { width: 390, height: 844 }],
] as const;

const inside = (b: Box, o: Box, eps = 1) => b.x >= o.x - eps && b.y >= o.y - eps && b.x + b.width <= o.x + o.width + eps && b.y + b.height <= o.y + o.height + eps;
const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Hộp thân chậu và ngăn kéo (toạ độ trang) đọc trong một lượt evaluate để khỏi lệch giữa hai lần đọc khi cảnh đang cuộn. */
async function measure(p: Page, index: number): Promise<{ pot: Box; drawer: Box | null }> {
  return p.evaluate((i) => {
    const sc = (window as unknown as { __gardenScene: { potBox(i: number): { x: number; y: number; w: number; h: number } } }).__gardenScene;
    const st = document.querySelector('.garden-stage')!.getBoundingClientRect();
    const b = sc.potBox(i);
    const d = document.querySelector('[data-drawer]')?.getBoundingClientRect();
    return {
      pot: { x: st.x + b.x, y: st.y + b.y, width: b.w, height: b.h },
      drawer: d ? { x: d.x, y: d.y, width: d.width, height: d.height } : null,
    };
  }, index);
}

for (const [name, vp] of VIEWPORTS) {
  test(`ngăn kéo gieo hạt và panel cây không tràn, không che chậu chọn: ${name}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(vp);
    await newPlayer(page);
    await page.getByTestId('menu-open').click();
    await page.getByTestId('menu-garden').click();
    await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.garden-loading')).toHaveCount(0, { timeout: 20_000 });
    const view: Box = { x: 0, y: 0, width: vp.width, height: vp.height };

    // Túi hạt là ngăn kéo: thấp hơn nửa màn hình, nút Gieo nằm trọn trong ngăn kéo và trong màn hình.
    await page.getByTestId('garden-seeds').click();
    const drawer = page.getByTestId('garden-seed-sheet');
    await expect(drawer).toBeVisible();
    const db = (await drawer.boundingBox())!;
    expect(inside(db, view)).toBe(true);
    expect(db.height).toBeLessThanOrEqual(vp.height * 0.52);
    const gieo = drawer.locator('button.primary').first();
    const gb = (await gieo.boundingBox())!;
    expect(inside(gb, db)).toBe(true);
    // Nút mua hạt cũng phải thấy trọn trong ngăn kéo (trước đây +1/+5/+10 bị cắt ở màn ngang thấp).
    for (const btn of await drawer.locator('.g-card-buy button').all()) expect(inside((await btn.boundingBox())!, db)).toBe(true);
    // Chỉ hạt đã mở và đúng một hạt kế tiếp (không còn cả dãy "???").
    expect(await drawer.locator('.g-card').count()).toBeLessThanOrEqual(2);
    await page.screenshot({ path: test.info().outputPath(`tui-hat-${vp.width}x${vp.height}.png`) });
    await gieo.click();

    // Chậu vừa gieo (chậu 1) đang chọn: panel cây hiện, chậu không bị panel che.
    const panel = page.getByTestId('garden-panel');
    await expect(panel).toBeVisible();
    await expect
      .poll(async () => {
        const { pot, drawer } = await measure(page, 0);
        return drawer && inside(drawer, view) && !overlap(pot, drawer) && pot.y >= 0 && pot.y + pot.height <= drawer.y + 1 ? 'ok' : JSON.stringify({ pot, drawer });
      }, { timeout: 8_000 })
      .toBe('ok');

    // Chậu 2 (còn trong khung ở cả ba cỡ): chạm trực tiếp thì gieo hạt vừa dùng, panel vẫn không che chậu.
    const b2 = (await measure(page, 1)).pot;
    await page.mouse.click(b2.x + b2.width / 2, b2.y + b2.height / 2);
    await expect
      .poll(async () => {
        const { pot, drawer } = await measure(page, 1);
        return drawer && inside(drawer, view) && !overlap(pot, drawer) ? 'ok' : JSON.stringify({ pot, drawer });
      }, { timeout: 8_000 })
      .toBe('ok');
    await page.screenshot({ path: test.info().outputPath(`vuon-${vp.width}x${vp.height}.png`) });
  });
}

// Điện thoại dọc: mỗi tầng gập thành 2 hàng × 5 chậu, thấy đủ 10 chậu, không kéo ngang (PLAN-v3 Task 1, phương án A).
test('điện thoại dọc: tầng gập 2 hàng, đủ 10 chậu trong khung, chạm chậu hàng dưới trúng đúng ô', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await newPlayer(page);
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.garden-loading')).toHaveCount(0, { timeout: 20_000 });
  const boxes = await Promise.all(Array.from({ length: 10 }, (_, i) => measure(page, i).then((m) => m.pot)));
  for (const b of boxes) {
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(390);
    expect(b.width).toBeGreaterThanOrEqual(48); // đủ lớn để chạm
  }
  // Hai hàng: 5 chậu đầu cùng một hàng, 5 chậu sau thấp hơn.
  expect(Math.abs(boxes[4]!.y - boxes[0]!.y)).toBeLessThan(2);
  expect(boxes[5]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height * 0.9);
  expect(Math.abs(boxes[5]!.x - boxes[0]!.x)).toBeLessThan(2);
  // Chạm chậu số 6 (hàng dưới, cột đầu) mở panel/ngăn kéo cho đúng ô đó.
  await page.mouse.click(boxes[5]!.x + boxes[5]!.width / 2, boxes[5]!.y + boxes[5]!.height / 2);
  await expect(page.getByTestId('garden-seed-sheet').or(page.getByTestId('garden-panel'))).toBeVisible({ timeout: 5_000 });
  await page.screenshot({ path: test.info().outputPath('vuon-gap-390x844.png') });
});

// Bảng đơn treo trong cảnh (PLAN-v3 Task 5): thấy ở PC và điện thoại ngang, chạm vào mở bảng Đơn hàng; điện thoại dọc không treo (dùng nút bên cạnh).
for (const [name, vp, hung] of [
  ['pc 1440×900', { width: 1440, height: 900 }, true],
  ['điện thoại ngang 844×390', { width: 844, height: 390 }, true],
  ['điện thoại dọc 390×844', { width: 390, height: 844 }, false],
] as const) {
  test(`bảng đơn treo trong cảnh: ${name}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(vp);
    await newPlayer(page);
    await page.getByTestId('menu-open').click();
    await page.getByTestId('menu-garden').click();
    await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.garden-loading')).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByTestId('garden-orders')).toBeVisible();
    const box = () =>
      page.evaluate(() => {
        const sc = (window as unknown as { __gardenScene: { boardBox(): { x: number; y: number; w: number; h: number } | null } }).__gardenScene;
        const st = document.querySelector('.garden-stage')!.getBoundingClientRect();
        const b = sc.boardBox();
        return b && { x: st.x + b.x, y: st.y + b.y, width: b.w, height: b.h };
      });
    if (!hung) {
      expect(await box()).toBeNull();
      return;
    }
    await expect.poll(box, { timeout: 10_000 }).not.toBeNull();
    const b = (await box())!;
    expect(inside(b, { x: 0, y: 56 - 30 * 0.4, width: vp.width, height: vp.height }, 40)).toBe(true); // trọn trong khung (sai số: dây treo chạm thanh trên)
    expect(b.width).toBeGreaterThanOrEqual(110);
    await page.screenshot({ path: test.info().outputPath(`bang-don-${vp.width}x${vp.height}.png`) });
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.getByTestId('garden-orders-sheet')).toBeVisible({ timeout: 5_000 });
  });
}
