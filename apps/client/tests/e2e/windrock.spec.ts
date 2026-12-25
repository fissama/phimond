import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// Mỏm Đá Gió (Lv20–25) với server thật: trụ đá → Cầu Thiên Thạch → qua cầu treo → Trại Phong Thạch → cửa hàng, cổng khóa cấp, trận.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;
type C = { id: string; map_id: string; x: number; y: number; level: number; pets: { id: string; level: number }[] };
type W = { __phimond: { world: { act(a: unknown): void }; session: { character: { value: C } } } };
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const go = (p: Page, a: unknown) => p.evaluate((x) => (window as unknown as W).__phimond.world.act(x), a);
const shot = async (p: Page, name: string) => {
  if (!process.env.SHOT) return;
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${process.env.SHOT}/${name}.png` });
};

async function newPlayer(page: Page): Promise<void> {
  await page.addInitScript((quality) => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality, fps: 60, dpad: true, hud: 'full', time: 'day' }));
  }, process.env.SHOT ? 'medium' : 'low');
  await page.goto('/');
  await page.getByTestId('username').fill(`lv20${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await page.getByTestId('password').fill('matkhau-e2e-12345');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await page.getByTestId('slot-1').click({ timeout: 20_000 });
  await page.getByTestId('gender-male').click({ timeout: 20_000 });
  await page.getByTestId('char-name').fill('Leo Núi');
  await page.getByTestId('char-create').click();
  await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await go(page, { kind: 'pedestal', index: 1 });
  await page.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await arrive(page, 'emerald_forest_main_woods');
}
async function arrive(page: Page, map: string): Promise<void> {
  await expect.poll(async () => (await ch(page)).map_id, { timeout: 40_000 }).toBe(map);
  await expect(page.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
}
async function gift(page: Page, request: APIRequestContext, what: object): Promise<void> {
  const res = await request.post(`${GRANT}/grant`, { data: { character_id: (await ch(page)).id, ...what } });
  expect(res.ok()).toBeTruthy();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('fan-mail').click();
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().click();
  await expect.poll(async () => (await ch(page)).pets.length).toBe(2);
  await page.getByTestId('overlay-close').click();
}

test('Mỏm Đá Gió: qua cầu tới trại, mua đồ, cổng khóa cấp, đánh quái', async ({ page, request }) => {
  test.setTimeout(480_000);
  await newPlayer(page);
  await gift(page, request, { pets: [{ species_id: 'species_0071', level: 25 }] });
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await page.getByTestId('garden-leave').click({ timeout: 20_000 });
  await arrive(page, 'city_square');
  await go(page, { kind: 'pillar' });
  await page.getByTestId('travel-windrock_mountain_stone_bridge').click({ timeout: 30_000 });
  await arrive(page, 'windrock_mountain_stone_bridge');
  await shot(page, 'wr-1-bridge');

  // Lối giữa map không quái: đi thẳng qua cầu mà không bị kéo vào trận.
  await go(page, { kind: 'ground', cell: { x: 18, y: 6 } });
  await expect.poll(async () => (await ch(page)).x, { timeout: 30_000 }).toBe(18);
  await shot(page, 'wr-2-on-bridge');
  await go(page, { kind: 'ground', cell: { x: 33, y: 6 } });
  await arrive(page, 'windrock_mountain_camp');
  await expect(page.getByTestId('battle')).toHaveCount(0);
  await shot(page, 'wr-3-camp');

  await go(page, { kind: 'npc', id: 'wind_iris' });
  await page.getByTestId('npc-role-shop').click({ timeout: 30_000 });
  await expect(page.getByText('Phù Nhất Tinh').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  // Nhân vật Lv20: Hẻm Gió Gào cần Lv21.
  await go(page, { kind: 'ground', cell: { x: 24, y: 6 } });
  await expect(page.getByText(/cấp 21/).first()).toBeVisible({ timeout: 30_000 });
  expect((await ch(page)).map_id).toBe('windrock_mountain_camp');

  await go(page, { kind: 'ground', cell: { x: 2, y: 6 } });
  await arrive(page, 'windrock_mountain_stone_bridge');
  await go(page, { kind: 'spawn', id: 'windrock_mountain_stone_bridge:z3:0' });
  await expect(page.getByTestId('battle')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.battle img.bg, img.bg').first()).toHaveAttribute('src', /battle-bg-windrock/);
  await shot(page, 'wr-4-battle');
});
