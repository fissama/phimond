# P02 — PvE auto: một pet đấu ba quái

- **Mở:** 2026-11-18 (owner: "start P02"). **Trạng thái:** OPEN — giai đoạn thiết kế/khảo sát. Chưa sửa code combat.
- **Master spec:** [§6 P02](../../PHIMOND_MASTER_SPEC.md#p02--pve-auto-một-pet-đấu-ba-quái), R01–R08.
- **Phụ thuộc trước exit:** P01 (đóng có nợ 2026-11-13), P11 (đóng), P13 (đóng), **P19 (chưa đóng)**. P02 không được đóng trước P19.
- **Ràng buộc chạy song song với P19:** P19 có 10 commit local chưa push, đã sửa `battle_action.go` (bảng rơi, chia/nhân EXP). Chỉ bắt đầu code P02 sau khi P19 được push, để không chồng sửa cùng file.

## Tài liệu

| File | Nội dung |
|---|---|
| [P02-scope.md](P02-scope.md) | Khảo sát code hiện tại so với R01–R08, khoảng trống, câu hỏi cần owner chốt, đề xuất sprint |
| [P02-review.md](P02-review.md) | Báo cáo review gameplay bắt buộc (đầu/giữa/cuối phase) |

## Bước tiếp theo

1. Q01–Q04, Q06, Q08 đã chốt (P02-D01…D06); còn Q05, Q07 trong `P02-scope.md` §4.
2. Owner chơi lại trận ở Bìa Rừng / Rừng Sâu (review đầu phase, `P02-review.md` §1).
3. Viết `P02-S01-spec.md` sau khi chốt.
