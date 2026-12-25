import { expect, test, type Page } from '@playwright/test';

// P03 UXR-0 — CỔNG KIỂM GIAO DIỆN. Chụp mọi màn chính ở 3 cỡ màn (test-results/ui-gate/) và chặn lỗi:
//  1) phần tử tràn ngang khỏi màn, 2) chữ xuống dòng từng từ (bảng quá hẹp), 3) nút < 44 px trên điện thoại (chặt mặc định, UI_GATE_STRICT=0 để nới).
// Mọi màn mới/sửa trong P03 phải qua cổng này (P03-R07).
// E2E với server thật (devserver, dữ liệu trong bộ nhớ). Dùng móc __phimond (chỉ có ở bản dev) để ra lệnh
// đi tới ô/NPC như khi người chơi chạm vào cảnh, rồi kiểm trạng thái server qua HUD.

type Pos = { map: string; x: number; y: number; settled: boolean };
const pos = (p: Page) =>
  p.evaluate(() => {
    const w = (window as unknown as { __phimond: { world: { mover: { mapId: string; cell: { x: number; y: number }; settled: boolean } } } }).__phimond.world;
    return { map: w.mover.mapId, x: w.mover.cell.x, y: w.mover.cell.y, settled: w.mover.settled } as Pos;
  });
const act = (p: Page, a: unknown) => p.evaluate((a) => (window as unknown as { __phimond: { world: { act(a: unknown): void } } }).__phimond.world.act(a), a);

async function register(p: Page): Promise<void> {
  // Máy chạy test không có GPU (SwiftShader): hậu kỳ HD-2D làm khung hình rất thấp nên thời gian đi bộ lệch.
  // Mặc định mức Thấp cho test, trừ khi test tự đặt cài đặt (chỉ ghi khi chưa có).
  await p.addInitScript(() => {
    if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad: true, hud: 'full', time: 'day' }));
  });
  await p.goto('/');
  await p.getByTestId('username').fill(`e2e${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`);
  await p.getByTestId('password').fill('matkhau-e2e-12345');
  await p.getByTestId('register').click();
  await p.getByTestId('terms').check();
  await p.getByTestId('register-submit').click();
  // Tên dài tối đa (16 ký tự) để bắt chữ tràn khung HUD.
  await createCharacter(p, 'Hoàng Thiên Long', 'male');
}

/** Đăng ký xong: màn chọn nhân vật → ô 1 → tạo nhân vật → vào thế giới. */
async function createCharacter(p: Page, name: string, gender: 'male' | 'female', slot = 1): Promise<void> {
  await p.getByTestId(`slot-${slot}`).click({ timeout: 20_000 });
  await p.getByTestId(`gender-${gender}`).click({ timeout: 20_000 });
  await p.getByTestId('char-name').fill(name);
  await p.getByTestId('char-create').click();
  await expect(p.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 20_000 });
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
}

async function chooseStarter(p: Page, index = 1): Promise<void> {
  await act(p, { kind: 'pedestal', index });
  await p.getByTestId('starter-confirm').click({ timeout: 15_000 });
  await expect.poll(async () => (await pos(p)).map, { timeout: 15_000 }).toBe('emerald_forest_main_woods');
  // mapId đổi ngay khi bắt đầu tải map; lệnh đi ra lúc còn tải sẽ bị bỏ. Chờ tải xong và nhân vật đứng yên.
  await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(async () => (await pos(p)).settled, { timeout: 10_000 }).toBe(true);
}

/** Ra lệnh đi tới quái/NPC tới khi thấy `done` hiện. Lệnh có thể bị bỏ (map vừa tải, đường bị chặn tạm): đứng yên thì ra lệnh lại. */
async function actUntil(p: Page, a: unknown, done: ReturnType<Page['getByTestId']>, timeout = 20_000): Promise<void> {
  const end = Date.now() + timeout;
  await act(p, a);
  let last = '';
  let still = 0;
  while (Date.now() < end) {
    await p.waitForTimeout(250);
    if (await done.count()) return;
    const k = JSON.stringify(await pos(p));
    still = k === last ? still + 1 : 0;
    last = k;
    if (still >= 8 && (await pos(p)).settled && !(await done.count())) {
      still = 0;
      await act(p, a);
    }
  }
  await expect(done).toBeVisible({ timeout: 1_000 });
}



const VIEWPORTS = [
  { name: 'pc', width: 1280, height: 720, mobile: false },
  { name: 'tablet', width: 1024, height: 768, mobile: false },
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'phone-land', width: 844, height: 390, mobile: true },
];
// UXR-6 xong: kiểm vùng chạm chặt là mặc định; UI_GATE_STRICT=0 để nới khi dò lỗi.
const STRICT = process.env.UI_GATE_STRICT !== '0';

