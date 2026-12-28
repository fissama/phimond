import { expect, test, type Page } from '@playwright/test';
import { cell, enter, go, PASS, sees } from './duo.ts';

// Mọi test hai người nằm chung file này để chạy lần lượt: chạy song song thì chúng nhìn thấy nhau.
// P06-S01: hai người thật trên cùng một map nhìn thấy nhau. Server thứ hai của bộ e2e bật GAME_PRESENCE.
test.use({ baseURL: 'http://127.0.0.1:5187' });

test('hai người cùng map thấy nhau đi lại, rồi thấy nhau rời đi', async ({ browser }) => {
  test.setTimeout(240_000);
  const [ca, cb] = [await browser.newContext(), await browser.newContext()];
  const [a, b] = [await ca.newPage(), await cb.newPage()];
  await enter(a, 'An Nhiên', 'female');
  await enter(b, 'Bình An', 'male');
  const pa = await cell(a);
  expect((await cell(b)).map).toBe(pa.map);
  await expect.poll(() => sees(a, 'Bình An'), { timeout: 15_000 }).toHaveLength(1);
  await expect(a.locator('.label-other', { hasText: 'Bình An' })).toHaveCount(1);
  await go(b, pa.x + 3, pa.y);
  await expect.poll(async () => { const c = await cell(b); return c.settled && c.x === pa.x + 3; }, { timeout: 20_000 }).toBe(true);
  await expect.poll(async () => (await sees(a, 'Bình An'))[0], { timeout: 10_000 }).toContain(`@${pa.x + 3},${pa.y}`);
  await expect(a.locator('.label-other', { hasText: 'Bình An' })).toBeVisible();
  if (process.env.SHOT) await a.waitForTimeout(1500), await a.screenshot({ path: `${process.env.SHOT}/p06-thay-nhau.png` });
  await cb.close();
  await expect.poll(() => sees(a, 'Bình An'), { timeout: 15_000 }).toHaveLength(0);
  await expect(a.locator('.label-other', { hasText: 'Bình An' })).toHaveCount(0);
  await ca.close();
});

