# Nguồn vendor của phimond-gamedev

Lọc ngày 2026-12-15. Nội dung trong `vendor/` và `references/extracted/` chép nguyên văn từ
repo gốc (chỉ đổi tên `SKILL.md` → `GUIDE.md` để chúng không tự đăng ký thành skill riêng, và
xoá thư mục `examples/output`). Muốn cập nhật: clone lại đúng repo, chép đè thư mục tương ứng,
ghi commit mới vào bảng.

License: tất cả MIT, trừ awesome-gamedev-agent-skills là Apache-2.0 (bản LICENSE + NOTICE
trong `licenses/`).

## Giữ lại

| Repo (commit) | Giữ | Vì sao hợp Phimond |
| --- | --- | --- |
| Xyloforge/claude-game-skills (`5bbdcce`) | `game-detail-bar` (đủ genre guide), `game-asset-pipeline` | Ngưỡng "giống game đã ship"; prompt vẽ cho ChatGPT, cắt sheet, khung UI co giãn, SFX miễn phí, loop nhạc |
| SillyToolValley/game-ux-ui-skill (`b13b9cb`) | `game-ux-ui-design` | Vòng anchor theo 1 màn game thật (Octopath) — đúng chỗ UI đang bị chê "AI slop". CLI `ui-ref` không đi kèm; làm thủ công theo guide |
| bunhine0452/ai-game-designer (`44eeda0`) | `balance-economy`, `design-review`, `fun-curve`, `gdd-art-direction`; trích `genre-design/…/rpg.md`, `mmo.md`, `playable-prototype/references/anti-slop.md` | Mô phỏng số cho P15/P19/vườn, review thiết kế, nhịp tầng/map, pixel art direction |
| gamedev-skills/awesome-gamedev-agent-skills (`b673603`) | 15 skill, tiền tố `gd-`: rpg, threejs-scene-setup, threejs-materials-lighting, threejs-gltf-loading, web-game-playtest, shader-programming, game-visuals, game-feel, camera-systems, game-ui-ux, dialogue-systems, create-game-assets, audio-design, level-design, game-ai | Đúng stack web Three.js + Playwright và thể loại RPG; guide three.js viết cho r187, Phimond dùng r170 |
| gokayfem/reference-to-game (`6a00e49`) | Trích `style-direction.md`, `validation.md`, `threejs.md` | Khoá style và so với tham chiếu; bỏ CLI/fal.ai |

## Loại bỏ

| Repo / phần | Lý do |
| --- | --- |
| studioigor/ref2game (`da2978f`) | Dựng game 2D mới trên engine WebGL2 riêng, ghi rõ "Not for 3D games"; trùng với game-detail-bar |
| adamlyttleapps/claude-skill-game-assets-enhancer (`07cdd4a`) | Sinh ảnh bằng fal.ai (trả phí, cần API key) và parallax side-scroller; Phimond vẽ bằng ChatGPT/Codex theo style bible riêng |
| reference-to-game: CLI `r2g.py`, fal, runtime | Dùng để dựng game mới từ tham chiếu |
| ai-game-designer: `game-design`, `genre-design` (trừ rpg/mmo), `playable-prototype` | Phimond đã qua giai đoạn concept; prototype HTML không dùng cho client thật |
| awesome-gamedev: Godot, Unity, Unreal, Roblox, Bevy, Defold, LÖVE, Pygame, Ebitengine, Phaser, PixiJS | Sai engine |
| awesome-gamedev: genre khác (FPS, platformer, card, puzzle, roguelike, survival, tower defense, visual novel) | Sai thể loại |
| awesome-gamedev: save-systems, physics-tuning, input-systems, procedural-gen, performance-optimization, ai-behavior-trees, workflows (jam, itch, steam, prototype, game-loop, game-docs), router | Save nằm ở server MySQL; perf guide viết cho engine desktop; Phimond có quy trình docs/phase riêng trong `.ai/` |

Ghi chú: link trong danh sách gốc có 2 repo bị lặp (Xyloforge, bunhine0452) — chỉ lấy một lần.
