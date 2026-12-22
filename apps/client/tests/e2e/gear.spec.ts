import { expect, test, type Page } from '@playwright/test';

// P14 — trang bị pet với server thật (devserver). Đồ thử nghiệm được cấp qua thư (cổng dev GAME_DEV_GRANT_ADDR,
// xem playwright.config.ts); người chơi nhận thư, đi bộ từ Bìa Rừng sang Thương Phố gặp
// Thợ Rèn Gorun: rèn, cường hoá, phân giải; rồi mặc đồ cho linh thú ở chi tiết linh thú và ở túi.

const GRANT = `http://127.0.0.1:${process.env.PHIMOND_GRANT_PORT ?? 8096}`;

type Gear = { id: string; slot: string; star: number; plus: number; pet_id: string };
type W = {
  __phimond: {
    world: { act(a: unknown): void; mover: { mapId: string; cell: { x: number; y: number }; settled: boolean } };
    session: { character: { value: { id: string; gold: number; map_id: string; active_pet_id: string; inventory: Record<string, number>; gear: Gear[]; pets: { id: string; attack: number; gear: null | { stats: Record<string, number>; pct_bp: Record<string, number> } }[] } } };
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

/** Đi tới ô hoặc tới khi sang map khác; gặp quái thì chạy; đứng yên thì ra lệnh lại. */
async function walk(p: Page, cell: { x: number; y: number }, untilMap?: string): Promise<void> {
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await act(p, { kind: 'ground', cell });
  let last = '';
  let still = 0;
  for (let i = 0; i < 300; i++) {
    await p.waitForTimeout(200);
    if (await p.getByTestId('battle').count()) {
      if (await p.getByTestId('act-flee').count()) await p.getByTestId('act-flee').click().catch(() => undefined);
      await expect(p.getByTestId('battle')).toHaveCount(0, { timeout: 15_000 });
      await act(p, { kind: 'ground', cell });
      continue;
    }
    const s = await pos(p);
    if (untilMap ? s.map === untilMap && s.settled : s.x === cell.x && s.y === cell.y && s.settled) return;
    const k = JSON.stringify(s);
    still = k === last ? still + 1 : 0;
    last = k;
    if (still >= 5 && s.settled) {
      still = 0;
      await act(p, { kind: 'ground', cell });
    }
  }
  throw new Error(`không tới được ${JSON.stringify(cell)} / ${untilMap}: ${JSON.stringify(await pos(p))}`);
}

async function openSmith(p: Page): Promise<void> {
  const end = Date.now() + 25_000;
  await act(p, { kind: 'npc', id: 'mk_smith' });
  while (Date.now() < end && !(await p.getByTestId('npc-role-forge').count())) {
    await p.waitForTimeout(400);
    if ((await pos(p)).settled && !(await p.getByTestId('npc-role-forge').count())) await act(p, { kind: 'npc', id: 'mk_smith' });
  }
  await expect(p.getByTestId('npc-name')).toHaveText('Thợ Rèn Gorun');
  await p.getByTestId('npc-role-forge').click();
  await expect(p.getByTestId('forge-panel')).toBeVisible();
}

const gearCount = async (p: Page) => (await ch(p)).gear.length;

test('Thợ Rèn: rèn, cường hoá, phân giải; mặc đồ ở chi tiết linh thú và ở túi', async ({ page, request }) => {
  test.setTimeout(240_000);
  await newPlayer(page);
  const id = (await ch(page)).id;
  const kit = { ore_1: 8, hide_1: 8, essence_1: 8, enh_1: 10 };
  const res = await request.post(`${GRANT}/grant`, { data: { character_id: id, gold: 5000, items: kit } });
  expect(res.ok()).toBeTruthy();

  // Nhận thư quà (Hòm thư ở menu).
  await page.getByTestId('menu-open').click();
  await page.getByTestId('fan-mail').click();
  await page.locator('[data-testid^="mail-claim-devgrant"]').first().click();
  await expect.poll(async () => (await ch(page)).inventory.ore_1 ?? 0).toBe(8);
  await page.getByTestId('overlay-close').click();
  // Đi bộ Bìa Rừng → Rừng Sâu → Hoàng Môn → Thương Phố (như smoke NPC).
  await walk(page, { x: 33, y: 6 }, 'emerald_forest_deep_woods');
  await walk(page, { x: 37, y: 5 }, 'city_palace_gate');
  await walk(page, { x: 25, y: 6 }, 'city_market');

  // Rèn Vuốt Đồng 1★ (vũ khí) rồi Nhẫn Đồng 1★.
  await openSmith(page);
  await expect(page.getByTestId('forge-name')).toHaveText('Vuốt Đồng');
  await expect(page.getByTestId('need-ore_1')).toHaveText(/có 8\s*2/);
  await page.getByTestId('forge-do').click();
  await expect.poll(() => gearCount(page)).toBe(1);
  await page.getByTestId('forge-slot-ring').click();
  await page.getByTestId('forge-do').click();
  await expect.poll(() => gearCount(page)).toBe(2);
  // 2★ thiếu nguyên liệu: nút bị khóa.
  await page.getByTestId('forge-star-2').click();
  await expect(page.getByTestId('forge-do')).toBeDisabled();

  // Cường hoá vũ khí +1..+3 (luôn thành công).
  const weapon = (await ch(page)).gear.find((g) => g.slot === 'weapon')!;
  await page.getByTestId('forge-mode-enhance').click();
  await page.getByTestId(`enh-pick-${weapon.id}`).click();
  for (let i = 1; i <= 3; i++) {
    await expect(page.getByTestId('enh-next')).toContainText(`+${i - 1} → +${i}`);
    await page.getByTestId('enh-do').click();
    await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === weapon.id)?.plus).toBe(i);
  }
  await expect(page.getByTestId(`gear-card-${weapon.id}`)).toContainText('Vuốt Đồng +3');

  // Rèn thêm một Giáp rồi phân giải nó: nhận lại 60% nguyên liệu (2 → 1 mỗi loại).
  await page.getByTestId('forge-mode-forge').click();
  await page.getByTestId('forge-slot-armor').click();
  await page.getByTestId('forge-do').click();
  await expect.poll(() => gearCount(page)).toBe(3);
  const armor = (await ch(page)).gear.find((g) => g.slot === 'armor')!;
  const oreBefore = (await ch(page)).inventory.ore_1 ?? 0;
  await page.getByTestId('forge-mode-salvage').click();
  await page.getByTestId(`salvage-pick-${armor.id}`).click();
  await page.getByTestId(`salvage-${armor.id}`).click();
  await page.getByTestId(`salvage-confirm-${armor.id}`).click();
  await expect.poll(() => gearCount(page)).toBe(2);
  expect((await ch(page)).inventory.ore_1).toBe(oreBefore + 1);
  await page.getByTestId('overlay-close').click();

  // Mặc vũ khí ở chi tiết linh thú: chỉ số Tấn công hiện phần cộng.
  const pet = (await ch(page)).active_pet_id;
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-pets').click();
  await page.getByTestId(`pet-detail-${pet}`).click();
  await page.getByTestId('gear-slot-weapon').click();
  await page.getByTestId(`gear-equip-${weapon.id}`).click();
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === weapon.id)?.pet_id).toBe(pet);
  const p = (await ch(page)).pets.find((x) => x.id === pet)!;
  // Vuốt Đồng +3 = +5,75% Tấn công/Phép (chỉ số nhỏ ở cấp thấp có thể làm tròn chưa đổi).
  expect(p.gear?.pct_bp.atk).toBe(575);
  expect(p.gear?.stats.atk ?? 0).toBeGreaterThanOrEqual(p.attack);
  await expect(page.getByTestId(`gear-slot-weapon`)).toContainText('+3');
  // Tháo rồi mặc lại.
  await page.getByTestId(`gear-unequip-${weapon.id}`).click();
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === weapon.id)?.pet_id ?? '').toBe('');
  await page.getByTestId(`gear-equip-${weapon.id}`).click();
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === weapon.id)?.pet_id).toBe(pet);

  // Nhẫn còn trong túi: tab Trang bị, Mặc cho… linh thú.
  const ring = (await ch(page)).gear.find((g) => g.slot === 'ring')!;
  await page.getByTestId('overlay-close').click();
  await page.getByTestId('menu-open').click();
  await page.getByTestId('menu-bag').click();
  await page.getByTestId('bag-tab-gear').click();
  await page.getByTestId(`bag-gear-${ring.id}`).click();
  await expect(page.getByTestId(`gear-card-${ring.id}`)).toContainText('Bạo kích +1%');
  await page.getByTestId(`gear-wear-${ring.id}`).click();
  await page.getByTestId(`gear-wear-${ring.id}-${pet}`).click();
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === ring.id)?.pet_id).toBe(pet);
  await expect(page.getByTestId('bag-tab-gear')).toBeVisible();

  // Chỉ dùng bàn phím: U mở màn Trang bị, tháo vũ khí bằng Enter, rồi "Mặc bộ tốt nhất" mặc lại.
  await page.keyboard.press('KeyU');
  await expect(page.getByTestId('gear-preview')).toBeVisible();
  const before = Number(await page.getByTestId('gear-preview').locator('dd').nth(4).textContent());
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === weapon.id)?.pet_id ?? '').toBe('');
  // Số xem trước đúng bằng số server trả sau khi mặc.
  const then = Number(await page.getByTestId('gear-preview').locator('.up dd.then').first().textContent());
  expect(then).toBe(before);
  await page.getByTestId('gear-best').click();
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === weapon.id)?.pet_id).toBe(pet);
  await expect(page.getByTestId('gear-best')).toBeDisabled();

  // Mọi cỡ màn: chỉ một dải vàng, 6 ô không bị nút che, chữ chỉ số không bị cắt hay bị nhãn "Đang mặc" đè.
  for (const [width, height] of [[1280, 720], [844, 390], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    for (const id of ['gear-slot-weapon', `gear-pick-${weapon.id}`]) {
      await page.getByTestId(id).click();
      await expect(page.locator('.s-equip .s-row.on')).toHaveCount(1);
      await expect(page.getByTestId(id)).toHaveClass(/ on/);
      const bad = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const out: string[] = [];
        const best = box(document.querySelector('[data-testid=gear-best]')!);
        for (const r of document.querySelectorAll('.e-slots .s-row')) if (box(r).bottom > best.top + 1) out.push(`ô bị nút che: ${r.textContent}`);
        for (const r of document.querySelectorAll('.e-picks .s-row')) {
          const tag = r.querySelector('.s-end');
          for (const t of r.querySelectorAll('.s-txt small span')) {
            const a = box(t);
            if (a.right > box(t.parentElement!).right + 1) out.push(`chữ bị cắt: ${t.textContent}`);
            const b = tag && box(tag);
            if (b && a.right > b.left && b.right > a.left && a.bottom > b.top + 2 && b.bottom > a.top + 2) out.push(`nhãn đè chữ: ${t.textContent}`);
          }
        }
        return out;
      });
      expect(bad, `${width}×${height} ${id}`).toEqual([]);
    }
  }
});
