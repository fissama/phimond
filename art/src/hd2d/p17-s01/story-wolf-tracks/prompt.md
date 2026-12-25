# Image generation record

- Tool: Codex built-in `image_gen` (one image per asset; no paid API).
- Raw outputs are kept byte-for-byte as `raw-NN.png`. `candidate.png` was made only by crop/nearest resize, binary alpha cleanup/background extraction, and palette reduction.

## Attached reference images (actual tool inputs)

- `apps/client/public/hd2d/decal-ruts.png` — SHA-256 `74a80fdc26ea740d32cc39f5d4da652dc28151dfe5e68940c4b6685d62fdf509`
- `apps/client/public/hd2d/edge-grass-dirt.png` — SHA-256 `cea364b6f8306a6a2db0561b36b846d0e1252cf9b9c75f383a8f97a86a2c417d`

## Prompts and attempts

All three attempts used the two references listed above. The selected output is attempt 3; attempts 1 and 2 are retained as `raw-01.png` and `raw-02.png`.

### Attempt 1 → `raw-01.png` (rejected: nearly solid ground slab)

> Use case: flat ground decal for a game. Asset: a standalone transparent HD-2D pixel-art decal, canvas ratio 8:5 for final 256x160. Image 1 is the decal material/pixel-density reference only; do not copy the two straight parallel ruts. Image 2 is a forest soil and grass palette reference only. Subject: many small overlapping wolf paw prints pressed into bare forest soil, tracing a well-walked circular loop around one small patch of untouched earth. The path should curve around and visibly return toward itself, with several paw-print toes and pads readable, not form straight tracks crossing the image. Grass is flattened along the loop. Muted brown earth and moss greens. Flat ground plane viewed from above with a subtle 24-degree camera tilt, no upright objects. Composition: a broken irregular ring-like path occupying most of the frame, visibly open in a few short gaps, scattered soil/grass marks fade out as separate small patches around the edges; no rectangular silhouette, no solid oval fill, no hard continuous border. Keep at least 8 px transparent margin on all sides. Crisp intentional pixel-art clusters on one consistent grid, 33–48 colors total, hue-matched dark outlines, 2–4 tones per material, warm upper-left-front lighting. Transparent background; no ground shadow, no glow, no background plate, no extra animals, no text.

### Attempt 2 → `raw-02.png` (rejected: paw marks read as rocks)

> Use case: flat game decal. Asset: isolated HD-2D pixel-art wolf-track marks on true transparent background, final canvas ratio 8:5 (256x160). Attached image 1 supplies only the paw/rut mark texture and pixel scale; do not copy its parallel diagonal path. Image 2 supplies only muted forest-ground colours and grass shapes. IMPORTANT: do not draw a ground patch, soil disk, ring-shaped slab, solid oval, filled ellipse, or any connected ground surface. The canvas must be mostly transparent. Draw about 15 individual wolf paw-print stamps, each with four toe pads and a larger pad, in a broken circular walking route around a broad transparent/empty center. Each footprint is distinct and separated from the next by transparent gaps. Vary rotation and spacing so they look walked repeatedly around one place, not marching in a straight line across the frame. Add only sparse separate short flattened grass tufts and a few tiny individual soil chips beside some prints; keep each detached. No continuous edge, no enclosing contour. Footprints are dark muted earthy brown; occasional olive grass. No bright red, pink, grey or white pixels. Flat ground decal viewed from above with a slight 24-degree camera projection. Crisp consistent pixel-art clusters, intentional chunky stepping, 33–48 colors total, hue-matched outlines, warm upper-left-front lighting, no blur or gradient. Preserve at least 8 px transparent margin. Entire image transparent except the separate paw stamps, small grass marks and soil flecks. No animal, no text, no backdrop, no shadows, no glow.

### Attempt 3 → `raw-03.png` (selected)

