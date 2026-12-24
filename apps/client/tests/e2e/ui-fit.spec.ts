import { expect, test, type Locator, type Page } from '@playwright/test';

// Chỗ người chơi từng chê: nút chính bị khuất, thanh máu nằm dưới bảng lệnh, vườn màn dọc nhỏ xíu, chữ kỹ thuật lọt ra ngoài.
const VPS = [
  ['phone-land', 844, 390],
  ['phone', 390, 844],
  ['pc', 1280, 720],
] as const;
const rect = (l: Locator) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
const hit = (a: Awaited<ReturnType<typeof rect>>, b: Awaited<ReturnType<typeof rect>>) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
const act = (p: Page, a: unknown) => p.evaluate((x) => (window as any).__phimond.world.act(x), a);

for (const [name, width, height] of VPS)
  for (const part of ['trận', 'vườn'])
  test(`vừa màn (${part}): ${name} ${width}×${height}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: name !== 'pc', isMobile: name !== 'pc', baseURL: 'http://127.0.0.1:5188' });
    const p = await ctx.newPage();
    p.setDefaultTimeout(20_000);
    const inView = async (id: string) => {
      const l = p.getByTestId(id);
      await l.waitFor();
      const r = await rect(l);
      expect(r.t >= 0 && r.b <= height && r.l >= 0 && r.r <= width, `${id} nằm trọn trong màn`).toBe(true);
      expect(await l.evaluate((e) => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); }), `${id} không bị che`).toBe(true);
    };
    await p.goto('/');
    await p.getByTestId('username').fill(`f${Date.now().toString(36)}${width % 97}${part === 'vườn' ? 'v' : 't'}`);
    await p.getByTestId('password').fill('matkhau-e2e-12345');
    await p.getByTestId('register').click();
    await inView('register-submit');
    await p.getByTestId('terms').check();
    await p.getByTestId('register-submit').click();
    await p.getByTestId('slot-1').click();
    await p.getByTestId('gender-male').click();
    await p.getByTestId('char-name').fill('Tester');
    await inView('char-create');
    await p.getByTestId('char-create').click();
    await p.waitForFunction(() => !!(window as any).__phimond?.world?.mover);
    await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 25_000 });
    await p.waitForTimeout(1200);
    await act(p, { kind: 'pedestal', index: 1 });
    await inView('starter-confirm');
    await p.getByTestId('starter-confirm').click();
    await expect(p.getByTestId('hud-map')).toHaveText('Bìa Rừng Lục Bảo', { timeout: 20_000 }); // sau cảnh nhận linh thú ~2,6 giây
    // Thông báo không đè thẻ tên khu vực (cả hai chỉ hiện vài giây: đo trong cùng một nhịp).
    const over = await p
      .waitForFunction(() => {
        const [a, b] = ['.area-card', '.toast'].map((q) => document.querySelector(q)?.getBoundingClientRect());
        return a && b ? { hit: a.top < b.bottom - 1 && b.top < a.bottom - 1 } : null;
      }, undefined, { timeout: 5000 })
      .then((h) => h.jsonValue())
      .catch(() => null);
    if (over) expect(over.hit, 'thông báo đè thẻ tên khu vực').toBe(false);
    await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 25_000 });

    // Dịch vụ NPC: chữ cho người chơi, không có ghi chú thiết kế.
    await p.evaluate(() => ((window as any).__phimond.overlay.value = { kind: 'npc', npcId: 'bia_skill', line: 'Chào bạn' }));
    await p.getByTestId('npc-role-learn').click();
    expect(await p.getByTestId('learn-panel').innerText()).not.toMatch(/AoE|target|MAG|ATK|Tier|crit|damage/i);
    await inView('npc-close');
    await p.getByTestId('npc-close').click();
    if (part === 'vườn') {
    // Vườn: chậu đủ to để chạm.
    await p.getByTestId('menu-open').click();
    await p.getByTestId('menu-garden').click();
    await p.getByTestId('garden').waitFor();
    await p.waitForTimeout(1200);
    const px = await p.locator('.garden-canvas').evaluate((c) => c.clientHeight); // cảnh phủ hết chiều cao
    expect(px).toBeGreaterThan(height * 0.9);
    await inView('garden-gold');
      await ctx.close();
      return;
    }

    // Trận 3 đấu 3 (nhân bản đơn vị ở client chỉ để đo bố cục): không thanh máu nào nằm dưới bảng lệnh hay ngoài màn.
    await p.evaluate(() => { const w = (window as any).__phimond.world; void w.act({ kind: 'spawn', id: w.content.map('emerald_forest_main_woods').wild_spawns[0].id }); });
    await p.getByTestId('battle').waitFor({ timeout: 60_000 });
    await p.locator('.battle .cmds').waitFor();
    for (const n of [1, 3]) {
      await p.evaluate((n) => {
        const c = (window as any).__phimond.session.character;
        const b = c.value.battle;
        const one = (s: string) => b.units.find((u: any) => u.side === s);
        const many = (s: string) => Array.from({ length: n }, (_, i) => (i ? { ...one(s), id: `${s}-${i}` } : one(s)));
        c.value = { ...c.value, battle: { ...b, units: [...many('player'), ...many('enemy')] } };
      }, n);
      await p.waitForTimeout(400);
      const cmds = await rect(p.locator('.battle .cmds'));
      const bars = p.locator('.battle .unit-bars');
      expect(await bars.count()).toBe(n * 2);
      for (const b of await bars.all()) {
        const r = await rect(b);
        expect(hit(r, cmds), `thanh máu dưới bảng lệnh (${n} con mỗi bên)`).toBe(false);
        expect(r.l >= 0 && r.r <= width && r.b <= height, 'thanh máu trong màn').toBe(true);
      }
    }
    await ctx.close();
  });
