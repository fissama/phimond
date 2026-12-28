# Batch 23 — prompts

ImageGen raw inputs are stored in `raw/`. Cleaned outputs are flat in this directory. Prompts and reference file paths are appended per asset.

## icon group

Shared style refs attached on every call: `apps/client/public/ui/skill_shield_bash.png`, `skill_giant_bastion.png`, `skill_guard.png`.
- `skill_quake`: armored stone beast foot stomping down, exactly three ground cracks, magenta flat background.
- `skill_quake_advanced`: two stone fists pound ground, dirt and rock driven sideways, magenta flat background.
- `skill_quake_super`: giant stone carapace slams into circular crater, warm orange cracks and gold fragments, magenta flat background.

## dung group — in progress

Shared references attached to every generation: `apps/client/public/hd2d/npc-gate_captain.png`, `npc-sq_healer.png`, `npc-wind_loren.png`, `npc-ship_captain.png`.

### npc-beach_guide — attempt 1
Single full-body standing NPC sprite for Phimond, HD-2D pixel-art RPG. Match the four attached references in pixel density, proportions, outline weight and shading only; design a completely different person. Character: Hoa Tiêu Nia, a 28-year-old sun-browned woman sailor, sturdy graceful build, thick black braid draped over one shoulder, deep navy short-sleeved sailor shirt rolled at sleeves, white cropped trousers, coral-red sash at hip. She raises a brass spyglass to her brow with one hand and wears a small diagonal first-aid satchel. Front three-quarter view, both feet visible, all props inside frame; distinct sailor silhouette. Clean large pixel clusters, dark hue-tinted outline, 3–4 tone ramps, warm top-left-front light. Figure 148–176 px tall inside 192×192 target, feet placed at y=183, centered around x=96, 8 px side margin. Background perfectly flat #FF00FF. No ground shadow, glow, text, frame or extra people; no soft antialiasing or gradients.

### npc-fish_shop — attempt 1
Single full-body Phimond HD-2D pixel-art NPC, Ngư Thương Coda: 35-year-old broad stocky man, wide friendly grin, short brown hair under tied red scarf, blue-striped sleeveless shirt, dark leather apron, tall rubber boots. Carries a wooden crate of medicine bottles and paper charms over one shoulder, arm bracing it. Front three-quarter view, both feet fully visible. 192×192 target, 148–176 px tall, feet y=183, centered x=96, 8 px margins. Crisp clusters, hue-tinted dark outline, 3–4 tones, warm top-left-front light. Flat #FF00FF background; no text, frame, ground shadow, glow, extra people, blur, gradient. References attached per call: `npc-gate_captain.png`, `npc-sq_healer.png`, `npc-wind_loren.png`, `npc-ship_captain.png` in `apps/client/public/hd2d/`.

### npc-deep_diver — attempt 1
Maro, 40-year-old broad-shouldered dark-tan man with short tight curls; patched deep-teal diving suit, bronze straps, heavy lead boots. Cradles round brass diving helmet at one hip and holds a coiled rope. Front three-quarter, full body, 192×192 target, 148–176 px tall, feet y=183 and 8 px side margins. Crisp pixel clusters, hue-tinted outline, 3–4 tones, warm upper-left light, flat #FF00FF background; no text, frame, shadow, glow or extras. Four standing-NPC style references attached.

### npc-desert_aven — attempt 1
Aven, 45-year-old weathered desert stationmaster with neat dark beard and indigo head wrap; ivory robe, one copper shoulder guard, staff with hanging water gourd, other hand greeting. Not a guard, no full armor or helmet. Full-body front three-quarter; 192×192, feet y=183, 148–176 px tall, centered with 8 px margin. Clean pixel clusters and warm upper-left light on flat #FF00FF. Four standing-NPC style references attached.

### npc-desert_brisa — attempt 1
Brisa, sharp-eyed 30-year-old woman trader, long black hair under translucent teal veil, plum cloak with gold edging, copper bangles; backpack with small sunshade canopy, glass vials on both sides, medicine bottle raised. Full-body three-quarter; 192×192, 148–176 px tall, feet y=183, 8 px side margins. Crisp pixel clusters, hue-tinted outline, 3–4 tones, warm key light, flat #FF00FF; no text, shadows, glow or extras. Four standing-NPC style references attached.

