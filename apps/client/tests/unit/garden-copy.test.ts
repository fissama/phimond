import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Chữ trong game của vườn (PLAN-v3 Task 7, docs/garden/LORE.md mục 5): giọng thế giới, câu ngắn, không dấu chấm giữa nối chuỗi,
// không mũi tên/ký hiệu emoji, không từ cũ của dịch vụ chung chung.
const SRC = join(__dirname, '../../src');
const files = [join(SRC, 'ui/Garden.tsx'), join(SRC, 'garden/scene.ts'), ...readdirSync(join(SRC, 'ui/garden')).filter((f) => f.endsWith('.tsx')).map((f) => join(SRC, 'ui/garden', f))];

/** Dòng mã, bỏ chú thích. */
function codeLines(f: string): { n: number; text: string }[] {
  return readFileSync(f, 'utf8')
    .split('\n')
    .map((text, i) => ({ n: i + 1, text }))
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l.text));
}

describe('chữ trong màn vườn', () => {
  const bad = (re: RegExp) => files.flatMap((f) => codeLines(f).filter((l) => re.test(l.text)).map((l) => `${f.slice(SRC.length + 1)}:${l.n}: ${l.text.trim()}`));
  it('không nối chuỗi bằng dấu chấm giữa', () => expect(bad(/ · /)).toEqual([]));
  it('không dùng mũi tên, dấu tích hay ký hiệu dạng emoji trong chữ hiện ra', () => expect(bad(/[→⬆✓✦✔★☆]/u)).toEqual([]));
  it('dùng từ thế giới của vườn, không dùng tên cũ', () => expect(bad(/Túi hạt|Lên mặt đất|Kho nông sản|Sách Linh Thảo|Mở tầng|Tưới thêm|>Đơn hàng</)).toEqual([]));
});
