# G-COHESION — chặng 1b (sửa fx-seat + đo miệng chậu) rồi chặng 2 (ghép cảnh + đo) — 2026-11-18

Claude đã đo độc lập và duyệt: wall 01–03, ledge-mid 01–02, pillar 01–02 + vein, lantern, roots-hang 01–04, decor-07/08, shadow-pot/crop-small (garden-a) và seeds G2 (garden-c). manifest/REVIEW đã cập nhật. Cap l/r: bỏ yêu cầu khớp mép, đầu bệ được che bằng pillar-01/02 (cap cũ giữ làm legacy). Ngưỡng nới có công bố: C1 ±40%, seam ledge <= 8.0.

## Gửi một lượt, làm theo thứ tự
```
TIẾP TỤC G-COHESION. Đọc garden-a/PROGRESS-CODEX.md, garden-a/REVIEW-CLAUDE-20261109.md (mục 2026-11-18), garden-c/fx-seat/review.md, 26-garden-cohesion-prompt.md (mục A7, B, C). KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG, không hỏi lại. Sau mỗi mục ghi 1 dòng vào PROGRESS-CODEX.md. Không sửa asset đã duyệt (garden-b, garden-a G2 đã approved). Gặp 429 thì ghi trạng thái, làm tiếp phần code, rồi quay lại vẽ.

PHẦN 1 — garden-c/fx-seat v2 (Claude từ chối một phần). Giữ NGUYÊN hàng plant-dirt và water-splash (đã đạt). Vẽ lại 3 phần, dùng đúng pipeline (ImageGen nền #FF00FF, pack, defringe, đo; tối đa 8 lượt mỗi phần; không sửa pixel tay):
 1a. pot-seat (4 khung, một lần): hiện chỉ là 3-5 chấm hồng #984148 nên không đọc là bụi đất. Vẽ bụi đất/vụn đất bắn hai bên đáy chậu, màu DÙNG palette đất nâu của chậu/soil (#a8692d/#633514 và một tông bụi sáng hơn), có viền tối cùng loại; khung 1 nén thấp sát đáy, khung 2–3 bụi tỏa ngang rộng ≥100 px, khung 4 tan dần. Hiệu ứng phải đọc rõ ở 1x (không chỉ ở 4x).
 1b. harvest-dirt (4 khung, một lần): bỏ chấm hồng/đỏ #843a48; dùng nâu đất + vài sợi rễ nhỏ kem (#e3b486 giữ được), tông đồng bộ soil.
 1c. soil-collar S/M/L: phải là MÔ ĐẤT liền khối (vòng đất đắp quanh gốc cây, có viền tối và 2–3 mức tô sáng), KHÔNG phải rải chấm. Rộng 56/92/128 px, cao 14–22 px, đáy phẳng-cong đặt khít miệng chậu, phần giữa trống không cần (gốc cây đè lên). Kiểm tra: ghép thử với 3 cây thật (gốc hẹp/vừa/rộng, ví dụ Bạc Hà/Cà Chua/Bưởi) trong chậu Thổ Đào: chân cây phải nằm trong mô đất, ảnh 4x đính vào review.
 1d. Mọi hàng một lần trong anim.json phải loop:false (hiện đang true). Cập nhật manifest status ready_for_claude_review, approved:false.

PHẦN 2 — Đo tỉ lệ ellipse miệng chậu (A6) CHÍNH XÁC: mask miệng = pixel có độ sáng thay đổi >= 15% giữa idle f1 và wet f1 (đất ướt sẫm hơn) nằm trong 60 <= y <= 135; đo bbox (rộng, cao) và tỉ lệ cao/rộng của mask cho cả 10 chậu; ghi vào GARDEN-POT-A6-REVIEW-G2.md; chậu lệch > 20% so với trung vị thì liệt kê + đề xuất (không tự vẽ lại).

PHẦN 3 — Chặng 2 (ghép cảnh + đo), theo 27-garden-cohesion-continue.md mục CHẶNG 2 với thay đổi: (a) ledge không dùng cap; đặt pillar-01/02 che hai đầu bệ (và chỉnh cho pillar đứng chắc trên tầng); (b) dùng asset garden-a G2 đã approved, seeds G2 96x96 pivot (48,84) từ manifest, fx-seat v2 (Phần 1); (c) wall-soil-01 hơi xám: color grade ấm trong cảnh, đo lại C3; (d) bóng chậu = gd-shadow-pot đúng contact_y; mọi cây có soil-collar + bóng gốc đúng cỡ; (e) tools/measure_cohesion.py đủ C1–C8 (đã nới C1 ±40%, seam ledge <= 8.0), xuất bảng + qa JSON; shot.mjs xuất đủ 4 kiểu ảnh + trước/sau vào docs/garden/screens-g2/.
BÁO CUỐI: bảng mục × đạt/không + số đo, file tạo/sửa, ảnh trước/sau, blocker kèm số đo. KHÔNG hạ thêm tiêu chí.
```
