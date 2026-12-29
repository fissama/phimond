import { rmSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { cell, enter, PASS } from './duo.ts';
import { GATE_FILE } from '../../playwright.config.ts';

// Bảo trì trọn vòng với server thật: báo trước → tới giờ bị mời ra → không đăng nhập được → tài khoản thử vào kiểm →
// mở cửa thì người chơi tự về đúng chỗ cũ.
test.use({ baseURL: 'http://127.0.0.1:5186' });
test.describe.configure({ mode: 'serial' });

const put = (s: object) => writeFileSync(GATE_FILE, JSON.stringify(s));
const inMin = (m: number) => new Date(Date.now() + m * 60_000).toISOString();
/** Client hỏi trạng thái mỗi 20–60 giây; quay lại tab thì hỏi ngay. */
const wake = (p: Page) => p.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')));
const VIEWS = { may: [1280, 720], ngang: [844, 390], doc: [390, 844] } as const;
async function shots(p: Page, name: string): Promise<void> {
  if (!process.env.SHOT) return;
  for (const [k, [width, height]] of Object.entries(VIEWS)) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${process.env.SHOT}/${name}-${k}.png` });
  }
  await p.setViewportSize({ width: 1280, height: 720 });
}
async function login(p: Page, user: string): Promise<void> {
  await p.getByTestId('username').fill(user);
  await p.getByTestId('password').fill(PASS);
  await p.locator('form button[type=submit]').click();
}

test.beforeEach(async () => {
  rmSync(GATE_FILE, { force: true });
  await new Promise((r) => setTimeout(r, 1500)); // server đọc file mỗi giây; đợi cửa mở hẳn
});
test.afterAll(() => rmSync(GATE_FILE, { force: true }));

test('Báo trước, đóng cửa, thử bản mới rồi mở lại', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const user = await enter(page, 'Bảo Trì', 'male');
  const at = await cell(page);

  put({ state: 'soon', starts_at: inMin(8), ends_at: inMin(38), message: 'Cập nhật v9.9.9' });
  await expect(async () => {
    await wake(page);
    await expect(page.getByTestId('gate-bar')).toContainText('khoảng 30 phút', { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
  await expect(page.locator('.chat')).toContainText('Cập nhật v9.9.9');
  await shots(page, 'bao-truoc');
  await page.getByLabel('Ẩn thông báo').click();
  await expect(page.getByTestId('gate-bar')).toHaveCount(0);
  await page.waitForTimeout(1200); // server đọc file mỗi giây
  put({ state: 'soon', starts_at: inMin(0.75), ends_at: inMin(30) }); // qua mốc mới thì hiện lại dù đã ẩn
  await expect(async () => {
    await wake(page);
    await expect(page.getByTestId('gate-bar')).toHaveClass(/now/, { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
  await shots(page, 'phut-cuoi');

  // Tới giờ: không cần thêm lệnh nào.
  await expect(page.getByTestId('maintenance')).toBeVisible({ timeout: 70_000 });
  await shots(page, 'dong-cua');

  // Người khác mở trang: thấy màn bảo trì, không thấy lỗi.
  const other = await (await browser.newContext()).newPage();
  await other.goto('/');
  await expect(other.getByTestId('maintenance')).toBeVisible({ timeout: 20_000 });

  // Cửa thử: người thường bị từ chối, tài khoản thử vào được.
  const door = await (await browser.newContext()).newPage();
  // Máy test không có GPU: mức Thấp như mọi test khác, nếu không cảnh dựng quá lâu.
  await door.addInitScript(() => localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' })));
  await door.goto('/?thu');
  await login(door, user);
  await expect(door.getByText('Game đang bảo trì')).toBeVisible({ timeout: 15_000 });
  put({ state: 'closed', testers: [user] });
  await door.waitForTimeout(2000); // server đọc file mỗi giây
  await login(door, user);
  await door.getByTestId('slot-1').click({ timeout: 20_000 });
  await expect(door.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 60_000 });
  await expect(door.getByTestId('gate-bar')).toContainText('tài khoản thử');
  await door.context().close();
  await other.context().close();
  expect(at.map).toBe('emerald_forest_main_woods');
});

test('Mở cửa: tự tải lại và về đúng nhân vật', async ({ page }) => {
  test.setTimeout(180_000);
  await enter(page, 'Quay Lại', 'female');
  const at = await cell(page);
  put({ state: 'closed', message: 'Cập nhật' });
  await expect(page.getByTestId('maintenance')).toBeVisible({ timeout: 20_000 });
  await page.getByTestId('gate-check').click();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('maintenance')).toBeVisible();
  put({ state: 'open' });
  await page.waitForTimeout(1500);
  await page.getByTestId('gate-check').click();
  await expect(page.getByTestId('maintenance')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 40_000 });
  await expect(async () => { // vừa tải lại xong map có thể chưa dựng kịp
    const c = await cell(page);
    expect([c.map, c.x, c.y]).toEqual([at.map, at.x, at.y]);
  }).toPass({ timeout: 40_000 });
});

test('Web có bản mới: mời tải lại', async ({ page }) => {
  await page.route('**/version.json', (r) => r.fulfill({ json: { build: 'ban-moi' } }));
  await page.goto('/');
  await expect(page.getByTestId('gate-bar')).toContainText('Game có bản mới', { timeout: 20_000 });
  await shots(page, 'ban-moi');
});