type Issue = { screen: string; kind: string; what: string };

/** Kiểm một màn: trả danh sách lỗi. Chỉ xét phần tử đang hiển thị. */
async function audit(p: Page, screen: string, mobile: boolean): Promise<Issue[]> {
  const found = await p.evaluate(({ mobile, strict }) => {
    const out: { kind: string; what: string }[] = [];
    const vw = innerWidth;
    const shown = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
    };
    const label = (el: Element) => ((el as HTMLElement).dataset.testid ?? el.textContent ?? el.className).toString().trim().replace(/\s+/g, ' ').slice(0, 40);
    // 1) tràn ngang khỏi màn
    for (const el of document.querySelectorAll(':is(.dialog, .scr) button, :is(.dialog, .scr) .bslot, :is(.dialog, .scr) h2, :is(.dialog, .scr) b, .battle button, .hud button')) {
      if (!shown(el)) continue;
      // Hàng nhóm và dải linh thú cuộn ngang được trên điện thoại dọc: phần cuộn khuất là chủ ý.
      if (el.closest('.s-tabs, .e-pets')) continue;
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.right > vw + 1) out.push({ kind: 'tràn ngang', what: label(el) });
    }
    // 2) chữ xuống dòng từng từ: đếm dòng chữ thật bằng Range (không dựa vào chiều cao phần tử có thể bị kéo giãn)
    for (const el of document.querySelectorAll('.dialog p, .dialog b, .dialog h2, .dialog .muted, .scr p, .scr b, .scr h2, .scr small, .battle b')) {
      if (!shown(el)) continue;
      const words = (el.textContent ?? '').trim().split(/\s+/).filter(Boolean).length;
      const range = document.createRange();
      range.selectNodeContents(el);
      const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size;
      if (words >= 3 && lines >= 3 && lines >= words * 0.7) out.push({ kind: 'chữ một từ/dòng', what: label(el) });
    }
    // 4) P03-UK: chữ tràn khỏi khung — phần chữ nhìn thấy (đã cắt theo tổ tiên overflow≠visible) phải nằm trong
    //    vùng trong (trừ viền) của khung pixel gần nhất (phần tử có border-image).
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const host = t.parentElement;
      if (!host || !(t.textContent ?? '').trim() || seen.has(host)) continue;
      if (!host.closest('.hud, .dialog, .scr, .battle') || !shown(host) || host.closest('.vh')) continue;
      // Khung = phần tử có border-image, hoặc nút vẽ bằng ảnh nền (trừ nút tròn/nút trận có nhãn nằm dưới theo thiết kế).
      const isFrame = (el: Element) => {
        const cs = getComputedStyle(el);
        return cs.borderImageSource !== 'none' || (el.tagName === 'BUTTON' && cs.backgroundImage.includes('url(') && !el.matches('.rbtn, .bbtn, .round'));
      };
      let frame: Element | null = host;
      while (frame && !isFrame(frame)) frame = frame.parentElement;
      if (!frame || !frame.closest('.hud, .dialog, .scr, .battle')) continue;
      const fr = frame.getBoundingClientRect();
      const fcs = getComputedStyle(frame);
      const inner = { l: fr.left + parseFloat(fcs.borderLeftWidth) - 1, r: fr.right - parseFloat(fcs.borderRightWidth) + 1, t: fr.top + parseFloat(fcs.borderTopWidth) - 2, b: fr.bottom - parseFloat(fcs.borderBottomWidth) + 2 };
      const range = document.createRange();
      range.selectNodeContents(t);
      for (const rr of range.getClientRects()) {
        let r = { l: rr.left, r: rr.right, t: rr.top, b: rr.bottom };
        for (let a: Element | null = host; a && a !== frame; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
            const ar = a.getBoundingClientRect();
            r = { l: Math.max(r.l, ar.left), r: Math.min(r.r, ar.right), t: Math.max(r.t, ar.top), b: Math.min(r.b, ar.bottom) };
          }
        }
        if (r.r - r.l < 1 || r.b - r.t < 1) continue;
        // Khung cuộn (bảng có thanh cuộn): chữ cuộn khuất là bình thường, chỉ xét chiều ngang.
        const scrolls = frame.scrollHeight > frame.clientHeight + 2;
        if (r.l < inner.l || r.r > inner.r || (!scrolls && (r.t < inner.t || r.b > inner.b))) {
          seen.add(host);
          out.push({ kind: 'chữ tràn khung', what: `${label(host)} ⊄ ${(frame as HTMLElement).className.toString().split(' ')[0]}` });
          break;
        }
      }
    }
    // Chữ trên nút luôn một dòng và không bị cắt.
    for (const el of document.querySelectorAll<HTMLElement>('.btn')) {
      if (!shown(el) || el.closest('.cmdsub')) continue;
      const t = document.createRange();
      t.selectNodeContents(el);
      const tr = t.getBoundingClientRect();
      const br = el.getBoundingClientRect();
      if (tr.width > br.width + 1 || tr.height > br.height + 1) out.push({ kind: 'chữ tràn nút', what: label(el) });
    }
    // 3) vùng chạm trên điện thoại
    if (mobile) {
      for (const el of document.querySelectorAll(':is(.dialog, .scr) button, .battle button, .hud button')) {
        if (!shown(el)) continue;
        // Đo vùng nhận chạm THẬT (hình vẽ + phần nới bằng ::after trong skinBtn.ts): dò từ tâm ra bốn phía xem điểm nào còn thuộc nút.
        const box = el.getBoundingClientRect();
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        // HUD nằm dưới hộp thoại đang mở thì không bấm được, không tính.
        if (el.closest('.hud') && document.elementFromPoint(cx, cy)?.closest('button') !== el) continue;
        const reach = (dx: number, dy: number) => {
          let n = 0;
          while (n < 60 && document.elementFromPoint(cx + dx * (n + 1), cy + dy * (n + 1))?.closest('button') === el) n++;
          return n;
        };
        const r = { width: Math.max(box.width, reach(-1, 0) + reach(1, 0) + 1), height: Math.max(box.height, reach(0, -1) + reach(0, 1) + 1) };
        // Chuẩn: cạnh ngắn ≥ 40 px và ít nhất một cạnh ≥ 44 px (nút dẹt kiểu tab cao 30 px là quá nhỏ cho ngón tay).
        const small = strict ? Math.min(r.width, r.height) < 40 || (r.height < 44 && r.width < 44) : r.height < 44 && r.width < 44;
        if (small) out.push({ kind: 'vùng chạm < 44px', what: `${label(el)} ${Math.round(r.width)}×${Math.round(r.height)}` });
      }
    }
    return out;
  }, { mobile, strict: STRICT });
  return found.map((f) => ({ screen, ...f }));
}

