import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root));

describe('cài lên màn hình chính (P05-R08)', () => {
  it('manifest có tên, chế độ mở và biểu tượng đúng kích thước đã khai', () => {
    const m = JSON.parse(read('public/app/manifest.json').toString()) as { name: string; display: string; start_url: string; icons: { src: string; sizes: string; purpose?: string }[] };
    expect([m.name, m.display, m.start_url]).toEqual(['Phimond', 'standalone', '/']);
    expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const i of m.icons) {
      const png = read(`public${i.src}`);
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, i.src).toBe(i.sizes);
    }
  });

  it('index.html trỏ tới manifest và biểu tượng iPhone có thật', () => {
    const html = read('index.html').toString();
    for (const [, href] of html.matchAll(/href="(\/app\/[^"]+)"/g)) expect(read(`public${href}`).length, href).toBeGreaterThan(100);
    expect(html).toContain('rel="manifest"');
    expect(html).toContain('rel="apple-touch-icon"');
  });
});
