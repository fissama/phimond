# P03 · S00 — UXR-0: hệ thống thiết kế và cổng kiểm giao diện

Ngày: 2026-12-02. Thuộc P03-R07 (UI/UX refresh bắt buộc). Plan gốc: `../UXR-ui-refresh/UXR-review-and-plan-20261202.md`.

## Giả định cho 3 câu owner chưa trả lời (đổi được bất cứ lúc nào)
| Câu | Giả định đang dùng | Lý do |
|---|---|---|
| Q2 Máy tính dùng bàn phím, ẩn tay cầm cảm ứng? | **Có** (làm ở UXR-2): ẩn tay cầm và nút Trở về/Chọn khi thiết bị có chuột; WASD/mũi tên, 1–6 trong trận, Esc, I túi | Máy tính hiện mất ~20% màn cho điều khiển cảm ứng |
| Q3 Bỏ "một khung cho mọi bảng" (P1)? | **Có — đã làm ở S00** | Khung riêng đã duyệt (batch 08) đẹp hơn rõ, mỗi bảng nhận diện được |
| Q4 Thứ tự | UXR-0 → 1 (trận) → 2 (HUD) → 3 (túi/tiệm/thư) → 4 (pet/nhiệm vụ) → 5 → 6 | Trận là màn nhìn nhiều nhất |

## Đã làm
- **Khung theo loại bảng** (`skinFor` trong `Overlays.tsx`): túi → `inventory-panel` (da), tiệm NPC và Tiệm Tinh Thạch → `npc-shop-panel` (gỗ đỏ), linh thú → `pet-management-panel` (rừng), nhiệm vụ → `quest-log-panel` (giấy da), học kỹ năng → `skill-learning-panel`, cài đặt → `settings-panel`, còn lại → `panel-large`; hội thoại NPC ở đáy giữ `dialogue-panel`.
- **Token dùng chung** (`style.css`): khoảng cách `--s1…--s5` (4/8/12/16/24), cỡ chữ `--t-xs/sm/md/lg` (12/14/16/20); lề trong theo độ dày khung.
- **Bỏ hình CSS phẳng trong túi:** tab lọc dùng `tab-normal/selected`, nhãn hiệu ứng dùng `toast-panel`.
- **Cổng kiểm giao diện** `tests/e2e/ui-gate.spec.ts` (`npm run ui-gate`): đăng ký → HUD, túi, linh thú, chi tiết pet, nhiệm vụ, hội thoại NPC, tiệm, trận, menu kỹ năng ở 1280×720, 1024×768, 390×844; chặn **tràn ngang** và **chữ xuống dòng từng từ**; báo **vùng chạm < 44 px** trên điện thoại (từ UXR-6 chặn mặc định, cạnh ngắn ≥ 40 và một cạnh ≥ 44; `UI_GATE_STRICT=0` để nới khi dò lỗi). Từ 2026-12-03 cổng còn chụp Tiệm Tinh Thạch, hòm thư và kiểm phím tắt I/J/Esc/2 trên máy tính. Ảnh lưu `test-results/ui-gate/`.
- **Sửa lỗi cổng bắt được (điện thoại):** thanh lệnh trận tràn hai đầu; tên/lời NPC ở tiệm xuống dòng từng chữ; nút đóng 40 → 44 px; lưới túi 5 cột.

## Kiểm chứng (container)
typecheck, 61 vitest; `ui-gate` 3/3; e2e smoke 15/15 (chromium).

## Quy tắc từ nay (mọi màn P03)
1. Không viết hình CSS phẳng bo tròn trong bảng/trận; dùng ảnh trong `public/ui` (xem danh sách trong `ui.json`).
2. Cỡ chữ và khoảng cách lấy từ token.
3. Màn mới/sửa phải qua `npm run ui-gate` ở cả 3 cỡ màn trước khi commit.
