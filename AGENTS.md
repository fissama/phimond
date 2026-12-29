# AGENTS.md

> Phimond — game web HD-2D (client `apps/client` Three.js, server `apps/game-server` Go). Workspace at `/Users/phileanh/rust/phimond`. Read this file on cold-start before any task. Cấu trúc thư mục và chính sách art: [`docs/REPO-LAYOUT.md`](docs/REPO-LAYOUT.md). Client Godot (`apps/game-client`) và client thử `apps/game-web` đã bị xóa (tag `archive/game-client-final`, `archive/game-web-final`).

## Build / Run / Test

```sh
# Build server (cổng 8090 với .env credentials)
cd apps/game-server && go build -o /tmp/phimond-server ./cmd/server

# Start server (sử dụng trực tiếp .env credentials, không qua .env file)
cd apps/game-server && env GAME_METRICS=1 \
  GAME_ADDR=127.0.0.1:8090 \
  GAME_DB_NAME=phimond_reconstruction \
  MYSQL_HOST=philand-philand.i.aivencloud.com MYSQL_PORT=25390 \
  MYSQL_USER=avnadmin MYSQL_PASSWORD='<see .env>' \
  MYSQL_TLS=true MYSQL_TLS_INSECURE=true \
  GAME_DATA_DIR=../../data \
  /tmp/phimond-server > /tmp/p00-serve.log 2>&1 &

# Smoke
curl http://127.0.0.1:8090/healthz    # expect {"service":"Phimond","status":"ok"}

# Canonical check
sh tools/check.sh

# Load harness (opt-in mutation)
env LOAD_ALLOW_MUTATION=1 GAME_API_URL=http://127.0.0.1:8090 \
  LOAD_USERS=10 LOAD_SECONDS=120 LOAD_PROFILE=mixed \
  LOAD_RECONNECT=1 LOAD_RUN_ID=<id> node tools/load_gameplay.mjs

# Client (apps/client): typecheck + unit + build; e2e cần server chạy
cd apps/client && npm run check
cd apps/client && npm run e2e
```

## Required workflow rule — manual validation after every task

**Rule (added 2026-09-24):** After completing any task in this workspace, **always run the latest committed source** so the user can manually validate before continuing. Concretely:

1. `git pull` (nếu upstream có commit mới) hoặc `git fetch` để chắc local đã sync.
2. `git status` để xác nhận working tree clean (sau khi commit/push xong).
3. **Rebuild server với code mới nhất** rồi start trên `127.0.0.1:8090` với `GAME_METRICS=1` (để user thấy stage metrics).
4. Confirm `/healthz` returns 200.
5. Báo lại cho user: server PID, port, log path.
6. Đợi user validate xong mới chuyển task kế tiếp.

**Lý do:** Người dùng muốn manual test sau mỗi task completion (đặc biệt là khi P00 chốt và sang P01); không được để source "chạy cũ" trong khi user đang ở UI thật.

**Cổng mặc định:** server `127.0.0.1:8090`, client dev (Vite) `5180`.
**Log:** `/tmp/p00-serve.log` (server, rotate khi restart).
**Test accounts:** xem `.ai/plan/phases/P00-baseline/evidence/*.accounts.json` (p00_* prefix + cũ hơn ref_*/contact_*).

## Required workflow rule — Phase delivery ritual

**Rule (added 2026-09-25):** Every phase / sprint delivery in this workspace
must follow this 5-step sequence before reporting "done" to the user or
launching the next task:

1. **Implement** — code the phase per its spec; do not edit code outside the
   agreed scope. Spec lives in `.ai/plan/PHIMOND_MASTER_SPEC.md` +
   `.ai/plan/phases/<phase>/` + `.ai/plan/SPRINT_SPEC_TEMPLATE.md`.
2. **Build / test** — rebuild server + run smoke + unit + race tests:
   ```sh
   cd apps/game-server && go build -o /tmp/phimond-server ./cmd/server
   cd apps/game-server && go test -race ./... -count=1
   curl -s http://127.0.0.1:8090/healthz
   # Client:
   cd apps/client && npm run check
   cd apps/client && npm run e2e
   # Map: python3 tools/p01/build_maps.py --check
   ```
   Mọi lệnh phải xanh. Failures are blockers.
3. **Self-review** — re-read `git diff <base>..HEAD`, list what is *actually*
   live (not aspirational). Confirm the implementation matches the spec's
   behavior contract. Be honest about flaky / known issues; do not paper
   over failures.
