# Review — lighthouse-covered

- `approved: true`
- Final: 264×616 RGBA; alpha is binary (0/255).
- Visual check at 1× and 4×: patched cream/brown canvas covers the lantern room and roof, tied at the railing; stone tower below remains the source image.
- Exact RGB comparison to `apps/client/public/hd2d/lighthouse.png`: **0 mismatched pixels outside the opaque generated cover mask**; 16659 changed pixels within that mask.
- Reference used: lighthouse.png and sail-cloth.png.
- Not installed.

Duyệt 2026-12-29 (Claude): đạt. Tháp khớp từng pixel. Mép bạt còn viền trắng và vệt thừa ở chân: đã làm sạch khi cài, game dùng phần bạt cắt riêng là `lighthouse-cover.png`.