> Use case: flat ground decal. Create an isolated 8:5 transparent PNG layout for a 256x160 Phimond HD-2D pixel-art decal. References: image 1 gives only the earthy pressed-in mark palette and pixel scale; image 2 gives only muted forest grass colours. Main subject must be unmistakable wolf paw-print impressions, not stones, rocks, gravel or blobs. Each print has a single broad rounded triangular heel pad and four separate small oval toe pads in the classic paw arrangement, with visible gaps between all five parts. About 12 distinct paw prints follow a broken circular route around a wide empty center, walking repeatedly around one place. Arrange the prints to curve left, across the far side, right, and back along the near side; vary rotation to follow the curve. The ring must read as a loop, not a horizontal trail. Each paw impression is a dark compact soil mark with subtle 2–3 pixel texture, not a raised object, and stays detached from other impressions. Add only four or five detached flattened olive grass tufts and a few tiny brown flecks around the outer route. Most of the canvas remains transparent. Irregular broken edges made only by the disconnected marks; absolutely no continuous ground slab, no solid oval, no ellipse, no rectangular patch, no stones, no rocks, no red/pink/grey fringe. Top-down ground decal with a slight 24-degree camera projection. Crisp purposeful pixel clusters on a consistent grid, 33–48 colors total, hue-matched dark brown outlines, warm upper-left-front key light. Transparent background, binary crisp edges, no shadow, no glow, no background, no animals, no text.

Post-process note: thresholded soft transparency to binary alpha, which removed low-opacity red/grey extraction fringe and left the discrete paw marks and grass. No shape pixels were added or repainted.


## Redraw round — selected `raw-05.png`

The old candidate was not attached to any redraw call. Each successful call below attached only the two references listed here. One intermediate image-generation request failed to connect and produced no image/raw file.

### Actual attached references

- `apps/client/public/hd2d/decal-ruts.png` — SHA-256 `74a80fdc26ea740d32cc39f5d4da652dc28151dfe5e68940c4b6685d62fdf509`
- `apps/client/public/hd2d/edge-grass-dirt.png` — SHA-256 `cea364b6f8306a6a2db0561b36b846d0e1252cf9b9c75f383a8f97a86a2c417d`

### Attempt 4 → `raw-04.png` (retained; direction was promising but less distinct)

> Flat ground decal, HD-2D pixel art, matching the attached references in palette and pixel density. A worn animal trail trodden into forest soil, curving in a wide incomplete ring, about three quarters of an oval, seen from a camera looking down 24 degrees. The trail itself is the subject: an uneven band of packed dark-brown earth, wider in some places and narrow or broken in others, with flattened grass leaning along its edges and a few scuffed dirt clumps. On top of the band are smudged wolf paw prints from several animals: overlapping, some half erased, different sizes and depth, irregular spacing, some in tight clusters and some gaps. Every print points along the direction of the trail, so prints on the right side face down the curve and prints on the left side face up the curve. The centre of the ring is empty and transparent. Irregular broken outer edges that dissolve into loose crumbs of soil, no clean outline around the whole shape. Muted browns and dull greens, quiet, natural, not decorative, not a stamp, not a logo, no evenly spaced prints. Transparent background. Final canvas 256x160, PNG RGBA, binary alpha only, 33–48 colours, at least 8 px transparent margin, crisp nearest-neighbour pixel clusters; no ground shadow, no glow, no lettering.

### Attempt 5 → `raw-05.png` (selected)

> Flat ground decal, HD-2D pixel art, matching the attached references in palette and pixel density. Draw a worn forest animal trail as an uneven band of packed dark-brown earth, roughly three quarters of a wide oval, with an open gap at the upper-right. The curved worn path is the main subject; flattened dull-green grass leans along its edges, with loose scuffed earth crumbs. Put only 6–8 clearly readable but smudged wolf paw impressions on the band, plus some nearly erased partial prints and overlapping soil scuffs. Their orientations must follow one clockwise walking direction: on the left vertical arc, the toe pads point upward; on the right vertical arc, the toe pads point downward; along the bottom arc, the toes point left. Make these opposite left/right directions unmistakable, and vary the gaps and overlap so no evenly spaced rhythm appears. The prints are secondary to the continuous uneven trail band. The large centre inside the oval is empty and transparent. Uneven edge thickness, a few small breaks in the band, and irregular detached crumbs; no clean border, no perfect geometry, no repeated decorative ring pattern, no logo. Flat ground viewed with a 24-degree downward camera. Muted browns and dull greens, restrained natural pixel art, consistent pixel scale, 33–48 colours. Genuine transparent background, PNG RGBA, 256x160 final ratio, alpha to be crisp binary after finishing, at least 8 px empty margin, no ground shadow, no glow, no text, no red or pink fringe.

Finishing used only the permitted crop/nearest resize, binary alpha cleanup and palette reduction. The image was scaled down slightly to retain the 8 px safe margin. No shape pixels were drawn by code.
