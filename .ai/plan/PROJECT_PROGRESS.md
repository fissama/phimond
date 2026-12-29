# Phimond — Tiến độ dự án

**Cập nhật:** 2026-12-29.
**Nguồn phạm vi/phụ thuộc:** [Master spec §5](PHIMOND_MASTER_SPEC.md#5-roadmap-và-phụ-thuộc).
**Điểm vào công việc:** [ACTIVE.md](../ACTIVE.md).

## Tình hình ngày 2026-12-28

**Người chơi đang chơi `v1.1.1` (2026-11-19).** Mọi thứ làm từ đó tới nay chưa tới người chơi, vì CI phát hành hỏng từ 2026-12-02. Bản sửa CI nằm ở nhánh `fix/release-layers`, chưa gộp vào `main`.

| Nơi | Đang có gì |
|---|---|
| Live | `v1.1.1`: 11 map, chưa có trang bị, vật phẩm mới, bản vẽ, trứng |
| `origin/main` (`13810ade6`, 28/12) | Mọi phase tới P16, map tới Lv200, P04, cốt truyện Chương 1–6, vườn v3, P06 (tắt mặc định). **Có lỗi hỏng lưu nhân vật cũ, không được phát hành** |
| `main` trên máy owner | Thêm bản sửa lỗi lưu, công cụ thử tải, diễn tập nâng cấp, vườn Triều Mạch. Bản đã kiểm trọn: `61c94dd9f` ([kế hoạch v1.2.0](../../docs/RELEASE-v1.2.0.md)) |

**Đang làm song song:** cốt truyện P17 · vườn Căn Mạch Linh Viên v3 · câu cá FSH (bản thử riêng) · Codex vẽ `batch-23-people` và [đơn Chương 3](phases/P17-campaign/P17-S02-art-order.md).

**Thứ tự làm tiếp (owner duyệt 2026-12-28):**

1. Owner chơi thử từ tài khoản mới, trên máy tính và iPhone; phát hành theo [P16 closure](phases/P16-breeding/P16-closure.md); đóng P16 và P04.
2. P05 hoàn thiện bản chơi đơn, cùng P21 nhịp chơi hằng ngày.
3. P06 thế giới chung → P07 party và PvP.
4. P09 kiểm định → P18 truyện phụ → P08 kinh tế, bang hội (tuỳ chọn).

P17 cốt truyện chạy song song từ bước 1 tới hết bước 3. Lý do và hướng mở rộng: [master spec §5.3](PHIMOND_MASTER_SPEC.md).

**Chưa ai kiểm:** iPhone/Safari thật · nghe âm thanh · MySQL và cụm máy thật với bản mới · tải 50 người cùng lúc. Lượt e2e trọn bộ gần nhất trên `main`: `61c94dd9f` (29/12), 77 đạt, 3 bỏ qua, 1 quá giờ khi máy chạy dồn và đạt khi chạy riêng.

**Nợ thiết kế:** vàng mỗi giờ giảm từ Lv130 trở lên, chưa bù · sau Lv24 chưa có nhiệm vụ nào ngoài cốt truyện, nên bản vẽ 3★ và 4★ chỉ có từ rơi đồ, chưa có nhiệm vụ tặng · đường EXP 4★ tới Lv189 đo được khoảng 429 giờ.

## Hoàn tất có bằng chứng

| Phạm vi | Kết quả | Bằng chứng |
|---|---|---|
| P00 baseline | Đã đóng 2026-09-24, commit e66350b | [P00](phases/P00-baseline/README.md); latency budget dev FAILED, 50 CCU chưa được chứng nhận |
| P13 skill design | Đã đóng 2026-10-20 | [Closure](phases/P13-skills/P13-closure.md); V7.1 hash 57c07796…; chi phí vàng/pacing thuộc P15/P19 |
| P10 pet model design | Đã đóng 2026-09-30 | [Closure](phases/P10-pet-model/P10-closure.md); 152 species baseline (roster hiệu lực 160, xem bảng số liệu ở [ACTIVE.md](../ACTIVE.md)), 8 Race, D01–D46, 23 acceptance scenarios |
| P10 redraw art riêng | **160/160 CLOSED —100%art**, owner-approved2026-10-21 | [160-art closure](phases/P10-pet-model/P10-redraw-closure-160-20261021.md); nhóm4★–5★ **56/56** |

## Trạng thái roadmap còn lại

Các trạng thái dưới đây theo tài liệu có trong workspace; chưa có closure không
đồng nghĩa một owner bên ngoài chưa làm việc. Không suy ra % implementation từ
số file hoặc số atlas. ID phase giữ nguyên, thứ tự theo master plan.

| Phase | Trạng thái / đầu ra tiếp theo |
|---|---|
| P11 stats | Design **ĐÓNG 2026-10-12** theo master §5 ([closure](phases/P11-stats/P11-closure.md)); runtime áp vào v1.0.0. Dòng cũ "Scaffold NOT STARTED" đã lỗi thời (sửa 2026-11-17) |
| P12 world | **ĐÓNG 2026-10-17** (owner exit review). Stage 2 đóng 2026-10-14; Stage 3 đóng 2026-10-16 (Three.js, ADR-0001; iPhone high ~60 FPS); Stage 4 và 5 đóng 2026-10-17 (validate.py 17/17, 12 mục hoãn có chủ, R05 tạm duyệt, R06 chỉ đo iPhone high). Chi tiết: `phases/P12-world/P12-closure-checklist.md` |
| P01 world slice | **ĐÓNG CÓ NỢ 2026-11-13** (owner chốt). v1.0.0 golive 2026-11-05, v1.1.0 (Đợt B1, 11 map) tag 2026-11-10; đo hiệu năng và test thiết bị thật chuyển thành nợ N07–N13; Bãi biển là cập nhật nội dung sau. **B3 Mỏm Đá Gió và B4 mọi map còn lại (Lv25–200, bốn tháp) xong code 2026-12-24, đã lên origin/main, chưa phát hành**; 53 NPC ngoài thành có hình riêng; 17 map chờ luật chơi. Chi tiết: `phases/P01-world/P01-closure.md`, `P01-B3-windrock.md`, `P01-B4-high-regions.md` |
| P19 items | **Đã đóng 2026-11-26; P19e đóng 2026-12-02** (E1: 30 vật phẩm dùng được; E2: 160 bản vẽ; E3: nguyên liệu rèn + đá cường hoá, tỉ lệ rơi 0 chờ P20/P14). Đã lên origin/main (đẩy 2026-12-02). [Closure P19](phases/P19-items/P19-closure.md) · [Closure P19e](phases/P19-items/P19e-closure.md) |
| P02 PvE | **ĐÓNG 2026-11-27** ([closure](phases/P02-pve/P02-closure.md)): S01–S03 + tặng đòn khi chọn pet + 12 FX + 7 icon trạng thái + căn chân 5 loài; Go/vitest 60/e2e 24 đạt. Owner miễn chơi thử tay/đo iPhone (chuyển P05/N09). Đã lên origin/main (đẩy 2026-12-02); owner xác nhận đóng 2026-12-14 |
| P14 equipment | **Đã đóng 2026-12-15** (owner chốt; đã lên origin/main). 6 ô, rèn/cường hoá/phân giải ở Thợ Rèn Gorun, đồ đúng sao, trả đồ qua thư; dòng chính % có thêm phần cộng thẳng nhỏ (owner 12-15). Chơi tay → P05, cân bằng số → P15/P19. [P14 closure](phases/P14-equipment/P14-closure.md) · [design](phases/P14-equipment/P14-design.md) |
| P15 training | **Đã đóng 2026-12-15** (chờ owner xác nhận; đã lên origin/main) — [closure](phases/P15-training/P15-closure.md). EXP theo bậc sao (1★ tới Lv60 ~9,6 giờ, 5★ đặc biệt tới Lv100 ~62 giờ); mỗi bãi một loài một cấp, EXP theo chênh cấp từng pet; dải cấp 45 field + 200 tầng + 4 mật thất trong `data/world/levels.json` có validator; quái gác/mật thất thưởng riêng; kinh tế đo bằng engine, phục hồi không kẹt; hành trình account sạch → dung hợp đầu 3,5 giờ (1,75 giờ có EXP share) với map Lv1–10. **Bổ sung S05 (2026-12-25, chưa push):** quái Lv130+ mạnh dần, phạt chênh cấp, map ẩn Lv190–200 khó hơn ([S05](phases/P15-training/P15-S05-endgame.md)) |
| P20 recipe | **Đã đóng 2026-12-23** (owner chốt). Học bản vẽ, nâng sao, danh mục công thức, nguồn rơi 1★, nhiệm vụ tặng 2★; bản vẽ 5★/thần thú chỉ từ sự kiện và admin. S01–S06 đã lên origin/main. Nguồn rơi 2★–4★ có trong P01-B4 (đã lên origin/main); chơi tay → P05. [Closure](phases/P20-recipe/P20-closure.md) · [Scope](phases/P20-recipe/P20-scope.md) · [Review](phases/P20-recipe/P20-review.md) |
| P03 pet UI | **Đã đóng 2026-12-15** (owner chốt; đã lên origin/main). Kho 30 chỗ (+10/Chuồng Mở Rộng, tối đa 100), Thẻ Đặt Tên, danh sách/chi tiết linh thú làm lại, 160 atlas, giám định + bàn dung hợp ở Lão Sư Haru (chỉ cần bản vẽ + cấp + vật phẩm), phả hệ. Art Codex theo dõi riêng; học bản vẽ → P20; dung hợp đầu-cuối → P16; chơi tay/chấm R07 → P05. [P03 closure](phases/P03-pet-ui/P03-closure.md) · [S03 + R06](phases/P03-pet-ui/P03-S03-R06-20261214.md) · Màn túi/trang bị/thợ rèn/cửa hàng làm lại 2026-12-22: [UXR](phases/UXR-ui-refresh/UXR-menu-refactor-20261222.md) |
| P16 breeding | **Code xong S01–S05, đã lên `main` 2026-12-23**, lượt soi khó tính và art xong 2026-12-24. **Chưa tới người chơi:** CI phát hành hỏng từ 2026-12-02, cần gộp `fix/release-layers` và chạy migration theo [closure](phases/P16-breeding/P16-closure.md). Đã diễn tập nâng cấp từ `v1.1.1` không mất dữ liệu. Chỉ còn owner chơi thử và phát hành. **Luật mới (2026-12-25, chưa push):** chỉ bắt được linh thú 1★; Rương Linh Thú 2★–4★ vẫn bán bằng Tinh Thạch (P16-D11, D12). [Handoff](phases/P16-breeding/handoff-20261224.md) · [Bàn giao](phases/P16-breeding/P16-S02-S05-20261223.md) · [Review khó tính](phases/P16-breeding/P16-review-kho-tinh-20261224.md) · [Design](phases/P16-breeding/P16-design.md) |
| P04 onboarding | Đợt 1, 2 xong code; đã sửa theo ba lượt chơi khó tính (24–25/12), thêm 11 việc phụ Lv10–19. **Còn:** owner chơi nghiệm thu (Đợt 4) và thử iPhone ([kế hoạch](phases/P04-onboarding/P04-fix-kho-tinh-20261224.md) · [handoff](phases/P04-onboarding/handoff-20261225.md)) |
| P05 solo alpha | Chưa nghiệm thu M1. **Đã làm 2026-12-28:** cài game lên màn hình chính điện thoại, chưa thử trên iPhone thật. [Phạm vi và việc còn lại](phases/P05-solo-alpha/P05-scope.md) |
| P06 shared world | **Đang làm, chưa bật cho người chơi** (`GAME_PRESENCE=1`). Có mã: thấy nhau trên map, linh thú đi theo sau lưng, chat map/riêng/bạn bè, kết bạn, chặn, báo xấu; mỗi tài khoản chỉ chơi ở một nơi (luôn bật). Thử 50 người đi lại và chat trong một map đạt trên một máy; **chưa nghiệm thu 50 CCU**. Đã kiểm mất mạng, vào lại, tranh quái, qua cổng cùng nhau; có lọc từ xấu cơ bản. Đo 50 người có trận đánh và MySQL đạt trong sandbox ([số đo](phases/P06-shared-world/P06-S04-load.md)). Còn: ngâm 2 giờ trên máy gần giống bản thật, iPhone, chơi trên bản thử. Cần migration `005_social.sql` khi phát hành. [P06](phases/P06-shared-world/P06-scope.md) |
| P07 party/PvP | Chưa nghiệm thu M2. Thêm 2026-11-27: mời bạn vào party/PvP từ danh sách bạn. |
| P08 economy | Nhánh M3 tùy chọn; chưa có closure. Thêm 2026-11-27: bang hội cơ bản (endgame bang để sau phát hành). |
| P17 campaign | **Đang làm.** Hồ sơ cốt truyện Lv1–200 owner đã duyệt. Mở đầu và Chương 1–6 chơi được trên `main`, Chương 7 kế tiếp ([P17](phases/P17-campaign/README.md)) |
| P21 nhịp hằng ngày | Mới thêm 2026-12-28, chưa bắt đầu ([yêu cầu](PHIMOND_MASTER_SPEC.md)) |
| P09 release | Chưa nghiệm thu M4 |
| P18 side stories | Sau baseline phát hành; chưa có closure |

### Việc ngoài bảng phase

| Việc | Trạng thái |
|---|---|
| Vườn Căn Mạch Linh Viên | Chơi được (60 cây, 10 tầng, đơn hàng ngày). Đang refactor theo [PLAN-v3](../../docs/garden/PLAN-v3.md), giai đoạn 1–2; thăm vườn và hái trộm chờ bạn bè ở P06 |
| Câu cá, Hồ Linh Ngư, Nhà Sáng Đèn (FSH) | Bản thử riêng, **chưa có trong game**. Art 5 lô đã duyệt. Lượt chơi khó tính 2026-12-28 chấm gameplay 6/10, sẵn sàng ghép 3/10. Ghép sau đợt phát hành ([plan](phases/FSH-fishing/FSH-plan.md) · [review](phases/FSH-fishing/FSH-review-kho-tinh-20261228.md)) |
| HDP làm đẹp HD-2D | Đã cài icon kỹ năng, chân dung NPC, hiệu ứng tộc, nhạc nền mọi map. NPC trùng hình đang vẽ lại ở `batch-23-people` (Codex dừng vì hết quota) |

## Atlas sẵn sàng bàn giao, tích hợp chưa nghiệm thu

- [Selected160manifest](phases/P10-pet-model/redraw-kit/owner-atlas-selection-160.json):160 `owner_approved_done`, pin path + SHA-256.
- [Final inventory](phases/P10-pet-model/redraw-kit/completion-20261021/done.json): roster art đủ160species.
- [Mechanical evidence](phases/P10-pet-model/redraw-kit/completion-20261021/mechanical.json):160/160pass, 20 frame/atlas, RGBA 1124×1405.
- Kiểm tra2026-10-21:160selectedpath/hash khớp,304sourcePNG giữ nguyên;68unit testsPASS.0147 được duyệt là PNG+registeredprofile, không phải native170px/drop-inatlas.
- Bước tích hợp: routing bằng ID, lazy loading/cache, pivot và scale theo tier có ngoại lệ theo loài; idle/move loop, attack/cast/die one-shot; test battle layout và độ rõ ở kích thước game.
- Runtime catalog/save migration, công thức stat và luật Special còn theo phase sở hữu; art closure không đóng O01–O08 của P10.

**Không có % hoàn thiện toàn project được chứng nhận.** 100% chỉ áp dụng cho phạm vi redraw160species đã được chủ dự án nghiệm thu.
