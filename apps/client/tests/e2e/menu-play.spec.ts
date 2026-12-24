import { expect, test, type Page } from '@playwright/test';

// Chơi thử các màn quản lý như người chơi khó tính, với server thật (devserver). Mỗi kiểm tra ứng với một lỗi
// đã tìm ra ngày 2026-12-22; xem .ai/plan/phases/UXR-ui-refresh/UXR-menu-refactor-20261222.md.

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
  await expect(p.getByTestId('starter-reveal')).toHaveCount(1);
  await expect(p.getByTestId('starter-reveal')).toHaveCount(0, { timeout: 10_000 });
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


const VPS = [
  ['desktop', 1280, 720],
  ['ngang', 844, 390],
  ['doc', 390, 844],
] as const;
const shots = async (p: Page, name: string) => {
  for (const [k, width, height] of VPS) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `test-results/menu-play/${name}-${k}.png` });
  }
  await p.setViewportSize({ width: 1280, height: 720 });
};
/** Thông báo phải nhìn thấy thật: không bị ẩn, nằm trên cùng, trong màn. */
const seen = async (p: Page, text: RegExp) => {
  const t = p.locator('.toast').filter({ hasText: text }).first();
  await expect(t).toBeVisible();
  const ok = await t.evaluate((e) => {
    const r = e.getBoundingClientRect();
    // .toasts không nhận chuột: bật tạm để hỏi trình duyệt phần tử nào đang ở trên cùng.
    (e as HTMLElement).style.pointerEvents = 'auto';
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    (e as HTMLElement).style.pointerEvents = '';
    return top === e && r.left >= 0 && r.right <= innerWidth && r.top >= 0;
  });
  expect(ok, `thông báo ${text} bị che hoặc ra ngoài màn`).toBe(true);
};
const overlays = (p: Page) => p.getByTestId('overlay').count();
const focused = (p: Page) => p.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid ?? '');