// P06-S03: chat, kết bạn, chặn, linh thú đi theo và "một tài khoản chơi ở một nơi".
const shot = async (p: Page, name: string) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${name}.png` }); };
/** Chạm thật vào người chơi khác trong cảnh: thử vài điểm trên thân họ, ngay dưới nhãn tên. */
async function tapOther(p: Page): Promise<void> {
  await expect(async () => {
    const b = (await p.locator('.label-other', { hasText: 'Bình An' }).boundingBox())!;
    await p.mouse.click(b.x + b.width / 2, b.y + b.height + 40);
    await expect(p.getByTestId('player-card')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
}
const say = async (p: Page, text: string) => {
  await p.getByTestId('chat-input').fill(text);
  await p.getByTestId('chat-send').click();
  await expect(p.getByTestId('chat-input')).toHaveValue('');
};

test('chạm người khác, trò chuyện, kết bạn, nhắn bạn, chặn; đăng nhập nơi khác thì nơi cũ dừng', async ({ browser }) => {
  test.setTimeout(300_000);
  const [ca, cb] = [await browser.newContext(), await browser.newContext()];
  const [a, b] = [await ca.newPage(), await cb.newPage()];
  const userA = await enter(a, 'An Nhiên', 'female');
  await enter(b, 'Bình An', 'male');
  const pa = await cell(a);
  await go(b, pa.x + 3, pa.y);
  await expect.poll(async () => (await sees(a, 'Bình An'))[0], { timeout: 20_000 }).toContain(`@${pa.x + 3},${pa.y}`);
  await a.waitForTimeout(1500);
  await shot(a, 'p06-dat-thu');

  // Chạm vào Bình: mở bảng, nhắn riêng với người lạ.
  await tapOther(a);
  await expect(a.getByTestId('player-card')).toContainText('Bình An');
  await shot(a, 'p06-bang-nguoi-choi');
  await a.getByTestId('player-chat').click();
  await expect(a.getByTestId('chat-input')).toBeFocused();
  await say(a, 'chào người lạ');
  await expect(a.getByTestId('chat')).toContainText('Bạn nhắn Bình An: chào người lạ');
  await expect(b.getByTestId('chat')).toContainText('An Nhiên nhắn bạn: chào người lạ');

  // Gõ chữ có W A S D không làm nhân vật đi.
  const before = await cell(a);
  await a.getByTestId('chat-tab-area').click();
  await a.getByTestId('chat-input').click();
  await a.keyboard.type('wasd ddd');
  await a.keyboard.press('Enter');
  await expect(b.getByTestId('chat')).toContainText('An Nhiên: wasd ddd');
  expect(await cell(a)).toEqual(before);

  // Kết bạn: Bình thấy lời mời, đồng ý; hai bên nhắn nhau ở tab Bạn bè.
  await tapOther(a);
  await a.getByTestId('player-add').click();
  await expect(b.locator('body')).toContainText('An Nhiên muốn kết bạn với bạn');
  await b.getByTestId('menu-open').click();
  await b.getByTestId('fan-friends').click();
  await expect(b.getByTestId('fr-An Nhiên')).toBeVisible();
  await shot(b, 'p06-loi-moi');
  await b.getByTestId('player-accept').click();
  await b.getByTestId('fr-tab-friends').click();
  await expect(b.getByTestId('fr-count')).toHaveText('1/50');
  await b.getByTestId('player-chat').click();
  await say(b, 'đi săn không');
  await expect(a.getByTestId('chat-tab-friend').locator('.chat-dot')).toBeVisible();
  await a.getByTestId('chat-tab-friend').click();
  await expect(a.getByTestId('chat')).toContainText('Bình An nhắn bạn: đi săn không');
  await expect(a.locator('.chat-dot')).toHaveCount(0);
  await a.getByTestId('chat-to-Bình An').click();
  await say(a, 'đi luôn');
  await shot(a, 'p06-chat-ban');
  await expect(b.getByTestId('chat')).toContainText('An Nhiên nhắn bạn: đi luôn');
  // Điện thoại ngang và dọc: ô nhập phải nằm trọn trong màn.
  for (const [w, h, n] of [[844, 390, 'ngang'], [390, 844, 'doc']] as const) {
    await a.setViewportSize({ width: w, height: h });
    const box = (await a.getByTestId('chat-input').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(w);
    expect(box.y + box.height).toBeLessThanOrEqual(h);
    expect(box.width).toBeGreaterThan(150);
    await a.waitForTimeout(400);
    await shot(a, `p06-chat-${n}`);
  }
  await a.setViewportSize({ width: 1280, height: 720 });
  await a.getByTestId('chat-tab-guild').click();
  await expect(a.getByTestId('chat')).toContainText('Bang hội chưa mở');

  // An đăng nhập ở máy khác: máy cũ dừng, có nút chơi tiếp; bấm thì về màn đăng nhập vì phiên đã bị thay.
  const cc = await browser.newContext();
  const c = await cc.newPage();
  await c.goto('/');
  await c.getByTestId('username').fill(userA);
  await c.getByTestId('password').fill(PASS);
  await c.getByTestId('login').click();
  await expect(a.getByTestId('elsewhere')).toBeVisible({ timeout: 15_000 });
  await shot(a, 'p06-noi-khac');
  await c.getByTestId('slot-1').click({ timeout: 20_000 });
  await expect(c.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 30_000 });
  await a.getByTestId('play-here').click();
  await expect(a.getByTestId('login-error')).toContainText('đăng nhập ở nơi khác', { timeout: 15_000 });
  await expect(c.getByTestId('elsewhere')).toHaveCount(0);

  // Bình chặn An: mất bạn ở cả hai bên, An nói mà Bình không nghe.
  await b.getByTestId('menu-open').click();
  await b.getByTestId('fan-friends').click();
  await b.getByTestId('player-block').click();
  await b.getByTestId('player-confirm-yes').click();
  await b.getByTestId('fr-tab-blocked').click();
  await expect(b.getByTestId('fr-An Nhiên')).toBeVisible();
  await b.getByTestId('overlay-close').click();
  await expect(c.getByTestId('loading')).toHaveCount(0, { timeout: 40_000 });
  await c.keyboard.press('t');
  await say(c, 'có nghe không');
  await expect(c.getByTestId('chat')).toContainText('có nghe không');
  await b.waitForTimeout(800);
  await expect(b.getByTestId('chat')).not.toContainText('có nghe không');
  await Promise.all([ca.close(), cb.close(), cc.close()]);
});

// P06-S02: một người mất mạng rồi có lại, và cả hai lao vào cùng một con quái.
test('mất mạng rồi trở lại, tranh một con quái', async ({ browser }) => {
  test.setTimeout(300_000);
  const [ca, cb] = [await browser.newContext(), await browser.newContext()];
  const [a, b] = [await ca.newPage(), await cb.newPage()];
  await enter(a, 'An Nhiên', 'female');
  await enter(b, 'Bình An', 'male');
  await expect.poll(() => sees(a, 'Bình An'), { timeout: 15_000 }).toHaveLength(1);
  const at = await cell(a);

  // Mất mạng: Bình thấy báo, An thấy Bình rời đi. Có mạng lại thì tự vào, vẫn đúng một Bình, đứng đúng chỗ cũ.
  await cb.setOffline(true);
  await b.evaluate(() => (window as unknown as { __phimond: { session: { socket: { close(): void } } } }).__phimond.session.socket.close());
  await expect(b.getByTestId('hud-status')).toContainText('Mất kết nối', { timeout: 10_000 });
  await expect.poll(() => sees(a, 'Bình An'), { timeout: 15_000 }).toHaveLength(0);
  await go(b, at.x + 4, at.y); // bấm đi lúc mất mạng: không được đứng lệch với máy chủ sau khi có mạng lại
  await b.waitForTimeout(1500);
  await cb.setOffline(false);
  await expect(b.getByTestId('hud-status')).toHaveText('Trực tuyến', { timeout: 60_000 });
  await expect.poll(() => sees(a, 'Bình An'), { timeout: 15_000 }).toHaveLength(1);
  await expect.poll(async () => { const c = await cell(b); return c.settled ? `Bình An@${c.x},${c.y}` : ''; }, { timeout: 15_000 }).toBe((await sees(a, 'Bình An'))[0]);

  // Lao vào cùng một con: không bao giờ hai người cùng đánh một con.
  const foe = (p: Page) => p.evaluate(() => (window as unknown as { __phimond: { session: { character: { value: { battle: { spawn_id?: string } | null } } } } }).__phimond.session.character.value.battle?.spawn_id ?? '');
  const hunt = (p: Page) => p.evaluate(() => (window as unknown as { __phimond: { world: { act(a: unknown): void } } }).__phimond.world.act({ kind: 'spawn', id: 'emerald_forest_main_woods:z1:3' }));
  await Promise.all([hunt(a), hunt(b)]);
  await expect.poll(async () => [await foe(a), await foe(b)].filter(Boolean).length, { timeout: 40_000 }).toBeGreaterThan(0);
  await a.waitForTimeout(1500);
  const [fa, fb] = [await foe(a), await foe(b)];
  expect(fa === '' || fa !== fb).toBe(true);
  await Promise.all([ca.close(), cb.close()]);
});

test('đi qua cổng cùng nhau thì vẫn thấy nhau ở map mới', async ({ browser }) => {
  test.setTimeout(300_000);
  const [ca, cb] = [await browser.newContext(), await browser.newContext()];
  const [a, b] = [await ca.newPage(), await cb.newPage()];
  await enter(a, 'An Nhiên', 'female');
  await enter(b, 'Bình An', 'male');
  const next = 'emerald_forest_deep_woods';
  // Đường tới cổng đi qua bãi quái: đụng trận thì chạy rồi đi tiếp.
  const cross = async (p: Page) => {
    await expect(async () => {
      if (await p.getByTestId('act-flee').isVisible()) await p.getByTestId('act-flee').click();
      if ((await cell(p)).map !== next) await go(p, 33, 7);
      await p.waitForTimeout(1500);
      expect((await cell(p)).map).toBe(next);
    }).toPass({ timeout: 150_000 });
    await expect(p.getByTestId('loading')).toHaveCount(0, { timeout: 40_000 });
  };
  await cross(a);
  await expect.poll(() => sees(a, 'Bình An')).toHaveLength(0);
  await cross(b);
  await expect.poll(() => sees(a, 'Bình An'), { timeout: 15_000 }).toHaveLength(1);
  await expect.poll(() => sees(b, 'An Nhiên'), { timeout: 15_000 }).toHaveLength(1);
  await Promise.all([ca.close(), cb.close()]);
});