4. **Handoff package** — invoke the `phimond-phase-handoff` skill. Output
   goes to `.ai/plan/phases/<phase>/handoff-<YYYYMMDD>.md` for the audit
   trail and is also printed so the user can forward it to GPT 6 Astra
   unchanged.
5. **Commit & PR** — commit chỉ file của mình trên nhánh ngắn, push nhánh, mở PR
   vào `main` (tiêu đề dạng `<type>(<scope>): <nội dung>`), CI xanh thì gộp kiểu
   squash. Không push thẳng `main`. Never commit secrets, `.env`, `node_modules`, or
   `.tools/` (already in `.gitignore`).

**Lý do:** Two reasons.
- Handoff package gives GPT 6 Astra (or any other agent) the exact context
  to continue work without re-reading the whole repo.
- Self-review forces honesty: what passes a smoke is *live*; what fails is
  a known issue. The handoff is not marketing copy.

**Handoff format (mandatory — used by `phimond-phase-handoff` skill):**

```
Phase: <ID + name>

Implemented:
- <bullets>

Files changed:
- <bullets>

Architecture decisions:
- <bullets>

Tests:
- <N> passed
- <N> skipped
- <N> flaky: <reason>

Known issues:
- <bullets>

Git diff:
<attach diff / branch / changed files>
```

Diff size policy: inline if ≤ 500 lines, else save to
`/tmp/phase-<id>-<short-sha>.diff` and reference the path.

## Plans / phases

Phase plans ở `.ai/plan/phases/<phase>/`. Master spec ở `.ai/plan/PHIMOND_MASTER_SPEC_PLAN.md` (21 phase, ID stable, NOT execution order; see §5).

Closed phases (cập nhật 2026-09-30):
- **P00 — baseline + measurement** → đã đóng 2026-09-24 (commit `e66350b`). Latency budget FAILED trên dev topology; 50 CCU NOT certified.
- **P10 — pet model foundation** → design phase đã đóng 2026-09-30. Closure report `.ai/plan/phases/P10-pet-model/P10-closure.md`. P10 đã chốt vocabulary (D01–D46), 152-species roster, 23 acceptance scenarios, 8 open register (O01–O08) với owners rõ. P10 **không** bao gồm runtime code, numeric formulas, save migration hay Special server rules — đó là P11/P13/P16/P19/P20.

Active / next:
- **P11 — stats system** → ChatGPT 5.6 Sol đang chạy song song với mình prep P12. Scaffold ở `.ai/plan/phases/P11-stats/`. P11 owner phải đọc `README.md` + `P11-from-P10-handoff.md` trước khi viết design.
- **P12 — world graph + map types + NPC + farm** → owner là Mavis (mình). P12 sẽ tham chiếu P10 glossary, P11 element/role config (khi xong), 152 species IDs đã đóng băng + 8 proposal ID (roster hiệu lực 160; chi tiết ở `.ai/ACTIVE.md`). Schedule: start sau khi P10 closure committed + P11 starts.
- **P01 — movement + collision + portal + encounter** → owner Mavis. Full exit phụ thuộc P12 (per master plan). Một prototype giới hạn được phép bắt đầu khi owner duyệt P12 design baseline và cấp quyền riêng cho Stage 3/scope P01; P12 vẫn mở qua các stages, không coi baseline là closure hoặc cấp quyền toàn P01. Xem P12 scope/Stage gates đã được promotion trong Master trước khi thực thi.

Later (per master plan §5):
- P13 — Skill pet/quái + hệ tương tác
- P19 — Items, EXP share
- P02 — PvE auto 1v3
- P14 — Trang bị pet
- P15 — Level vùng, training
- P20 — Công thức pet, sao
- P03 — Pet management UI
- P16 — Farm, dung hợp, trứng
- P04 — Onboarding, quest
- P05 — Solo alpha (M1)
- P06 — Shared world, 50 CCU
- P07 — Party 3 + PvP (M2)
- P08 — Economy (M3, optional)
- P17 — Cốt truyện chính
- P09 — Release hardening (M4)
- P18 — Truyện phụ

Out-of-scope ongoing work (not blocking P10 closure):
- **P10 pixel-sprite redraw contract** — separate scope, owner-approved 2026-09-30, separate peer ownership. See `.ai/plan/phases/P10-pet-model/P10-redraw-plan.md`. NOT part of P10 design phase delivery.

