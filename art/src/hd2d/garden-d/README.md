# Garden-D art

Garden pest art, mutation FX, and the ten-floor underground garden depth kit. New depth assets use the G2 pipeline: built-in ImageGen source, magenta-key/crop, nearest-neighbor packing, defringe and palette reduction only. See each asset folder for raw sources, prompts, QA, repeat previews and review notes.

Depth zones map to floors 1–3 (shallow, garden-a G2), 4–6 (deep), and 7–10 (abyss). The preview is in the **Chiều sâu** tab of `tools/garden_scene`; it includes locked-floor examples, tier plaques, entrance and root-transition previews. The seal gate remains blocked: a 1024×768 atlas with 256×256 cells stores 12 frames, but sealed/breaking/open require 16. No substitute image is marked as the gate.

All garden-d entries remain `approved:false`; assets that pass are `ready_for_claude_review`. To rebuild the review sheet: `python3 tools/build_contact_sheet.py`.
