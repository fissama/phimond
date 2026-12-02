import { describe, expect, it } from 'vitest';
import { eventText, itemGainText } from '../../src/game/content';

describe('nhật ký nhận vật phẩm', () => {
  it('lấy số lượng sau dấu ×, không lấy số trong tên', () => {
    expect(itemGainText('Rương Linh Thú 4★ ×1')).toBe('Rương Linh Thú 4★ ×1');
    expect(itemGainText('Bùa Đồng Tâm (30 phút) ×2')).toBe('Bùa Đồng Tâm (30 phút) ×2');
    expect(itemGainText('Cao Linh Chi ×3, Lộ Thủy Tinh ×2')).toBe('Cao Linh Chi ×3, Lộ Thủy Tinh ×2');
    expect(eventText({ type: 'item_gain', message: 'Rương Linh Thú 4★ ×1' } as never)).toBe('Nhận Rương Linh Thú 4★ ×1');
  });
});
