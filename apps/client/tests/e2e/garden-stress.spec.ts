import { expect, test, type Page } from '@playwright/test';

// Trạng thái căng của màn vườn (PLAN-v3 Task 8): hết vàng, không hạt, kho trống, bảng nào mở ra cũng nằm trong khung. Server thật (devserver).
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

const VIEWPORTS = [
  ['pc 1440×900', { width: 1440, height: 900 }],
  ['điện thoại ngang 844×390', { width: 844, height: 390 }],
  ['điện thoại dọc 390×844', { width: 390, height: 844 }],
] as const;

type Box = { x: number; y: number; width: number; height: number };
const inside = (b: Box, o: Box, eps = 1) => b.x >= o.x - eps && b.y >= o.y - eps && b.x + b.width <= o.x + o.width + eps && b.y + b.height <= o.y + o.height + eps;

/** Bảng đang mở phải nằm trọn trong khung và không tạo thanh cuộn ngang (trang hay chính bảng). */
async function expectFits(page: Page, testid: string, vp: { width: number; height: number }, shot: string): Promise<void> {
  const el = page.getByTestId(testid);
  await expect(el).toBeVisible({ timeout: 5_000 });
  await page.waitForTimeout(350); // chờ hoạt ảnh mở bảng
  const box = (await el.boundingBox())!;
  expect(inside(box, { x: 0, y: 0, width: vp.width, height: vp.height }), `${testid} ra ngoài khung: ${JSON.stringify(box)}`).toBe(true);
  // Đo phần nội dung (khung 9-slice có viền nhô ra vài px nên scrollWidth của chính khung không đáng tin).
  const over = await el.evaluate((n) => ({ el: ((n.querySelector('.garden-sheet-body') as HTMLElement | null) ?? (n as HTMLElement)).scrollWidth - ((n.querySelector('.garden-sheet-body') as HTMLElement | null) ?? (n as HTMLElement)).clientWidth, page: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  const who = over.el > 1 ? await el.evaluate((n) => [...n.querySelectorAll('*')].filter((c) => c.getBoundingClientRect().right > n.getBoundingClientRect().right + 1).slice(0, 4).map((c) => `${c.tagName}.${(c as HTMLElement).className}`)) : [];
  await page.screenshot({ path: test.info().outputPath(`${shot}-${vp.width}x${vp.height}.png`) });
  expect(over.el, `${testid} tràn ngang bởi ${who.join(', ')}`).toBeLessThanOrEqual(1);
  expect(over.page, 'trang tràn ngang').toBeLessThanOrEqual(1);
  await page.screenshot({ path: test.info().outputPath(`${shot}-${vp.width}x${vp.height}.png`) });
}

for (const [name, vp] of VIEWPORTS) {
  test(`trạng thái căng: ${name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(vp);
    await newPlayer(page);
    await page.getByTestId('menu-open').click();
    await page.getByTestId('menu-garden').click();
    await expect(page.getByTestId('garden')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.garden-loading')).toHaveCount(0, { timeout: 20_000 });

    // Kho trống, Sổ linh thảo, Bảng đơn, Đào sâu: mỗi bảng mở ra trọn trong khung.
    for (const [btn, sheet, shot] of [
      ['garden-store', 'garden-store-sheet', 'nha-kho-trong'],
      ['garden-book', 'garden-book-sheet', 'so-linh-thao'],
      ['garden-orders', 'garden-orders-sheet', 'bang-don'],
      ['garden-tiers', 'garden-tier-sheet', 'dao-sau-thieu'],
    ] as const) {
      await page.getByTestId(btn).click();
      await expectFits(page, sheet, vp, shot);
      await page.getByTestId(btn).click(); // bấm lại để đóng
      await expect(page.getByTestId(sheet)).toHaveCount(0);
    }

    // Hết vàng: mua hạt tới khi nút +10 khoá, ngăn kéo vẫn trọn khung và nút bị khoá thật sự.
    await page.getByTestId('garden-seeds').click();
    const drawer = page.getByTestId('garden-seed-sheet');
    await expect(drawer).toBeVisible();
    const plus10 = drawer.locator('.g-card-buy button').last();
    for (let i = 0; i < 14 && (await plus10.isEnabled()); i++) {
      await plus10.click();
      await page.waitForTimeout(120);
    }
    await expect.poll(async () => (await ch(page)).gold, { timeout: 10_000 }).toBeLessThan(10);
    await expect(plus10).toBeDisabled();
    await expectFits(page, 'garden-seed-sheet', vp, 'het-vang');
    await drawer.locator('button.primary').first().click();

    // Panel cây với nút Nâng chậu khoá: có chữ lý do, và panel vẫn trọn khung.
    const panel = page.getByTestId('garden-panel');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.g-why')).toContainText(/Nâng chậu cần cấp vườn|Còn thiếu/);
    await expectFits(page, 'garden-panel', vp, 'panel-khoa');
  });
}
