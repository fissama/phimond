import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// Vùng Lv25–60 và tháp với server thật: trụ đá → Đảo Ác Mộng; Hải Tặc Hào → Cổng U Lâu → tầng 1 → tầng 2, bia khoá theo quái gác, trận trên tầng.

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
  await page.getByTestId('username').fill(`lv70${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await page.getByTestId('password').fill('matkhau-e2e-12345');
  await page.getByTestId('register').click();
  await page.getByTestId('terms').check();
  await page.getByTestId('register-submit').click();
  await page.getByTestId('slot-1').click({ timeout: 20_000 });
  await page.getByTestId('gender-male').click({ timeout: 20_000 });
  await page.getByTestId('char-name').fill('Leo Tháp');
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

async function toSquare(page: Page): Promise<void> {
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-garden').click();
  await page.getByTestId('garden-leave').click({ timeout: 20_000 });
  await arrive(page, 'city_square');
}
async function walk(page: Page, x: number, y: number, map: string): Promise<void> {
  await go(page, { kind: 'ground', cell: { x, y } });
  await arrive(page, map);
}

test('Đảo Ác Mộng rồi tháp Lâu Đài Ma: trụ, cổng hai chiều, tầng, bia khoá, trận', async ({ page, request }) => {
  test.setTimeout(420_000);
  await newPlayer(page);
  await gift(page, request, { pets: [{ species_id: 'species_0071', level: 60 }] });
  await toSquare(page);
  await go(page, { kind: 'pillar' });
  await page.getByTestId('travel-nightmare_island_east_magic_island').click({ timeout: 30_000 });
  await arrive(page, 'nightmare_island_east_magic_island');
  await shot(page, 'hi-1-nightmare');
  await walk(page, 2, 6, 'nightmare_island_survivor_camp');
  await expect(page.getByTestId('battle')).toHaveCount(0);
  await walk(page, 33, 6, 'nightmare_island_east_magic_island');
  await walk(page, 33, 6, 'city_square');

  await go(page, { kind: 'pillar' });
  await page.getByTestId('travel-middle_corridor_main_hall').click({ timeout: 30_000 });
  await arrive(page, 'middle_corridor_main_hall');
  await shot(page, 'hi-2-ship');
  await go(page, { kind: 'pillar' });
  await expect(page.getByTestId('travel-tower_region_main_tower')).toBeDisabled({ timeout: 30_000 });
  await page.getByTestId('travel-ghost_castle_gate').click();
  await arrive(page, 'ghost_castle_gate');
  await shot(page, 'hi-3-gate');
  await go(page, { kind: 'pillar' });
  await expect(page.getByRole('heading', { name: 'Bia Hồi Quy' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Hạ quái gác tầng 9 để mở')).toBeVisible();
  await expect(page.getByTestId('travel-ghost_castle_deep_woods_f10')).toBeDisabled();
  await page.keyboard.press('Escape');
  await walk(page, 2, 6, 'ghost_castle_deep_woods_f01');
  await walk(page, 2, 6, 'ghost_castle_deep_woods_f02');
  await expect(page.getByTestId('battle')).toHaveCount(0);
  await shot(page, 'hi-4-floor2');
  await go(page, { kind: 'spawn', id: 'ghost_castle_deep_woods_f02:z1:0' });
  await expect(page.getByTestId('battle')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.battle img.bg, img.bg').first()).toHaveAttribute('src', /battle-bg-castle/);
  await shot(page, 'hi-5-battle');
});
