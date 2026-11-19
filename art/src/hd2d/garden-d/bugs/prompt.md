# Bugs atlas — ImageGen prompts and provenance

Route: built-in ImageGen. One 4×4 magenta-keyed sheet per species; the first 3 rows are idle/crawl/caught, row 4 remains blank. Reference images are style-only.

Reference SHA-256:
- `art/src/hd2d/garden-b/cr-bac-ha/final.png`: `a10956711dba97f6f0414341816b6d983fc283d3ab8723d7a2629fdb542957d3`
- `art/src/hd2d/garden-b/pot-g1-tho-dao/final.png`: `43a2a393ca0acd16e6d93143d4517fdfc96e71fb740ae50dcc2144714701e9ed`

## Initial prompts

- **Sâu Xanh:** Friendly-annoying green leafhopper, cream readable face, six legs, leaf wing-covers; warm dark outline matching approved garden crop art; hard pixel clusters, no soft effects or text. Feet share a bottom-center anchor. Caught animation gently washes away in water, not hurt.
- **Bọ Rùa:** Cute ladybug, cream face, dark red shell with irregular black spots, tiny legs; consistent scale and baseline, idle blink, simple crawl, gentle water-swept caught animation; crisp hard pixel clusters.
- **Ốc Sên:** Small friendly-annoying snail, warm spiral shell and expressive eyestalks; consistent foot baseline, subtle idle, crawl, gentle water-swept caught animation; crisp outline and pixels.
- **Bướm Đêm:** Dusky moth with muted violet-brown wings and cream face, antennae, tiny feet; subtle wing pulse without body drift; caught by gentle water wash.
- **Đom Đóm:** Rare firefly with muted green-gold shell, warm abdomen and only restrained pixel-dither light dots; no blur or soft glow; gentle caught wash.
- **Ve Linh:** Very rare golden cicada with leaf-veined wing shell and warm gold palette; feet aligned to common baseline; gentle caught wash.

## Crawl stability redraw prompts

- **Sâu Xanh raw-02, raw-03:** Preserve grid/background/design and all idle/caught intent. Keep crawl head/body/wings/shell and feet baseline nearly identical across four frames; animate only tiny alternating legs and one-pixel antenna accents. No body rotation, squash, stretch, translation, size or outline changes.
- **Bọ Rùa raw-02:** Keep crawl shell/body/head silhouette and baseline nearly identical (target ≥0.90 adjacent IoU); crawl only with tiny alternating legs and antenna shift.
- **Ốc Sên raw-02, raw-03:** Preserve shell, head, body, antennae and baseline through crawl; change only tiny foot pixels, no deformation/translation.
- **Ve Linh raw-02, raw-03, raw-04:** Preserve the same golden cicada body silhouette, location, wings and feet baseline through crawl; only tiny foot pixels change. Target ≥0.95 adjacent overlap.

Raw files are preserved as `raw-bug-<species>-NN.png`; each SHA-256 is recorded below.

- `raw-bug-bo-rua-01.png` — `87a11b08eb5f3a7b77679b936ac345a0f136d2f432120f583827a4b5a8b4413d`
- `raw-bug-bo-rua-02.png` — `8623e4c610dc0de87cc9ae35b69f0a716b7d67d2333a6a3465083a0d4f1a8275`
- `raw-bug-buom-dem-01.png` — `d6c8ec8cfce420a68c86a8d117bf3a4707e4c285f8da1e5411615aaf6b824aad`
- `raw-bug-dom-dom-01.png` — `c4d8e9021787e0b1bef32be50655bdd9dc9124dd2f171cf2974e92087179111f`
- `raw-bug-oc-sen-01.png` — `20bf6e36674d42e233ece27ff3fef4d573b6535ec1f752cb60ad76b723fa9b67`
- `raw-bug-oc-sen-02.png` — `704da827138a88c15adcec8c42e95ff876c52ae189109df12bb058dec9d3c557`
- `raw-bug-oc-sen-03.png` — `4991a81a06cc9c00d2fe604b6e7ef14c8b30fd0b38d1b443ee2403a7d509d513`
- `raw-bug-sau-xanh-01.png` — `aaba660dd2865a865101b772075cdab2ae545830467a477bcfed388fc9e8983d`
- `raw-bug-sau-xanh-02.png` — `223a3d80f9ae61360f8c9ce0f5e8ca0e5ef49e114721b554176bbcd0fed47701`
- `raw-bug-sau-xanh-03.png` — `05460f307c4cc6ae7e6bf64aa0e3f2cab9c75919946c709052f4064eaa879802`
- `raw-bug-ve-linh-01.png` — `484345dd7f6677c1c3c48a1f546d4f04b5a8bc9df7ce1e596e9648dad00bebaa`
- `raw-bug-ve-linh-02.png` — `3110f0b2a6a4cd5cf1a86cbf662c2e97a77c8ed2022a869a7451e2fa2a599ed9`
- `raw-bug-ve-linh-03.png` — `59e0c12d83c0624a685f223f79b798de7f215aec2d587e1711e5bbe44ab00609`
- `raw-bug-ve-linh-04.png` — `2008840cdb6f532105486000ee053613bca4ab73bae30a21df36630e6dc7c2ed`