AGENTS.md version: edited 2026-09-30 to reflect P10 closure + P11 scaffold.

## Conventions

- Prefix shell command bằng `rtk` (or `rtk proxy` nếu wrapper không hỗ trỗ). Nhiều tool cũng có thể gọi trực tiếp.
- Server authoritative: không sửa damage/RNG/capture/reward để che presentation bug.
- DB chỉ dùng `phimond_reconstruction` (từ `.env`). Không touch `philandz`.
- `.env` ignored; **never** commit. Account manifest dùng cho test prefix `p00_*`.
- Art nguồn nặng (~11 GB) nằm trong `art/`; git chỉ theo dõi ảnh final, manifest, prompt, QA và 160 atlas pet đã duyệt (xem `art/.gitignore`). Ảnh trung gian KHÔNG có trên GitHub: backup riêng thư mục `art/`.
- **Mỗi session một nhánh và một worktree riêng**, để không dính file dở của nhau: `git fetch && git worktree add ../phimond-wt/<tên> -b <nhánh> origin/main`, xong việc thì `git worktree remove`. Nhánh sống 1–3 ngày.
- Gộp vào `main` không lên live, chỉ chạy test (và lên bản thử khi đã dựng). Lên live là hai nút `release` rồi `rollout`, **chỉ owner bấm hoặc ra lệnh**. Xem `docs/RELEASE-PROCESS.md`.
- PR có file trong `migrations/` hoặc đổi cách lưu nhân vật phải ghi rõ: đây là bản cập nhật phải bảo trì (`docs/MAINTENANCE.md`). Migration chỉ thêm, không xoá hay đổi tên trong cùng bản.

## Roles of agents

Các task beads (khi chia nhỏ) ưu tiên 3 workers song song:
- **Code** (worker): sửa Go internal; chạm `apps/game-server/internal/{transport,character,persistence}/`.
- **Docs** (worker): chỉ `.md` files; không đụng code.
- **Operational** (worker): chạy server + load + e2e client; tạo evidence trong `evidence/`.

Khi chạy parallel, **mỗi worker owns file scope riêng** để không revert chéo. File scope conflict (cùng file được 2 worker edit) phải sequence hoặc gộp vào 1 worker.

## Reconnect / refresh thường gặp

```sh
# Stop server đang chạy (nếu cần)
lsof -iTCP:8090 -sTCP:LISTEN -n -P | awk 'NR>1 {print $2}' | xargs -I{} kill {}

# Re-run server sau khi code đổi
cd apps/game-server && go build -o /tmp/phimond-server ./cmd/server
cd apps/game-server && env GAME_METRICS=1 GAME_ADDR=127.0.0.1:8090 \
  GAME_DB_NAME=phimond_reconstruction \
  MYSQL_HOST=philand-philand.i.aivencloud.com MYSQL_PORT=25390 \
  MYSQL_USER=avnadmin MYSQL_PASSWORD='<see .env>' \
  MYSQL_DATABASE=phimond_reconstruction MYSQL_TLS=true MYSQL_TLS_INSECURE=true \
  GAME_DATA_DIR=../../data \
  /tmp/phimond-server > /tmp/p00-serve.log 2>&1 &

# Client dev: cd apps/client && npm run dev   (mở http://localhost:5180)
```

## Required skill — phimond-gamedev

**Rule (added 2026-12-15):** Mọi agent (Claude Code, Codex, opencode/MiniMax, GPT) làm việc thiết kế game, art/prompt vẽ, duyệt asset, HUD/UI/UX, render HD-2D, combat feel, cân bằng số, map, hội thoại NPC/quest, âm thanh hoặc QA trong repo này **phải đọc** `.claude/skills/phimond-gamedev/SKILL.md` trước (Codex thấy bản trỏ ở `.agents/skills/phimond-gamedev/SKILL.md`), rồi chỉ mở các guide trong `vendor/` mà bảng định tuyến chỉ tới. Mục "Luật Phimond" của skill thắng guide vendor khi mâu thuẫn; `AGENTS.md` và quyết định owner trong `.ai/` thắng skill. Hướng nghệ thuật: HD-2D kiểu Octopath Traveler, style bible ở `.ai/design/hd2d-art-master-plan.md`. Nguồn/license các guide: `.claude/skills/phimond-gamedev/VENDORED.md`.
