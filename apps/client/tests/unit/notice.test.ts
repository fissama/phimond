import { beforeEach, describe, expect, it, vi } from 'vitest';
import { noticeOf } from '../../src/game/notice.ts';
import { backOverlay, closeOverlay, goOverlay, innerBack, openOverlay, overlay, setErrand, takeErrand, toast, toasts, trail } from '../../src/state/ui.ts';

const ev = (type: string, message: string) => ({ type, message });
const say = (...e: { type: string; message: string }[]) => noticeOf(e, (x) => x.message);

describe('thông báo kết quả trong màn quản lý', () => {
  it('rèn: chỉ báo món rèn được, không báo nguyên liệu và vàng', () => {
    expect(say(ev('gear_forge', 'Rèn thành công Vuốt Đồng'), ev('gear_cost', 'Đã dùng …'), ev('currency_spend', 'Spent 70 gold'))).toEqual({ text: 'Rèn thành công Vuốt Đồng', tone: 'good', key: 'act' });
  });
  it('đổi món: không báo món cũ vừa tháo', () => {
    expect(say(ev('gear_unequip', 'A tháo Vuốt'), ev('gear_equip', 'A mặc Vuốt +3'))?.text).toBe('A mặc Vuốt +3');
  });
  it('mất đồ phải đứng trước và ám đỏ', () => {
    const n = say(ev('mail_claim', 'Đã nhận thư'), ev('item_lost', 'Túi đầy, bị bỏ'))!;
    expect(n.tone).toBe('bad');
    expect(n.text.startsWith('Túi đầy')).toBe(true);
  });
  it('nhận nhiều món: rút gọn', () => {
    expect(say(ev('item_gain', 'A ×1, B ×2, C ×3, D ×4, E ×5'))?.text).toBe('A ×1, B ×2, C ×3 và 2 món khác');
  });
  it('cường hoá báo tại chỗ, không báo hai lần', () => {
    expect(say(ev('gear_enhance', '…'), ev('gear_cost', '…'))).toBeNull();
  });
});

describe('lùi màn', () => {
  beforeEach(() => {
    closeOverlay();
    innerBack.value = [];
  });
  it('menu → túi → Esc về menu → Esc đóng', () => {
    openOverlay({ kind: 'menu', page: 'root' });
    goOverlay({ kind: 'menu', page: 'bag' });
    backOverlay();
    expect(overlay.value).toEqual({ kind: 'menu', page: 'root' });
    backOverlay();
    expect(overlay.value.kind).toBe('none');
  });
  it('mở bằng phím tắt không giữ đường cũ', () => {
    openOverlay({ kind: 'menu', page: 'root' });
    goOverlay({ kind: 'menu', page: 'bag' });
    openOverlay({ kind: 'menu', page: 'gear' });
    expect(trail.value).toEqual([]);
  });
  it('tầng con trong màn nhận lệnh lùi trước', () => {
    openOverlay({ kind: 'menu', page: 'bag' });
    const run = vi.fn();
    innerBack.value = [{ run }];
    backOverlay();
    expect(run).toHaveBeenCalledOnce();
    expect(overlay.value.kind).toBe('menu');
  });
  it('thông báo cùng khóa thay nhau, không xếp chồng', () => {
    vi.useFakeTimers();
    toast('một', 100, 'good', 'act');
    toast('hai', 100, 'bad', 'act');
    expect(toasts.value.map((t) => t.text)).toEqual(['hai']);
    vi.runAllTimers();
    vi.useRealTimers();
    expect(toasts.value).toEqual([]);
  });

  it('ấp trứng: không báo trước tên con vừa nở, màn nở tự cho thấy', () => {
    expect(noticeOf([{ type: 'pet_hatch', message: 'Hoa Tinh đã nở và vào đội' }], (e) => e.message)).toBeNull();
  });
});

describe('đi tới NPC rồi mở thẳng việc', () => {
  it('chỉ dùng một lần, đúng NPC; ghé người khác thì bỏ', () => {
    setErrand('pet_hatch', 'hatch');
    expect(takeErrand('pet_hatch')).toBe('hatch');
    expect(takeErrand('pet_hatch')).toBeUndefined();
    setErrand('pet_hatch', 'hatch');
    expect(takeErrand('pet_master')).toBeUndefined();
    expect(takeErrand('pet_hatch')).toBeUndefined();
  });
});
