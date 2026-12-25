# P15 — Level quái theo map và tiến trình luyện pet

- **Trạng thái:** ĐÓNG 2026-12-15 — [closure](P15-closure.md). S00 scope, S01 luật EXP/bãi cấp vào runtime, S02 kinh tế + phục hồi, S03 dải cấp toàn thế giới + quái gác/mật thất, S04 hành trình account sạch + mô phỏng tới Lv199.
- **Bổ sung 2026-12-25:** [S05 — độ khó Lv130–200](P15-S05-endgame.md): quái mạnh dần, phạt chênh cấp, map ẩn khó hơn, bù EXP.
- **Scope:** [P15-scope.md](P15-scope.md).
- **Công cụ:** `tools/p15/pacing_sim.py` (nhịp luyện theo `data/`), `tools/p15/economy_report.py` (kinh tế từ số đo engine), `tools/p15/build_world_levels.py` (sinh `data/world/levels.json`, `--check` để kiểm).
- **Đo bằng engine (chạy theo yêu cầu):** `P15_SIM_OUT=/tmp/p15sim.json go test ./internal/character -run TestP15CombatSample -count=1`; `P15_JOURNEY_OUT=/tmp/p15journey.json go test ./internal/character -run TestP15Journey -count=1 -v`.
- **Phụ thuộc:** P12, P02, P19 đã đóng. P14 code xong, đóng cùng P03.
