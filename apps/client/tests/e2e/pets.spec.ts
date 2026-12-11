import { expect, test, type Page } from '@playwright/test';

// P03 S01b — danh sách/chi tiết linh thú với server thật (devserver): kho N/30, thẻ đội hình, cất/vào đội,
// đổi tên bằng Thẻ Đặt Tên, thả có xác nhận. Linh thú + thẻ cấp qua thư (cổng dev GAME_DEV_GRANT_ADDR).

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;

type Gear = { id: string; slot: string; star: number; plus: number; pet_id: string };
type W = {
  __phimond: {
    world: { act(a: unknown): void; mover: { mapId: string; cell: { x: number; y: number }; settled: boolean } };
    session: { character: { value: { id: string; gold: number; map_id: string; active_pet_id: string; inventory: Record<string, number>; gear: Gear[]; pets: { id: string; retired?: boolean; attack: number; gear: null | { stats: Record<string, number>; pct_bp: Record<string, number> } }[] } } };
  };
};
const ch = (p: Page) => p.evaluate(() => (window as unknown as W).__phimond.session.character.value);
const pos = (p: Page) =>
  p.evaluate(() => {
    const m = (window as unknown as W).__phimond.world.mover;
    return { map: m.mapId, x: m.cell.x, y: m.cell.y, settled: m.settled };
  });
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as W).__phimond.world.act(a), a);

async function newPlayer(p: Page): Promise<void> {
  await p.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await p.goto('/');
  await p.getByTestId('username').fill(`ren${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  await p.getByTestId('slot-1').click({ timeout: 20_000 });
  await p.getByTestId('gender-male').click({ timeout: 20_000 });
  await p.getByTestId('char-name').fill('Thợ Săn');
  await p.getByTestId('char-create').click();
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(p, { kind: 'pedestal', index: 1 });
  await p.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect.poll(async () => (await ch(p)).map_id, { timeout: 15_000 }).toBe('emerald_forest_main_woods');
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
}

test('linh thú: kho, đội hình, đổi tên, thả', async ({ page, request }) => {
  test.setTimeout(120_000);
  await newPlayer(page);
  const id = (await ch(page)).id;
  await request.post(`${GRANT}/grant`, { data: { character_id: id, items: { rename_pet: 1 }, pets: [{ species_id: 'species_0017', level: 12 }, { species_id: 'species_0032', level: 5 }] } });
  await page.getByTestId('menu-open').click();
  await page.getByTestId('fan-mail').click();
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().click();
  await expect.poll(async () => (await ch(page)).pets.length).toBe(3);
  await page.getByTestId('overlay-close').click();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-pets').click();
  await expect(page.getByTestId('pet-storage')).toHaveText('Kho 3/30');
  const [starter, a, b] = (await ch(page)).pets;
  // Đội còn chỗ: con nhận qua thư vào thẳng đội. Cất một con về kho rồi đưa lại.
  await expect(page.getByTestId('party-list').locator('.pcard:not(.empty)')).toHaveCount(3);
  await expect(page.getByTestId('pet-store')).toHaveCount(0);
  await page.getByTestId(`party-remove-${b!.id}`).click();
  await expect(page.getByTestId('party-list').locator('.pcard.empty')).toHaveCount(1);
  await expect(page.getByTestId('pet-store').locator('.psrow')).toHaveCount(1);
  await page.getByTestId(`party-add-${b!.id}`).click();
  await expect(page.getByTestId('pet-store')).toHaveCount(0);
  // Đổi con ra trận bằng nút ▲.
  await page.getByTestId(`party-up-${a!.id}`).click();
  await expect(page.getByTestId(`party-card-${a!.id}`).locator('.party-role')).toHaveText('Ra trận');
  await expect.poll(async () => (await ch(page)).active_pet_id).toBe(a!.id);
  // Chi tiết: đổi tên (tiêu thẻ).
  await page.getByTestId(`pet-detail-${starter!.id}`).click();
  await expect(page.getByTestId('pet-role')).toHaveText('Dự bị');
  await page.getByTestId('pet-rename').click();
  await page.getByTestId('pet-rename-input').fill('Bé Hạt');
  await page.getByTestId('pet-rename-ok').click();
  await expect(page.locator('.dialog h2')).toHaveText('Bé Hạt');
  await expect.poll(async () => (await ch(page)).inventory['rename_pet'] ?? 0).toBe(0);
  await expect(page.getByTestId('pet-rename')).toBeDisabled();
  // Thả: phải cất về kho trước, rồi xác nhận.
  await expect(page.getByTestId('pet-release')).toBeDisabled();
  await page.getByTestId('pet-party-toggle').click();
  await expect(page.getByTestId('pet-role')).toHaveText('Trong kho');
  await page.getByTestId('pet-release').click();
  await expect(page.getByTestId('pet-release-confirm')).toContainText('Không lấy lại được');
  await page.getByTestId('pet-release-ok').click();
  await expect(page.getByTestId('pet-storage')).toHaveText('Kho 2/30');
  await expect(page.getByTestId(`pet-detail-${starter!.id}`)).toHaveCount(0);
});