### npc-desert_calder — attempt 1
Calder, lean wiry 60-year-old desert martial teacher, bald with silver beard tied in one knot, weathered face, rough olive one-shoulder tunic and stone beads; holds wooden staff horizontally at chest, one-legged low balance stance. Full-body three-quarter; 192×192, 148–176 px tall, foot y=183, 8 px side margin. Crisp pixel clusters, warm upper-left light, flat #FF00FF, no armor/text/shadow/glow/extra people. Four standing-NPC style references attached.

### npc-desert_edda — attempt 1
Edda, quick 22-year-old woman with short reddish-brown hair and sand goggles on forehead, cropped sky-blue utility jacket, many-pocket trousers, desert boots, red cactus flower on chest pocket; both hands hold a Y-shaped divining rod pointed down. Full-body three-quarter; 192×192, 148–176 px tall, feet y=183, centered, 8 px sides. Hard pixel clusters, hue-tinted outline, warm key, flat #FF00FF, no text/frame/shadow/glow/extras. Four standing-NPC style references attached.

### npc-wind_hesper — attempt 1
Hesper, sturdy 55-year-old mountain woman with salt-and-pepper side braids, small cheek scar, gray wolf-fur cloak, plum-red wool sweater, leather boots; lowered torch at hip and medicine satchel on shoulder. Full-body three-quarter; 192×192, 148–176 px high, feet y=183, centered, 8 px sides. Crisp pixels, dark hue-tinted outline, warm key, flat #FF00FF; no text/frame/shadow/glow/extras. Four standing-NPC style references attached.


### npc-fish_shop — attempt 1 (resumed 2026-12-28)

Actual references attached in order:
- `apps/client/public/hd2d/npc-gate_captain.png` — SHA-256 `4a027e76ec054df27e3b6e916f8123a1068e0f16f0a01d33f6e1368fcb6602fd`
- `apps/client/public/hd2d/npc-sq_healer.png` — SHA-256 `67ba70a0bc8430e48e56e6e965b592cb08aa1c3c227b8c1d0adde37f987884e3`
- `apps/client/public/hd2d/npc-wind_loren.png` — SHA-256 `1c5874b61553b741a000f2de3135fa058e50eb8007426cee5b7100934054c4a9`
- `apps/client/public/hd2d/npc-ship_captain.png` — SHA-256 `38be0ecd3ac2a25bb2976d604b307bc50885a79cf9fd47dee695b9ed4af74551`

> Single full-body Phimond HD-2D pixel-art NPC, Ngư Thương Coda: 35-year-old broad stocky man, wide friendly grin, short brown hair under tied red scarf, blue-striped sleeveless shirt, dark leather apron, tall rubber boots. Carries a wooden crate of medicine bottles and paper charms over one shoulder, arm bracing it. Front three-quarter view, both feet fully visible. 192×192 target, 148–176 px tall, feet y=183, centered x=96, 8 px margins. Crisp clusters, hue-tinted dark outline, 3–4 tones, warm top-left-front light. Flat #FF00FF background; no text, frame, ground shadow, glow, extra people, blur, gradient, legible writing on charms. Design Coda as a distinct person, not a recolour or pose copy of any attached reference.

## city group — busts

### bust-pal_advisor — attempt 1
Create one square 384x384 HD-2D pixel-art dialogue bust portrait, waist-up, three-quarter view facing RIGHT. Match pixel density, outline weight and warm top-left lighting of attached portrait references. Ezra, young male city advisor around 20, pale silver hair neatly swept, refined dark teal formal coat with brass details, worried but courteous expression, holding a small leather notebook. Whole bust from head to waist, hard pixel clusters, 3-4 tones, no antialias or smooth gradients. Plain flat vivid magenta background for clean removal. No text/frame/glow/shadow. Refs: `apps/client/public/hd2d/npc-pal_advisor.png`, `apps/client/public/ui/bust-sq_healer.png`, `apps/client/public/ui/bust-pal_healer.png`. Raw: `raw/bust-pal_advisor.png`.

### bust-pet_hatch — attempt 1
Create one square 384x384 HD-2D pixel-art dialogue bust portrait, waist-up, three-quarter view facing RIGHT. Match pixel density, outline weight and warm top-left lighting of attached portrait references. Nimu, gentle young adult female pet hatchery caretaker, warm brown skin, soft dark chestnut bob with tiny teal ribbon, cream tunic under muted rose apron with small egg-shaped charm, kind quiet expression, hands carefully cupping a tiny patterned egg. Whole bust from head to waist, hard pixel clusters, 3-4 tones, no antialias or smooth gradients. Plain flat vivid magenta background for clean removal. No text/frame/glow/shadow. Refs: `apps/client/public/hd2d/npc-pet_hatch.png`, `apps/client/public/ui/bust-sq_healer.png`, `apps/client/public/ui/bust-pal_healer.png`. Raw: `raw/bust-pet_hatch.png`.

