# Image generation record

- Tool: Codex built-in `image_gen` (one image per asset; no paid API).
- Raw outputs are kept byte-for-byte as `raw-NN.png`. `candidate.png` was made only by crop/nearest resize, binary alpha cleanup/background extraction, and palette reduction.

## Attached reference images (actual tool inputs)

- `apps/client/public/ui/egg-earth-shell.png` — SHA-256 `5af9a7f490dd339c640fc4bec1aa83c6d372084f6c23f960500444d0a96b9386`
- `apps/client/public/hd2d/exposed-roots.png` — SHA-256 `8e81773653153c90b06a98fa02f22f1ddabfc4cced62da3b069a19b11b2c28ca`
- `apps/client/public/hd2d/fallen-log.png` — SHA-256 `a87071066856ea5287cd9d0f18d3071ac94fb2548c6e93fedf4f6b6e58ba7c04`

## Prompts and attempts

### Attempt 1 → `raw-01.png` (selected)

> Use case: game sprites. Asset: standalone Phimond HD-2D pixel-art story prop. Create one compact low horizontal asset on genuine transparency, canvas ratio 5:4 for final 160x128. Image 1 is an egg shape/outline reference only, do not copy its cream shell or rocky shell fragments. Images 2 and 3 are references for forest-floor materials and pixel-cluster density only. Subject: one unmistakable smooth oval egg, pale blue-grey shell with a small number of cool grey-blue pixel facets and a restrained frosted surface pattern. Half buried inside a shallow irregular nest of dry brown leaves, subdued olive moss, and a few distinct tufts of grey wolf fur. The nest should look worn smooth by many animals resting around it. The egg is the only cool-coloured object; all leaves, moss and fur stay in warm or neutral forest colours. Three-quarter top view from a camera looking down about 24 degrees, compact nest footprint, egg clearly rises above nest and must not resemble a stone. Center the egg and nest together, fit them fully inside the frame with 8 px transparent margin at bottom. Style: crisp pixel-art clusters, deliberate consistent pixel scale, 33–48 total colors, hue-tinted dark outline, 2–4 shade steps per material, warm upper-left-front light, no smooth gradients or painterly blur. Transparent background, binary-clean silhouette, no ground shadow, no glow, no frost aura, no background, no extra eggs, no text.
