# Image generation record

- Tool: Codex built-in `image_gen` (one image per asset; no paid API).
- Raw outputs are kept byte-for-byte as `raw-NN.png`. `candidate.png` was made only by crop/nearest resize, binary alpha cleanup/background extraction, and palette reduction.

## Attached reference images (actual tool inputs)

- `apps/client/public/ui/egg_return.png` — SHA-256 `91d551a501485c35746657c8f3af831a9b180c2e8ed3ed7f5b9245a5298746f5`
- `apps/client/public/ui/egg-blue-wings.png` — SHA-256 `52a6fc4da9d592d44ed272132eea9f8cf9e9bb141add1490f895215f5b2b252e`
- `art/src/hd2d/p17-s01/story-cold-egg/candidate.png` — SHA-256 `a74fb4faf5223acb0ddb3888d3048f2876bb761636e46052df407782b402a364`

## Prompts and attempts

### Attempt 1 → `raw-01.png` (selected)

> Use case: game inventory / quest journal icon. Asset: one standalone Phimond HD-2D pixel-art icon, square canvas ratio 1:1 for 256x256. Reference roles: image 1 is a current game egg icon for outline, framing and highlight style; image 2 is another current egg icon for the same style and readability only; image 3 is the exact cold egg-and-nest design to preserve as the same egg identity, but do not copy its nest. Subject: the same pale blue-grey frosted egg from image 3, now wrapped loosely in an old forest-green wool scarf. Egg remains clearly visible and oval; scarf wraps across the lower-middle with one short loose end, not obscuring the shell silhouette. The scarf has a few chunky woven pixel clusters and muted green shading. Center the icon; combined object fills about 80 percent of the square while keeping 8 px transparent margin. It must read as a frosted egg with a green scarf at 32x32 and be visibly distinct from the warm cream egg in image 1 and blue-winged egg in image 2. Style must match the attached Phimond icons exactly in pixel density, hue-tinted outline weight, material shading and warm upper-left-front lighting. Crisp deliberate pixel-art clusters, 33–48 total colors, 2–4 shades per material. Transparent background, no frame, no text, no nest, no wings, no ground shadow, no glow, no soft gradient, no duplicate objects.