test('màn quản lý: hòm thư có quà, phản hồi, phím mũi tên không tự làm, lùi đúng màn', async ({ page, request }) => {
  test.setTimeout(360_000);
  page.setDefaultTimeout(12_000);
  await newPlayer(page);
  const id = (await ch(page)).id;

  // Màn trống: không được khoe "bộ tốt nhất" khi chưa mặc gì.
  await page.keyboard.press('KeyU');
  await expect(page.getByTestId('gear-best')).toHaveText('Chưa có đồ để mặc');
  await shots(page, '01-trang-bi-trong');
  await page.keyboard.press('KeyU');
  // Mở túi một lần để mốc "đã xem" là túi lúc đầu.
  await page.keyboard.press('KeyI');
  await expect(page.getByTestId('bag-grid')).toBeVisible();
  await page.keyboard.press('KeyI');

  const many = { capture_seal: 3, potion: 20, potion_mid: 5, ether: 3, revive: 2, ore_1: 30, hide_1: 30, essence_1: 30, enh_1: 60, enhance_guard: 2, teleport_scroll: 4, bag_slots_8: 2, ore_2: 3, hide_2: 3, essence_2: 3, enh_2: 5 };
  expect((await request.post(`${GRANT}/grant`, { data: { character_id: id, gold: 30000, items: many } })).ok()).toBeTruthy();
  expect((await request.post(`${GRANT}/grant`, { data: { character_id: id, gold: 0, items: { potion: 1 } } })).ok()).toBeTruthy();

  // Hòm thư có quà: chữ không gãy từng từ, số vàng một dòng, nút Nhận nằm gọn trong màn và không đè quà.
  await page.keyboard.press('KeyM');
  await page.getByTestId('menu-mail').click();
  await page.locator('[data-testid^="mail-devgrant"]').filter({ hasText: '17 phần quà' }).click();
  for (const [k, width, height] of VPS) {
    await page.setViewportSize({ width, height });
    const bad = await page.evaluate(() => {
      const out: string[] = [];
      const lines = (e: Element) => { const r = document.createRange(); const t = [...e.childNodes].find((n) => n.nodeType === 3); if (!t) return 1; r.selectNodeContents(t); return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size; };
      for (const e of document.querySelectorAll('.s-mail .rn, .s-mail .m-title, .s-mail dd')) if (lines(e) > 1) out.push(`xuống dòng: ${e.textContent}`);
      const b = document.querySelector('[data-testid^="mail-claim-devgrant"]')!.getBoundingClientRect();
      if (b.bottom > innerHeight || b.right > innerWidth || b.left < 0) out.push('nút Nhận ngoài màn');
      if (document.querySelector('.s-mail .d-scroll')!.getBoundingClientRect().bottom > b.top + 1) out.push('quà nằm dưới nút Nhận');
      return out;
    });
    expect(bad, k).toEqual([]);
  }
  await shots(page, '02-hom-thu');
  await page.locator('[data-testid^="mail-claim-devgrant"]').click();
  await seen(page, /Đã nhận thư/);
  await shots(page, '03-nhan-thu');
  await page.getByTestId(/^mail-claim-/).click();
  await expect.poll(async () => (await ch(page)).inventory.potion ?? 0).toBeGreaterThanOrEqual(21);
  await expect(page.getByTestId('mail-list')).toContainText('Đã nhận gần đây');
  // Esc lùi về menu, Esc nữa mới đóng; nút lùi trên màn làm y như vậy.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('root-bag')).toBeVisible();
  await page.getByTestId('root-bag').click();
  await expect(page.getByTestId('bag-fresh')).toBeVisible();
  await expect(page.locator('.newdot')).toHaveCount(0);
  await shots(page, '04-tui');
  await page.getByTestId('overlay-back').click();
  await expect(page.getByTestId('root-bag')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await overlays(page)).toBe(0);
  // Đang gõ trong ô nhập: Esc rời ô, Esc nữa rời màn.
  await page.keyboard.press('KeyM');
  await page.getByTestId('menu-settings-root').click();
  await page.locator('.set-row input.input').first().click();
  await page.keyboard.type('uipj');
  await page.keyboard.press('Escape');
  expect(await overlays(page)).toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('root-bag')).toBeVisible();
  await page.keyboard.press('Escape');

  await walk(page, { x: 33, y: 6 }, 'emerald_forest_deep_woods');
  await walk(page, { x: 37, y: 5 }, 'city_palace_gate');
  await walk(page, { x: 25, y: 6 }, 'city_market');

  // Phù Truyền Tống bằng bàn phím: lướt mũi tên khắp danh sách nơi đến không mất phù; Esc đóng danh sách, không đóng túi.
  await page.keyboard.press('KeyI');
  await page.getByTestId('bag-teleport_scroll').click();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('teleport-places')).toBeVisible();
  await expect.poll(() => focused(page)).toMatch(/^teleport-/);
  await shots(page, '05-noi-den');
  for (const k of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp']) await page.keyboard.press(k);
  await page.waitForTimeout(700);
  expect((await ch(page)).inventory.teleport_scroll).toBe(4);
  expect((await ch(page)).map_id).toBe('city_market');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('teleport-places')).toHaveCount(0);
  await expect(page.getByTestId('bag-grid')).toBeVisible();
  // Dùng đồ có phản hồi; server từ chối cũng thấy lý do.
  await page.getByTestId('bag-bag_slots_8').click();
  await page.getByTestId('use-bag_slots_8').click();
  await seen(page, /./);
  await shots(page, '06-dung-do');
  await page.evaluate(() => (window as unknown as { __phimond: { world: { intent(o: string, d: unknown): unknown } } }).__phimond.world.intent('item.use', { item_id: 'gift_box' }));
  await seen(page, /Không/);
  await page.keyboard.press('Escape');
  expect(await overlays(page)).toBe(0);

  // Thợ Rèn: rèn có báo, cường hoá báo tại chỗ đúng với cấp thật, kể cả khi trượt/tụt.
  await openSmith(page);
  for (const s of ['ring', 'weapon']) {
    await page.getByTestId(`forge-slot-${s}`).click();
    await page.getByTestId('forge-do').click();
    await seen(page, /Rèn thành công/);
    await page.waitForTimeout(300);
  }
  await shots(page, '07-ren');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator('.scr .s-head h2').evaluate((h) => h.scrollWidth <= h.clientWidth + 1), 'tên Thợ Rèn bị cắt').toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });
  const w = (await ch(page)).gear.find((g) => g.slot === 'weapon')!;
  const ring = (await ch(page)).gear.find((g) => g.slot === 'ring')!;
  await page.getByTestId('forge-mode-enhance').click();
  await page.getByTestId(`enh-pick-${w.id}`).click();
  const kinds = new Set<string>();
  let plus = 0;
  for (let i = 0; i < 26 && !(kinds.has('drop') && kinds.has('success')); i++) {
    if (await page.getByTestId('enh-do').isDisabled()) break;
    const rev = (await page.evaluate(() => (window as unknown as W).__phimond.session.character.value as unknown as { revision: number })).revision;
    await page.getByTestId('enh-do').click();
    await expect.poll(async () => ((await ch(page)) as unknown as { revision: number }).revision).toBeGreaterThan(rev);
    const now = (await ch(page)).gear.find((g) => g.id === w.id)!.plus;
    const kind = now > plus ? 'success' : now < plus ? 'drop' : 'fail';
    await expect(page.getByTestId('enh-result')).toHaveClass(new RegExp(kind));
    await expect(page.getByTestId('enh-result')).toContainText(`+${now}`);
    if (!kinds.has(kind)) await shots(page, `08-cuong-hoa-${kind}`);
    kinds.add(kind);
    plus = now;
  }
  expect(kinds.has('success')).toBe(true);
  await page.getByTestId(`enh-pick-${ring.id}`).click();
  await expect(page.getByTestId('enh-result')).toHaveCount(0);
  await page.getByTestId('shop-mode-buy').click();
  await page.locator('[data-testid^="buy-"][data-primary]').click();
  await seen(page, /Nhận/);
  await shots(page, '09-mua');
  await page.getByTestId('shop-mode-sell').click();
  await page.locator('[data-testid^="sell-"][data-primary]').click();
  await seen(page, /Bán/);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('npc-bottom')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await overlays(page)).toBe(0);

  // Túi: "Mặc cho linh thú" bằng phím — mũi tên không tự mặc, Enter mới mặc và có báo.
  await page.keyboard.press('KeyI');
  await page.getByTestId('bag-tab-gear').click();
  await page.getByTestId(`bag-gear-${ring.id}`).click();
  await expect(page.getByTestId(`bag-gear-${ring.id}`)).toContainText('Bạo kích');
  await page.keyboard.press('Enter');
  await expect.poll(() => focused(page)).toMatch(/^gear-wear-/);
  await shots(page, '10-mac-tu-tui');
  for (const k of ['ArrowDown', 'ArrowUp', 'ArrowUp']) await page.keyboard.press(k);
  await page.waitForTimeout(500);
  expect((await ch(page)).gear.find((g) => g.id === ring.id)?.pet_id ?? '').toBe('');
  await page.locator(`[data-testid^="gear-wear-${ring.id}-"]`).focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await ch(page)).gear.find((g) => g.id === ring.id)?.pet_id ?? '').not.toBe('');
  await seen(page, /mặc/);
  await page.keyboard.press('Escape');

  // Linh thú → chi tiết → ô đồ: lùi từng bước về đúng chỗ.
  const pet = (await ch(page)).active_pet_id;
  await page.keyboard.press('KeyM');
  await page.getByTestId('root-pets').click();
  await shots(page, '11-linh-thu');
  await page.getByTestId(`pet-detail-${pet}`).click();
  await shots(page, '12-chi-tiet');
  for (const [k, width, height] of VPS) {
    await page.setViewportSize({ width, height });
    const gap = await page.evaluate(() => {
      const r = document.createRange();
      r.selectNodeContents(document.querySelector('.dialog h2')!);
      const b = document.querySelector('.dialog .s-back')!.getBoundingClientRect();
      const t = r.getBoundingClientRect();
      return { x: t.left - b.right, y: Math.abs(t.top + t.height / 2 - b.top - b.height / 2) };
    });
    expect(gap.x, `${k}: nút lùi đè tiêu đề`).toBeGreaterThanOrEqual(-4);
    expect(gap.y, `${k}: nút lùi lệch dòng`).toBeLessThan(8);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByTestId('gear-slot-weapon').click();
  await page.getByTestId('gear-best').click();
  await seen(page, /mặc/);
  await shots(page, '13-trang-bi');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pet-detail-back')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('party-list')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('root-pets')).toBeVisible();
  await page.getByTestId('menu-crystal').click();
  await shots(page, '14-tinh-thach');
  for (const [k, width, height] of VPS) {
    await page.setViewportSize({ width, height });
    const cut = await page.evaluate(() => {
      const h = document.querySelector('.scr .s-head h2')!;
      const f = document.querySelector('.scr .s-foot')!.getBoundingClientRect();
      return [h.scrollWidth > h.clientWidth + 1 ? 'tiêu đề bị cắt' : '', f.height > 0 && f.bottom > innerHeight + 1 ? 'gợi ý phím ngoài màn' : ''].filter(Boolean);
    });
    expect(cut, k).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByTestId('overlay-close').click();
  expect(await overlays(page)).toBe(0);
});