## beach group — busts

### bust-beach_guide — attempt 1
Nia, 28-year-old sun-browned woman sailor, thick black braid over shoulder, navy rolled-sleeve sailor shirt, coral sash, small first-aid satchel strap, brass spyglass at brow. Alert confident navigator expression. Waist-up, three-quarter RIGHT, 384x384, match attached NPC identity and portrait density, clean hard pixel clusters and 3–4 tones, warm upper-left light, flat magenta, no frame/text/shadow/glow. Refs attached: `art/src/hd2d/batch-23-people/npc-beach_guide.png`, `apps/client/public/ui/bust-sq_healer.png`, `apps/client/public/ui/bust-pal_healer.png`. Raw `raw/bust-beach_guide.png`.

### bust-fish_shop — attempt 1
Coda, broad stocky 35-year-old male fish merchant, tan skin, short brown hair under tied red scarf, wide friendly grin, blue-striped sleeveless shirt and dark leather apron; wooden crate of bottles and folded charms braced over one shoulder. Waist-up, three-quarter RIGHT, 384x384, match attached NPC identity and portrait density, clean hard pixel clusters and 3–4 tones, warm upper-left light, flat magenta, no frame/text/shadow/glow. Refs attached: `art/src/hd2d/batch-23-people/npc-fish_shop.png`, `apps/client/public/ui/bust-sq_healer.png`, `apps/client/public/ui/bust-pal_healer.png`. Raw `raw/bust-fish_shop.png`.

### bust-deep_diver — attempt 1
Maro, mature 40-year-old broad-shouldered dark-tan diver with short black curls, patched deep-teal leather diving suit and bronze straps, round brass diving helmet at hip/front and coiled rope. Experienced serious expression. Waist-up, three-quarter RIGHT, 384x384, match attached NPC identity and portrait density, clean hard pixel clusters and 3–4 tones, warm upper-left light, flat magenta, no frame/text/shadow/glow. Refs attached: `art/src/hd2d/batch-23-people/npc-deep_diver.png`, `apps/client/public/ui/bust-sq_healer.png`, `apps/client/public/ui/bust-pal_healer.png`. Raw `raw/bust-deep_diver.png`.

## desert group — busts

- `bust-desert_aven`, attempt 1: Aven, weathered 45-year-old stationmaster, neat dark beard, indigo wrap, ivory robe, single copper shoulder guard, staff with water gourd, open greeting. Attached `npc-desert_aven.png` plus both healer bust anchors. Raw `raw/bust-desert_aven.png`.
- `bust-desert_brisa`, attempt 1: Brisa, sharp-eyed 30-year-old trader, long black hair under teal veil, plum/gold cloak, copper bangles, canopy backpack and vials, medicine bottle. Attached `npc-desert_brisa.png` plus both healer bust anchors. Raw `raw/bust-desert_brisa.png`.
- `bust-desert_calder`, attempt 1: Calder, lean 60-year-old bald elder with silver beard knotted once, olive one-shoulder tunic, stone beads, staff across chest, calm disciplined expression. Attached `npc-desert_calder.png` plus both healer bust anchors. Raw `raw/bust-desert_calder.png`.
- `bust-desert_edda`, attempt 1: Edda, quick 22-year-old woman, short reddish-brown hair, sand goggles on forehead, sky-blue utility jacket, red cactus flower, Y-shaped divining rod. Attached `npc-desert_edda.png` plus both healer bust anchors. Raw `raw/bust-desert_edda.png`.

All four: 384x384, waist-up, 3/4 facing right, crisp clusters, warm upper-left, 3–4 tones, flat magenta background, no text/frame/shadow/glow.

## wind group — busts

All eight are 384x384 waist-up, three-quarter facing right, crisp 3-4 tone pixel clusters on flat magenta. Each was generated with its matching standing NPC plus `apps/client/public/ui/bust-sq_healer.png` and `bust-pal_healer.png`; raw generation stored in `raw/`.

- `bust-wind_loren` — attempt 1: Loren, 40, lean rugged man, reddish brown beard, fur earflap cap, brown leather and moss scarf, crossbow and coiled rope. Refs attached: `apps/client/public/hd2d/npc-wind_loren.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_loren.png`.

