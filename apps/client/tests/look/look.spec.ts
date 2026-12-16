import { expect, test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';

// HDP R0 — MÁY CHỤP SO SÁNH CỐ ĐỊNH. Cùng map, cùng ô đứng, cùng giờ, cùng mức đồ họa → ảnh trước/sau của mọi
// thay đổi render đặt cạnh nhau được. Ẩn HUD (body.look-nohud) để chỉ so cảnh; một ảnh có HUD để xem tổng thể.
// Chạy: npx playwright test -c playwright.look.config.ts  (LOOK_TAG=before|after, LOOK_QUALITY=low,medium,high, LOOK_TIME=day|dusk|night)
// Ảnh: test-results/look/<tag>/<quality>-<time>-<shot>.png

const TAG = process.env.LOOK_TAG ?? 'now';
const OUT = process.env.LOOK_OUT ?? 'look-shots';
const CAM = process.env.LOOK_CAM ?? '';
const VP = process.env.LOOK_VIEWPORT ? `-${process.env.LOOK_VIEWPORT}` : '';
const TIME = (process.env.LOOK_TIME ?? 'day') as 'day' | 'dusk' | 'night';
const QUALITIES = (process.env.LOOK_QUALITY ?? 'low,medium,high').split(',') as ('low' | 'medium' | 'high')[];

type Pos = { map: string; x: number; y: number; settled: boolean };
const pos = (p: Page) =>
  p.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { mover: { mapId: string; cell: { x: number; y: number }; settled: boolean } } } }).__phimond.world;
    return { map: w.mover.mapId, x: w.mover.cell.x, y: w.mover.cell.y, settled: w.mover.settled } as Pos;
  });
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as { __phimond: { world: { act(a: unknown): void } } }).__phimond.world.act(a), a);

