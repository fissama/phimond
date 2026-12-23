# Chia việc vẽ map — owner chốt 2026-12-22

| Ai | Vẽ gì |
|---|---|
| **Codex (image_gen)** | mốc map (landmark), vật trang trí (prop, decal, bóng), cây lá, nền xa (backdrop), portal/marker/FX, cảnh thử SCENE |
| **Claude (vẽ bằng code)** | sàn (`floor`) và viền (`edge`) |

- Luật cũ "cấm vẽ asset bằng code" vẫn áp cho Codex và mọi loại khác; chỉ mở ngoại lệ cho sàn và viền do Claude vẽ bằng `tools/art-gen/floors`.
- Dải viền là bụi lá thì tính là **cây lá**, Codex vẽ: `NEW-tower-edge-01`, `REDRAW-astral-edge-03`.
- Codex gặp hàng `floor`/`edge`/`tile` khác (trừ `gd-seal-strip`): bỏ qua. SCENE lấy sàn và viền từ cột `best_candidate`.
- Mọi asset vẫn chỉ là candidate cho tới khi owner duyệt. Lượt đầu của Claude: 115 asset, **owner duyệt 2026-12-23** (`approved: true` trong `claude-code-2026-12-22-r01/qa.json`); cài vào game khi dựng map của từng vùng.  bảng xem `handoffs/review-flat/CLAUDE-FLOOR-EDGE-2026-12-22-{1..5}.png`, góc camera `…-scene.png`.
