// Chia bản build web thành nhiều phần nhỏ cho image: mỗi phần là một layer khi push lên Harbor.
// Harbor nằm sau Cloudflare nên mỗi request (mỗi layer) phải < 100 MB. Tự chia theo dung lượng, không phải tách tay
// từng thư mục mỗi khi thêm ảnh. Chạy: node split-layers.mjs <dist> <out> <số phần>
import { cpSync, linkSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [dist, out, partsArg] = process.argv.slice(2);
const PARTS = Number(partsArg);
const CAP = 80 * 1024 * 1024;
// Thư mục ít đổi đứng trước để layer của nó được dùng lại giữa các bản.
const ORDER = ['audio', 'pets', 'battle', 'ui', 'hd2d'];
const rank = (d) => (ORDER.includes(d) ? ORDER.indexOf(d) : ORDER.length);
const files = [];
const walk = (rel) => {
  for (const e of readdirSync(join(dist, rel), { withFileTypes: true })) {
    const p = join(rel, e.name);
    if (e.isDirectory()) walk(p);
    else files.push({ p, size: statSync(join(dist, p)).size, r: rank(p.split('/')[0]) });
  }
};
walk('');
files.sort((a, b) => a.r - b.r || (a.p < b.p ? -1 : 1));
const sizes = [0];
for (const f of files) {
  if (f.size > CAP) throw new Error(`${f.p} một mình đã ${(f.size / 1048576).toFixed(0)} MB`);
  if (sizes.at(-1) + f.size > CAP) sizes.push(0);
  sizes[sizes.length - 1] += f.size;
  f.part = sizes.length - 1;
}
if (sizes.length > PARTS) throw new Error(`Bản build cần ${sizes.length} phần, Dockerfile chỉ có ${PARTS}: thêm dòng COPY hoặc giảm ảnh.`);
for (let i = 0; i < PARTS; i++) mkdirSync(join(out, `p${i}`), { recursive: true });
for (const f of files) {
  const to = join(out, `p${f.part}`, f.p);
  mkdirSync(dirname(to), { recursive: true });
  try {
    linkSync(join(dist, f.p), to);
  } catch {
    cpSync(join(dist, f.p), to);
  }
}
console.log(`${files.length} file → ${sizes.length}/${PARTS} phần: ${sizes.map((s) => (s / 1048576).toFixed(0) + ' MB').join(', ')}`);