async function walk(p: Page, cell: { x: number; y: number }, untilMap?: string): Promise<void> {
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
  await act(p, { kind: 'ground', cell });
  let last = '';
  let still = 0;
  for (let i = 0; i < 400; i++) {
    await p.waitForTimeout(200);
    if (await p.getByTestId('battle').count()) {
      if (await p.getByTestId('act-flee').count()) await p.getByTestId('act-flee').click().catch(() => undefined);
      await expect(p.getByTestId('battle')).toHaveCount(0, { timeout: 20_000 });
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
}

async function shot(p: Page, quality: string, name: string, hud = false): Promise<void> {
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 30_000 });
  await p.evaluate((h) => document.body.classList.toggle('look-nohud', !h), hud);
  // Đợi texture/hậu kỳ ổn định (SwiftShader chậm).
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/${TAG}/${quality}-${TIME}-${name}${hud ? '-hud' : ''}${VP}.png` });
}

for (const quality of QUALITIES) {
  test(`look ${quality}`, async ({ page }) => {
    test.setTimeout(420_000);
    await page.addInitScript(
      ([q, t, c, d]) => {
        localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: q, fps: 60, dpad: d, hud: 'full', time: t, sound: 0, music: 0 }));
        if (c) localStorage.setItem('phimond.cam', c);
        const st = document.createElement('style');
        st.textContent = 'body.look-nohud .hud, body.look-nohud .chat, body.look-nohud .label { visibility: hidden !important; }';
        document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
      },
      [quality, TIME, CAM, !!process.env.LOOK_VIEWPORT] as const,
    );
    const logs: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`.slice(0, 2000)); });
    page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
    await page.goto('/');
    await page.getByTestId('username').fill(`look${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
    await page.getByTestId('password').fill('matkhau-look-12345');
    await page.getByTestId('register').click();
    await page.getByTestId('terms').check();
    await page.getByTestId('register-submit').click();
    await page.getByTestId('slot-1').click({ timeout: 20_000 });
    await page.getByTestId('gender-male').click({ timeout: 20_000 });
    await page.getByTestId('char-name').fill('Lữ Khách');
    await page.getByTestId('char-create').click();
    await expect(page.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 30_000 });
    await shot(page, quality, '1-hall');
    await act(page, { kind: 'pedestal', index: 1 });
    await page.getByTestId('starter-confirm').click({ timeout: 15_000 });
    // LOOK_UI=1: chụp thẻ tên khu vực ngay khi vào map (HDP G2).
    if (process.env.LOOK_UI) {
      const ok = await page.getByTestId('area-card').waitFor({ timeout: 20_000 }).then(() => true, () => false);
      logs.unshift(`area-card: ${ok} ${await page.evaluate(() => { const e = document.querySelector('.area-card'); if (!e) return 'none'; const c = getComputedStyle(e); const out: string[] = []; let el: Element | null = document.elementFromPoint(640, e.getBoundingClientRect().top + 30); while (el) { out.push(`${el.tagName}.${(el as HTMLElement).className}`); el = el.parentElement; } return `${out.join('<')} :: ${e.parentElement?.className} :: ${c.opacity} ${c.zIndex} ${c.animationName} ${c.backgroundImage.slice(0, 60)} ${e.getBoundingClientRect().top}`; })}`);
      // Giữ khung hình thẻ ở lúc đã hiện rõ (máy chụp SwiftShader chậm hơn thời gian thẻ tồn tại).
      await page.evaluate(() => { document.body.classList.remove('look-nohud'); const c = document.querySelector('.area-card'); c?.getAnimations().forEach((a) => { a.pause(); a.currentTime = 1200; }); });
      await page.screenshot({ path: `${OUT}/${TAG}/${quality}-ui-0-areacard${VP}.png` });
    }
    await expect.poll(async () => (await pos(page)).map, { timeout: 20_000 }).toBe('emerald_forest_main_woods');
    await expect.poll(async () => (await pos(page)).settled, { timeout: 20_000 }).toBe(true);
    await shot(page, quality, '2-forest');
    await shot(page, quality, '2-forest', true);
    if (process.env.LOOK_UI) logs.unshift(`hud-goal: ${await page.evaluate(() => { const e = document.querySelector('.hud-goal'); if (!e) return 'none'; const c = getComputedStyle(e); return `${c.borderImageSource.slice(-40)} | ${c.borderImageSlice} | ${c.borderWidth} | ${c.backgroundImage.slice(0, 50)} | ${c.opacity} | ${e.className}`; })}`);
    // LOOK_UI=1: bảng và hộp thoại kiểu Octopath (HDP F/G).
    if (process.env.LOOK_UI) {
      const npc = await page.evaluate(() => {
        const w = (window as unknown as { __phimond: { world: { content: { npcsOn(id: string): { id: string; x: number; y: number }[] } } } }).__phimond.world;
        return w.content.npcsOn('emerald_forest_main_woods')[0]!;
      });
      await walk(page, { x: npc.x, y: npc.y + 1 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/${TAG}/${quality}-ui-1-prompt${VP}.png` });
      await act(page, { kind: 'npc', id: npc.id });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${TAG}/${quality}-ui-2-dialog-typing${VP}.png` });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/${TAG}/${quality}-ui-3-dialog${VP}.png` });
      await page.keyboard.press('Escape');
      for (const [i, page_] of (['root', 'quests', 'bag', 'pets'] as const).entries()) {
        await page.evaluate((pg) => {
          const ui = (window as unknown as { __phimond: { overlay?: { value: unknown } } }).__phimond.overlay;
          if (ui) ui.value = { kind: 'menu', page: pg };
        }, page_);
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${OUT}/${TAG}/${quality}-ui-${4 + i}-menu-${page_}${VP}.png` });
      }
    }
    // LOOK_BATTLE=1: vào một trận ở Bìa Rừng, chụp lúc chọn lệnh và giữa lúc phát đòn (thanh thứ tự, game feel).
    if (process.env.LOOK_BATTLE) {
      const spawn = await page.evaluate(() => {
        const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
        return w.content.map('emerald_forest_main_woods').wild_spawns[0]!.id;
      });
      for (let i = 0; i < 40 && !(await page.getByTestId('battle').count()); i++) {
        await act(page, { kind: 'spawn', id: spawn });
        await page.waitForTimeout(500);
      }
      await expect(page.getByTestId('battle')).toBeVisible({ timeout: 20_000 });
      // Đợi ảnh nền trận và atlas hai phe giải mã xong (SwiftShader chậm).
      await page.waitForFunction(() => [...document.querySelectorAll('.battle img')].every((i) => (i as HTMLImageElement).complete), null, { timeout: 15_000 }).catch(() => undefined);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/${TAG}/${quality}-battle-1-command${VP}.png` });
      if (process.env.LOOK_PROBE) {
        logs.unshift(await page.evaluate(() => {
          const out: string[] = [];
          let el: Element | null = document.elementFromPoint(150, 40);
          while (el) { out.push(`${el.tagName}.${(el as HTMLElement).className}`); el = el.parentElement; }
          return out.join(' < ');
        }));
      }
      await page.getByTestId('act-attack').click();
      if (await page.getByTestId('foe-target').count()) await page.getByTestId('foe-target').first().click();
      for (const ms of [450, 500, 600]) {
        await page.waitForTimeout(ms);
        await page.screenshot({ path: `${OUT}/${TAG}/${quality}-battle-2-play-${ms}${VP}.png` });
      }
    }
    // LOOK_FAST=1: chỉ chụp sảnh + rừng (lặp nhanh khi chỉnh render).
    if (process.env.LOOK_FAST) {
      writeFileSync(`${OUT}/${TAG}/${quality}-console.txt`, logs.join('\n'));
      return;
    }
    await walk(page, { x: 33, y: 6 }, 'emerald_forest_deep_woods');
    await walk(page, { x: 37, y: 5 }, 'city_palace_gate');
    await shot(page, quality, '3-gate');
    await walk(page, { x: 0, y: 6 }, 'city_square');
    await walk(page, { x: 15, y: 6 });
    await shot(page, quality, '4-square');
    await shot(page, quality, '4-square', true);
    writeFileSync(`${OUT}/${TAG}/${quality}-console.txt`, logs.join('\n'));
  });
}