- `bust-wind_iris` — attempt 1: Iris, 30, blonde twin braids, rosy cheeks, brick-red fleece-trim coat, tall climbing pack and rope. Refs attached: `apps/client/public/hd2d/npc-wind_iris.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_iris.png`.

- `bust-wind_jorin` — attempt 1: Jorin, fit 60, shaved head, short silver beard, blue-gray one-shoulder tunic, open palms. Refs attached: `apps/client/public/hd2d/npc-wind_jorin.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_jorin.png`.

- `bust-wind_kestra` — attempt 1: Kestra, 25, short black hair, white goat-fur cloak, curved shepherd crook, cradles baby goat. Refs attached: `apps/client/public/hd2d/npc-wind_kestra.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_kestra.png`.

- `bust-wind_mirel` — attempt 1: Mirel, broad-shouldered 35, low tied brown hair, wolf-fur patched leather, upright spear and snare loop. Refs attached: `apps/client/public/hd2d/npc-wind_mirel.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_mirel.png`.

- `bust-wind_nolan` — attempt 1: Nolan, thin 20, messy straw hair, cold red nose, oversized blue coat, long scarf, hunched arms and trap. Refs attached: `apps/client/public/hd2d/npc-wind_nolan.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_nolan.png`.

- `bust-wind_orla` — attempt 1: Orla, 65, stooped elder, silver crown braid, brown bear-hide cloak, longbow used as staff. Refs attached: `apps/client/public/hd2d/npc-wind_orla.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_orla.png`.

- `bust-wind_hesper` — attempt 1: Hesper, sturdy 55, salt-and-pepper twin braids, cheek scar, gray wolf-fur cloak, plum sweater, lowered torch and medicine satchel. Refs attached: `apps/client/public/hd2d/npc-wind_hesper.png` (except Hesper uses batch-23 `npc-wind_hesper.png`) plus two bust anchors. Raw `raw/bust-wind_hesper.png`.

## night group — busts

All busts 384x384, waist-up, 3/4 right, hard pixel clusters, 3-4 tones, warm top-left, flat magenta. Each generated with matching `apps/client/public/hd2d/npc-*.png` and the two healer portrait anchors; raw sources are in `raw/`.
- `night_pavel`: 45-year-old tall broad survivor, cropped salt/pepper hair, nose scar, plank/leather patched armor, wrapped left arm, raised torch, med kit.
- `night_quinn`: small 25-year-old sandy-haired trader, oversized cream sailcloth coat opened to reveal medicines, knife and rope.
- `night_rhea`: 70-year-old storyteller, loose white hair, cloudy eye, plum layered shawl, seashell necklace, seated and gesturing.
- `night_soren`: 30-year-old survivor, dark teal high-tied hair, torn sleeveless shirt, miner glove, pickaxe and purple crystal.
- `night_talia`: 28-year-old red-haired woman, cracked glasses, pocket jacket, scroll tube, drawing board and charcoal.
- `night_ulric`: stout 50-year-old fisherman, heavy dark beard, gray striped sweater, upright wooden oar.
- `night_vesna`: thin 40-year-old woman, wet black hair, moss dress, blanket, unlit storm lantern, distant haunted gaze.

## tomb group — busts

Each single bust generated with matching standing NPC and the two healer portrait anchors; raw inputs stored in `raw/`. All 384x384 waist-up, 3/4 right, crisp 3-4 tone clusters, warm upper-left, magenta flat background.
- `tomb_wren`: 55-year-old tall thin watchman, silver goatee, dark green robe and flat cap, bell staff and keys.
- `tomb_xan`: short round bald 35-year-old candle seller, saffron robe, brown apron, shoulder pole with candles and incense.
- `tomb_yara`: stern 50-year-old woman, low dark bun streaked silver, red robe with cream trim, ritual hand seal and blank talismans.
- `tomb_zora`: 25-year-old grave keeper, shoulder curls, blue-gray workwear, fallen hood, bamboo broom.
- `tomb_alder`: stooped 65-year-old man, long pale blond beard, brown cloak, curved pole and green lantern.
- `tomb_bram`: huge 40-year-old man, one ear missing, indigo sleeveless tunic, bronze chain, stone fire basin.
- `tomb_cora`: 22-year-old woman, long white side braid, turquoise short cloak, paper lantern held high.
- `tomb_dov`: shy 18-year-old younger brother, short white hair under turquoise hood, hunched around paper lantern.

## cross group — busts

