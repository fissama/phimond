# Phimond — Cơ chế chiến đấu hiện tại và định hướng

- **Cập nhật:** 2026-11-27, theo code `main` sau P02 (chưa push). Số liệu: `data/balance/rules.json`; code: `apps/game-server/internal/character/{battle_action,combat_round,combat_cast,combat_core}.go`, client `apps/client/src/ui/Battle.tsx`.
- Đây là **core gameplay**; mọi phase đụng trận (P15, P07, P14, P16, P20) đọc file này trước và cập nhật khi đổi luật.

## 1. Luật hiện hành (tóm tắt)

| Mảng | Luật |
|---|---|
| Vào trận | Chạm quái hoang. Pet đầu đội ra trận một mình vs **2 quái (40%) / 3 quái (60%)** cùng loài, cùng cấp. Cấp quái = cấp người chơi +1 − (0..2), kẹp theo dải cấp map. Quái hoang ×0,6; đàn ×0,55 / ×0,4 mỗi con (tạm, P15) |
| Lượt | Chọn 1 lệnh → server chạy trọn vòng. Thứ tự theo SPD hiệu lực giảm dần (hòa: hạng ngẫu nhiên cố định). Mỗi quái 1 đòn/vòng, AI = chính sách Tự động. Cuối vòng: độc/bỏng, hồi theo nhịp, trừ hạn hiệu ứng. Trần **50 lượt** → Hòa |
| Lệnh | Tấn công (0 MP, vô hệ) · Kỹ năng (6 ô, MP, hồi chiêu, bậc) · **Phòng thủ** (đầu vòng, −50% đòn trực tiếp, +10% MP) · Bắt (1 Phù Ấn) · Vật phẩm (HP/MP) · **Tự động** (hồi khi < 40% → giải trừ → skill sát thương kỳ vọng cao nhất → đòn thường vào con yếu nhất; nhớ sang trận sau, tự dừng < 25% máu) · Chạy (luôn thành công, đi trước). Mục tiêu gục trước lượt → tự chuyển con sống kế tiếp |
| Sát thương | ATK/MAG × uy lực × 100/(DEF+100) × khắc hệ × bạo kích × hệ số quái hoang × Phòng thủ. Trúng 95% (mù 75%), bạo kích 5% ×1,5, **không dao động ngẫu nhiên**. Xuyên giáp, khiên (1 khiên/đơn vị) |
| Khắc hệ | Hỏa > Phong > Thổ > Thủy > Hỏa (×1,25 / ×0,8); Quang ↔ Ám khắc hai chiều ×1,25; Vô trung tính |
| Buff/debuff | Mỗi chỉ số: buff mạnh nhất + debuff mạnh nhất, chặn tổng ±50% |
| Trạng thái | Khống chế: ngủ (bị đánh thì tỉnh), hóa đá, hỗn loạn (+ miễn khống chế ngắn sau đó). Hạn chế: trói (chặn vật lý), câm lặng (chặn phép). Debuff: chậm, mù, xui, suy nhược. DoT: độc, bỏng. Có lợi: khiên, hồi sinh lực, phản đòn. Kháng trạng thái theo pet |
| Bắt | gốc loài × (1 + % máu mất × 2,5) × hệ số chênh cấp (0,4–1,2) / sao; +12% khi quái dính trạng thái; trần 95% |
| Kết quả | Thắng / Bắt / **Thua khi pet đầu gục** (về điểm hồi sinh, hồi đầy) / Chạy / Hòa |
| Thưởng | EXP/quái = 20 × cấp; vàng/quái = 8 + 2 × cấp; cả trận × hệ số đàn 1,0/1,3/1,6. Lên cấp cần cấp × 25 EXP; cấp tối đa theo sao 60–100. Chia EXP (Tinh Thạch): 2 pet dự bị nhận 100%. Đồ rơi theo bảng P19c, túi đầy → hòm thư. Thông báo chỉ ở chat hệ thống |
| Trình bày | Đội hình chữ V "> <"; clip động tác 0,8 s (đánh/phép/gục one-shot), số sát thương ở khung chạm, ×2; 18 bảng FX; chữ nổi; icon trạng thái; nút khóa ghi lý do |

## 2. Định hướng owner chốt (2026-11-27)

| # | Chủ đề | Quyết định | Phase |
|---|---|---|---|
| C1 | Độ khó | Đánh quái thường giữ **đơn giản, để farm EXP** — không thêm cơ chế phức tạp cho quái thường. Độ khó đến từ **cấp quái tăng theo từng map** và **map đặc biệt có boss + quái khó** | P15 (cấp/độ khó vùng), P04/P17 (map đặc biệt) |
| C2 | AI quái thường | **Giữ như hiện tại**: ưu tiên kỹ năng tấn công. Chỉ **boss, quái đặc biệt, quái sự kiện** mới có AI/cơ chế khó | P15 (boss), sự kiện |
| C3 | Đội 3 pet | Mục đích: **farm** (chia EXP) và **PvP 3v3** về sau. Không đổi pet giữa trận PvE (giữ P02-D03) | P07 (PvP) |
| C4 | Party | Party tối đa **3 người**; khi đánh quái, **pet đầu của mỗi người** cùng ra trận (party 3 người = 3 pet của 3 người). Kỹ năng lên đồng đội / buff đội dành cho **PvP và PvE theo party** | P07 |
| C5 | Nhịp/cân bằng | Tiên Chưởng ~17 lượt/trận, EXP ~1,3 cấp mỗi trận đàn, số Phòng thủ/hệ số đàn/vàng: **P15 cân lại** | P15 |
| C6 | Phòng thủ | Chỉ phục vụ **đánh tay**; Tự động không dùng. Không thêm "đi trước lượt sau" | — (giữ D09) |
