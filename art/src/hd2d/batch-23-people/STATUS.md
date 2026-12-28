# batch-23-people

74/74 đã duyệt và cài vào game (2026-12-28). Không vẽ lại hình nào, xem [REVIEW-CLAUDE.md](REVIEW-CLAUDE.md).

## Claude review redo — 6 requested assets

- Replaced only `bust-desert_aven.png`, `bust-desert_brisa.png`, `bust-desert_calder.png`, `bust-desert_edda.png`, `bust-ancient_neth.png`, and `skill_quake_advanced.png`.
- Self-match against the requested standing sprite: Aven — dark beard, indigo headwrap, ivory robe, single copper shoulder guard, staff and gourd match; Brisa — dark hair under teal veil, plum/gold cloak, parasol, raised vial match; Calder — bald head, long silver beard, olive one-shoulder tunic, horizontal staff match; Edda — short red-brown hair, forehead goggles, blue jacket, red flower, Y rod match; Neth — clearly feminine face, completely shaved scalp with abstract tattoos, white/gold stone armor and round shield match.
- `skill_quake_advanced` shows two large clenched stone fists striking down into cracked ground with a broad outward shockwave; no spikes. 32px preview checked on dark and light.
- Targeted checks pass: `LÔ desert: có 4/4 file, LỖI 0`; `LÔ ancient: có 5/5 file, LỖI 0`; `LÔ icon: có 3/3 file, LỖI 0`.
- Full check after redo: `LÔ all: có 74/74 file, LỖI 2`. The remaining checker findings are in protected, already-installed assets `npc-beach_guide` (50 colors) and `bust-cross_ines` (12 edge-color pixels). They were left untouched per instruction.
- Review outputs: `review/redo6.png`, `review/redo6-4x.png`, and `review/skill_quake_advanced-32-preview.png`.