Each was generated individually from its standing NPC sprite plus both healer bust style anchors, then keyed and resized nearest. Raw images in `raw/`.
- `bust-cross_elric` attempt 1: Elric, 50, muscular gate chief, two braided red beard locks, oxidized copper scale armor, miner helmet lamp, heavy hammer. Refs `apps/client/public/hd2d/npc-cross_elric.png` and `ui/bust-sq_healer.png`, `ui/bust-pal_healer.png`.
- `bust-cross_fara` attempt 1: Fara, 30, dark skin, huge curls under orange scarf, pocket overalls, rack of five lamps, pliers. Refs `apps/client/public/hd2d/npc-cross_fara.png` and `ui/bust-sq_healer.png`, `ui/bust-pal_healer.png`.
- `bust-cross_gwen` attempt 1: Gwen, 27, blunt black bob, charcoal gear, mustard short rain cape, kneeling and lowering plumb line. Refs `apps/client/public/hd2d/npc-cross_gwen.png` and `ui/bust-sq_healer.png`, `ui/bust-pal_healer.png`.
- `bust-cross_hale` attempt 1: Hale, lanky 33, long blond hair, stubble, brown coat, climbing rope, points and carries rolled map. Refs `apps/client/public/hd2d/npc-cross_hale.png` and `ui/bust-sq_healer.png`, `ui/bust-pal_healer.png`.
- `bust-cross_ines` attempt 1: Ines, petite 60, short silver hair, coral vest, tall waders, long net and coral basket. Refs `apps/client/public/hd2d/npc-cross_ines.png` and `ui/bust-sq_healer.png`, `ui/bust-pal_healer.png`.

## ship group — busts

Seven individual HD-2D portrait generations, each attached to the matching standing NPC and both healer bust anchors. Raw files are in `raw/`; outputs were keyed and resized nearest.
- `bust-ship_captain` attempt 1: Dorn, heavy 55-year-old captain, curled black beard, broad tricorn, navy gold-button coat, orange fruit. Refs include corresponding `npc-ship_captain.png` and both healer bust anchors.
- `bust-ship_pillar` attempt 1: Kael, 30-year-old tanned navigator, silver ponytail, open white shirt, teal sash, brass sextant and crystal compass. Refs include corresponding `npc-ship_pillar.png` and both healer bust anchors.
- `bust-ship_healer` attempt 1: Lilo, full-figured 35-year-old doctor, coral bun, white sleeves, teal striped apron, oranges and medicine satchel. Refs include corresponding `npc-ship_healer.png` and both healer bust anchors.
- `bust-ship_skill` attempt 1: Zephyr, 45-year-old combat master, eyepatch, asymmetrical shaved black hair, red vest, tactical gesture. Refs include corresponding `npc-ship_skill.png` and both healer bust anchors.
- `bust-ship_shop` attempt 1: Moto, short 25-year-old quartermaster, glasses, green scarf, striped shirt and suspenders, large abacus. Refs include corresponding `npc-ship_shop.png` and both healer bust anchors.
- `bust-ship_smith` attempt 1: Harlo, bald 40-year-old smith, singed beard, big hands, black apron, hammer and hot steel. Refs include corresponding `npc-ship_smith.png` and both healer bust anchors.
- `bust-ship_free` attempt 1: Yuma, 23-year-old traveler, windblown brown hair, wide-brim hat, pale yellow sea dress and light scarf. Refs include corresponding `npc-ship_free.png` and both healer bust anchors.

## Ancient, astral, and tower portrait completion

For every portrait below, attached that NPC's matching full-body sprite from `apps/client/public/hd2d/npc-<id>.png` plus `apps/client/public/ui/bust-sq_healer.png` and `bust-pal_healer.png`. Shared prompt: 384x384 transparent HD-2D pixel-art dialogue bust, waist-up, three-quarter RIGHT-facing, match the exact attached NPC identity and outfit; crisp pixel clusters, hue-tinted dark outline, 3-4 tone ramps, warm top-left light, no text/frame/glow/ground shadow/antialiasing. Generated files were resized nearest-neighbor, alpha thresholded to 0/255, and palette-reduced as postprocessing. Raw generation captures are in `raw/batch23-new-*.png` in generation order.