for (const vp of VIEWPORTS) {
  test(`cổng giao diện: ${vp.name} ${vp.width}×${vp.height}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'cổng giao diện chạy một trình duyệt, đổi cỡ màn trong test');
    test.setTimeout(240_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    // Máy tính: như người chơi thật dùng chuột (tắt tay cầm); điện thoại: bật.
    await page.addInitScript((dpad) => {
      if (!localStorage.getItem('phimond.settings.v1')) localStorage.setItem('phimond.settings.v1', JSON.stringify({ quality: 'low', fps: 60, dpad, hud: 'full', time: 'day' }));
    }, vp.mobile);
    const issues: Issue[] = [];
    const shot = async (screen: string) => {
      await page.waitForTimeout(400);
      await page.screenshot({ path: `test-results/ui-gate/${vp.name}-${screen}.png` });
      issues.push(...(await audit(page, screen, vp.mobile)));
    };
    const close = async () => {
      if (await page.getByTestId('overlay-close').count()) await page.getByTestId('overlay-close').click();
    };
    const menu = async (id: string) => {
      await page.getByTestId('menu-open').click();
      await page.getByTestId(id).click();
    };
    await register(page);
    await chooseStarter(page);
    await expect(page.getByTestId('starter-rite')).toHaveCount(0, { timeout: 30_000 }); // lễ nhận linh thú nuốt phím Esc đầu để bỏ qua lễ
    await shot('01-hud');
    // P03-UK: NPC giao nhiệm vụ đầu có huy hiệu "!" và tên tô màu vai trò ngay trên bản đồ.
    await expect(page.getByTestId('npc-label-forest_guide')).toHaveAttribute('data-q', 'new');
    await expect(page.getByTestId('npc-label-forest_guide')).toHaveAttribute('data-role', 'quest');
    // P15-D02: mỗi quái hoang có nhãn "Loài · Lv N–M" theo bãi.
    await expect(page.locator('[data-testid^="spawn-label-"]').first()).toHaveText(/ · Lv \d+(–\d+)?$/);
    if (!vp.mobile) {
      // UXR-2: phím tắt — I mở túi, I lần nữa đóng; J sổ nhiệm vụ, Esc đóng.
      await page.keyboard.press('KeyI');
      await expect(page.getByTestId('bag-grid')).toBeVisible();
      await page.keyboard.press('KeyI');
      await expect(page.getByTestId('bag-grid')).toHaveCount(0);
      await page.keyboard.press('KeyJ');
      await expect(page.getByTestId('quest-detail')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('quest-detail')).toHaveCount(0);
    }
    // Bộ nút (2026-12-23): menu quạt không mục nào bị nút khác hay khung chat che; cài đặt; dịch vụ NPC.
    await page.getByTestId('menu-open').click();
    await shot('14-menu-quat');
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('.hud-menu .fan .rbtn')]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') !== b || r.bottom > innerHeight;
        })
        .map((b) => b.getAttribute('aria-label')),
    );
    expect(hidden, 'mục menu quạt bị che').toEqual([]);
    await page.getByTestId('menu-settings').click();
    await shot('15-settings');
    await close();
    await page.evaluate(() => ((window as unknown as { __phimond: { overlay: { value: unknown } } }).__phimond.overlay.value = { kind: 'npc', npcId: 'forest_guide', line: 'Chào bạn' }));
    await page.getByTestId('npc-role-quest').click();
    await shot('16-npc-quest');
    await page.getByTestId('npc-role-heal').click();
    await shot('17-npc-heal');
    await page.getByTestId('overlay-close').or(page.getByTestId('npc-close')).first().click();
    await menu('menu-bag');
    await shot('02-bag');
    await close();
    // Màn Trang bị và menu chính (Esc/M hoặc phím U; điện thoại vào từ ô đồ ở chi tiết linh thú).
    for (const [id, page_] of [['12-gear', 'gear'], ['13-menu', 'root'], ['14-recipes', 'recipes']] as const) {
      await page.evaluate((p) => ((window as unknown as { __phimond: { overlay: { value: unknown } } }).__phimond.overlay.value = { kind: 'menu', page: p }), page_);
      await shot(id);
      await close();
    }
    // P03-UK: Hòm thư và Tiệm Tinh Thạch mở từ menu (không còn nằm trong túi).
    await menu('fan-crystal');
    await expect(page.getByTestId('crystal-balance')).toBeVisible();
    await shot('10-crystal');
    await close();
    await menu('fan-mail');
    await shot('11-mail');
    await close();
    await menu('menu-pets');
    await shot('03-pets');
    await page.locator('[data-testid^="pet-detail-"]').first().click();
    await shot('04-pet-detail');
    await close();
    await menu('menu-quests');
    await shot('05-quests');
    await close();
    await actUntil(page, { kind: 'npc', id: 'bia_shop' }, page.getByTestId('npc-role-shop'));
    await shot('06-npc-talk');
    await page.getByTestId('npc-role-shop').click();
    await shot('07-shop');
    await close();
    const spawn = await page.evaluate(() => {
      const w = (window as unknown as { __phimond: { world: { content: { map(id: string): { wild_spawns: { id: string }[] } } } } }).__phimond.world;
      return w.content.map('emerald_forest_main_woods').wild_spawns[0]!.id;
    });
    await actUntil(page, { kind: 'spawn', id: spawn }, page.getByTestId('battle'));
    await expect(page.getByTestId('battle-enemy').first()).toBeVisible();
    await page.waitForTimeout(800);
    // P03-UK: thanh thứ tự lượt do server gửi (≥ 2 đơn vị còn sống).
    await expect(page.getByTestId('turn-order-0')).toBeVisible();
    await expect(page.getByTestId('turn-order-1')).toBeVisible();
    await shot('08-battle');
    if (vp.mobile) await page.getByTestId('act-skill').click();
    else await page.keyboard.press('Digit2'); // UXR-2: phím 2 = Kỹ năng
    await expect(page.locator('.battle .cmdsub')).toBeVisible();
    await shot('09-battle-skill');
    if (!vp.mobile) {
      await page.keyboard.press('Escape');
      await expect(page.locator('.battle .cmdsub')).toHaveCount(0);
    }
    const report = issues.map((i) => `[${i.screen}] ${i.kind}: ${i.what}`).join('\n');
    await info.attach('ui-gate.txt', { body: report || 'không có lỗi', contentType: 'text/plain' });
    console.log(`UI-GATE ${vp.name}\n${report || 'không có lỗi'}`);
    const hard = issues.filter((i) => STRICT || i.kind !== 'vùng chạm < 44px');
    expect(hard, report).toEqual([]);
  });
}