- `bust-ancient_neth`: tall 45-year-old female guardian, shaved head with abstract tattoos, white stone breastplate with gold edge, brown garment, stern, round shield.
- `bust-ancient_olin`: thin 70-year-old male scholar, cloudlike silver hair, monocle, ink-stained cream robe, stack of books.
- `bust-ancient_perrin`: 28-year-old male archaeologist, sandy fedora, khaki clothes, red scarf, magnifying glass.
- `bust-ancient_sable`: 50-year-old dark-skinned female archaeologist, close-cropped gray hair, plum coat, white gloves, inspecting an antique vessel.
- `bust-astral_joss`: 30-year-old male cloud envoy, long white hair, white-and-gold broad-sleeved robe, thin metal halo, flower branch. Retry prompt explicitly required nose and gaze toward the right.
- `bust-astral_kira`: 65-year-old female sage, gray high bun and crescent ornament, midnight-blue mantle, cloud orb.
- `bust-astral_lars`: 40-year-old male cloud gazer, messy hair and beard, cream nightshirt, gold scarf, relaxed recline.
- `bust-astral_mara`: 26-year-old woman, shoulder-length orange hair, sunset-red dress, luggage, shading eyes.
- `bust-ghost_tove`: 60-year-old gaunt butler, slicked hair, burgundy livery and white gloves, three-branch candle stand.
- `bust-ghost_una`: 20-year-old pale-blue female ghost merchant, floating hair, ragged silver-blue dress, potion tray. Retry prompt explicitly required nose and gaze toward the right.
- `bust-tree_vik`: 35-year-old male guardian, bark armor, branch antlers, autumn leaf mantle, axe.
- `bust-tree_willa`: plump 55-year-old female healer, leaf-decorated brown hair, blue-green knitwear and floral apron, mortar and herbs.
- `bust-tower_yves`: stern 45-year-old male bird messenger, hooked nose, brown-white feather mantle, falcon on gloved arm.
- `bust-tower_zane`: shaved-head 30-year-old monk, ochre robes, large prayer beads, crane balance pose.
- `bust-tower_aria`: childlike 10-year-old girl, blond pigtails, green coat and short overalls, oversized binoculars.
- `bust-maze_bex`: 40-year-old female guide, looped black hair, dark-bronze armor, red half-face scarf, thread spool.
- `bust-maze_cleo`: short stout 50-year-old male merchant, curled mustache, bowler hat, teal coat, compact handcart.
- `bust-maze_dune`: 35-year-old lost man, messy long hair and beard, tired eyes, torn sand cloak, upside-down map.

## Claude review redo — 2026-12-28 (6 assets)

Each bust generation attached exactly its listed new standing sprite plus `apps/client/public/ui/bust-sq_healer.png` and `bust-pal_healer.png`. Bust prompts requested a transparent 384x384 waist-up portrait, 3/4 facing right, large head (about 150 px from head top to chin), source-matched face and costume, crisp dark hue-tinted outlines, 3–4 pixel-art tones, warm upper-left light, and no text/frame/floor/shadow/glow. Raw ImageGen attempts are preserved under `raw/` with the matching asset name. Postprocessing used nearest-neighbor resize, binary alpha threshold, and palette reduction only.

- `bust-desert_aven` (3 attempts): match `npc-desert_aven.png`; calm hospitable 45-year-old man, dark beard, indigo turban, ivory robe, exactly one copper shoulder guard, staff and hanging water gourd. Final uses raw r03.
- `bust-desert_brisa` (2 attempts): match `npc-desert_brisa.png`; sharp 30-year-old woman, teal veil, plum cloak with gold trim, parasol behind shoulder, raised medicine vial. Final uses raw r02.
- `bust-desert_calder` (2 attempts): match `npc-desert_calder.png`; lean 60-year-old bald man, long silver beard, one-shoulder olive tunic, wooden staff across chest, stern but kind. Final uses raw r02.
- `bust-desert_edda` (2 attempts): match `npc-desert_edda.png`; young woman, short red-brown hair, goggles on forehead, cropped light-blue jacket, red flower, Y-shaped divining rod, lively expression. Final uses raw r02.
- `bust-ancient_neth` (1 attempt): match `apps/client/public/hd2d/npc-ancient_neth.png`; clearly feminine 45-year-old guardian, completely shaved head with abstract tattoos, white stone breastplate with gold trim, round shield, regal expression.
- `skill_quake_advanced` (2 attempts): attached `skill_quake.png` for stone palette and `apps/client/public/ui/skill_wave_earth_advanced.png` to distinguish the design. Two oversized clenched stone fists smash downward; broad shockwave and cracked ground throw rubble to both sides; no spikes. Final is an exact 64x64 logical grid enlarged x4 nearest, max 48 colors.
