# P02-S01 — Lệnh trận, kết quả và phục hồi kết nối

## 1. Identity / status

- **Sprint:** P02-S01. **Phase:** P02. **Ngày:** 2026-11-18. **Thực hiện:** Claude. **Review:** owner.
- **Trạng thái:** draft — chờ owner duyệt §11 (số của Phòng thủ). Code chỉ bắt đầu sau khi P19 được push.

## 2. Player outcome

Trước: lệnh Phòng thủ không có; trận có thể kéo 300 lượt; đàn 3 quái cho thưởng gấp 3 và vàng không đổi theo cấp; chọn quái đã gục (do phản đòn) thì mất đòn im lặng; một số lỗi hiện tiếng Anh; mất mạng hoặc tải lại giữa trận chưa có bằng chứng an toàn.

Sau: thanh lệnh có thêm Phòng thủ; trận tối đa 50 lượt rồi Hòa rõ ràng; thưởng theo cấp quái với hệ số đàn; đòn tự chuyển sang quái sống; mọi lỗi lệnh trận hiện tiếng Việt kèm lý do; tải lại trang hoặc mất mạng giữa trận vào lại đúng lượt, không mất lệnh, không nhân thưởng.

## 3. Traceability

| Mục | Phần làm trong S01 |
|---|---|
| R01 | Đủ: Phòng thủ, chống gửi thừa, test lệnh trùng / lượt cũ |
| R04 | Một phần: mã lỗi + tiếng Việt cho lệnh trận. Phần hiển thị lý do trên nút: S02 |
| R05 | Đủ phần server + e2e: bốn kết quả + Hòa, resume sau reconnect, finishing blow |
| R07 | Một phần: đổi mục tiêu tự động (D07). Phần nhìn thấy: S02 |
| P02-D02, D05, D06, D07 | Đủ |
| Nợ N11 | Phần "reconnect giữa trận" |
| F01, F04, F06, F07, F08 | Đóng trong S01 |

## 4. Evidence baseline

- Server: `apps/game-server/internal/character/battle_action.go` (`battleAction`), `combat_round.go` (`basic`, `policy`), `battle_methods.go` (`startBattle`), `data/balance/rules.json`.
- Chống trùng hiện có: `transport/live.go` giữ `pendingSet` + receipt theo `request_id` trong store (`HasReceipt`); test `TestUncertainDurableCommitReloadsWithoutReplaying`, `TestConcurrentConnectionsShareRevisionAndDedup` — **chưa có test riêng cho lệnh trận**.
- Client: `apps/client/src/ui/Battle.tsx` (type `Choice`, `busy`, auto loop), `src/net/session.ts`.
- e2e có: chạm → trận → chạy; chọn mục tiêu; auto thắng 2–3 quái; tải lại trang ngoài trận. **Chưa có:** tải lại / mất mạng trong trận.
- Mức bằng chứng: đọc code, chưa chạy.

## 5. Scope / non-goals

**Trong S01**
1. Lệnh `defend` (server + nút client), số theo §11.
2. `battle_turn_cap` = 50; Hòa = quái bỏ đi, không phạt, không thưởng, quái ẩn như các kết quả khác; UI hiện "Hòa — quái đã bỏ đi".
3. Thưởng D06: `battle_gold_base` 8, `battle_gold_per_level` 2, `pack_reward` [1.0, 1.3, 1.6] trong `rules.json`; EXP mỗi quái giữ `battle_xp × cấp`; hệ số đàn theo **số quái lúc vào trận**, áp lên tổng EXP và vàng; EXP-share/nhân EXP P19 áp sau hệ số đàn; vật phẩm rơi không đổi.
4. Đổi mục tiêu D07: đánh thường, skill `enemy_one`, Bắt — mục tiêu gục trước lúc thực thi → quái sống kế tiếp theo thứ tự A→B→C; event `target_changed`. Không còn quái sống → bỏ hành động, không event lỗi.
5. Lỗi lệnh trận có `code` ổn định + câu tiếng Việt (bảng §7); client hiện câu tiếng Việt, không hiện câu thô của server.
6. Test: unit Go cho 1–4; e2e cho lệnh trùng, lượt cũ, tải lại giữa trận, mất mạng trước/sau ack, finishing blow.

**Ngoài S01:** nhịp phát/animation/hiển thị hụt-status (S02); auto nhớ sang trận sau (S03, D04); kiểm 160 loài (S03, D08); cân bằng số (P15); giá Thuốc/Phù theo cấp (P15/P19).

## 6. Behavior contract

| Tình huống | Hành vi |
|---|---|
| Gửi lệnh hợp lệ | Server chạy trọn vòng, trả events + state; client khóa nút tới khi phát xong |
| Bấm 2 lần / auto và tay cùng lúc | Chỉ một lệnh đi; lệnh thứ hai cùng lượt bị từ chối `turn_stale`, client không hiện lỗi đỏ nếu đã có kết quả lượt đó |
| Gửi lại cùng `request_id` (mất ack) | Server trả lại kết quả cũ, không chạy vòng mới, không trừ MP/Phù/thuốc lần 2 |
| Lượt cũ (`turn` ≠ hiện tại) | Từ chối `turn_stale`; client nạp lại state |
| Tải lại trang giữa trận | Vào thẳng màn trận, đúng lượt, HP/MP/trạng thái/quái còn sống đúng; không phát lại event cũ |
| Mất mạng trước khi server nhận | Lệnh chưa chạy; khi nối lại người chơi chọn lại |
| Mất mạng sau khi server chạy xong | Khi nối lại thấy lượt kế tiếp hoặc kết quả trận; thưởng chỉ một lần |
| Đòn kết liễu rồi mất mạng | Nối lại thấy màn kết quả (hoặc đã ở bản đồ) với thưởng đúng một lần trong chat hệ thống |
| Mục tiêu gục trước lượt | Theo D07 |
| Lượt 50 kết thúc chưa phân thắng thua | Hòa |
| Phòng thủ khi đang bị khống chế (ngủ/hóa đá) | Mất lượt như mọi lệnh khác; trói/câm lặng **không** chặn Phòng thủ |

## 7. Data / API / save impact

- Intent `battle.action`: thêm `choice: "defend"`. Giữ nguyên các trường khác.
- Lỗi: `{"code": "...", "message": "<tiếng Việt>"}`. Mã: `turn_stale`, `battle_missing`, `invalid_target`, `skill_not_learned`, `mp_low`, `cooldown`, `bound`, `silenced`, `cannot_capture`, `no_seal`, `item_unavailable`, `unknown_action`, `turn_limit`.
- Event mới: `target_changed` (actor, from, to), `defend` (actor). Event cũ giữ nguyên.
- `rules.json`: thêm 3 khóa D06, `defend_damage_bp`, `defend_mp_bp`; đổi `battle_turn_cap`; bỏ đọc `battle_gold` (giữ khóa để save/config cũ không lỗi).
- Save: trận đang dở trong save cũ (turn > 50) → kết thúc Hòa ở lệnh kế tiếp. Không đổi cấu trúc save. Buff phòng thủ dùng `Buff` có sẵn, hết hạn cuối vòng.

## 8. Presentation contract

- Nút Phòng thủ: cùng hàng nút tròn, icon khiên. **Cần icon mới** → prompt GPT kèm trong S01 (tạm dùng icon `guard` sẵn có nếu có).
- Hòa: banner chữ, đóng như Chạy (1,2 s); thông báo vào chat hệ thống theo luật 2026-11-02.
- `target_changed`: S01 chỉ cần dòng chat trận; hiệu ứng nhìn thấy làm ở S02.
- Không đổi tạo hình, hướng, pivot của actor.

## 9. Acceptance

| # | Given / When / Then | Chứng minh bằng |
|---|---|---|
| A1 | Pet bị 3 quái đánh; When chọn Phòng thủ; Then sát thương nhận vòng đó giảm đúng `defend_damage_bp`, MP tăng đúng, hết hiệu lực vòng sau | Unit Go |
| A2 | Trận tới lượt 50 chưa xong; Then kết quả `draw`, không thưởng, quái ẩn | Unit Go + e2e (ép cap nhỏ bằng env) |
| A3 | Đàn 3 quái Lv8 bị hạ; Then vàng = round((8+16)×1.6)=38, EXP = round(160×1.6)=256 cho pet ra trận | Unit Go |
| A4 | Pet có phản đòn, quái B chết vì phản đòn trước lượt pet, pet đã chọn B; Then đòn vào quái sống kế tiếp, có `target_changed` | Unit Go |
| A5 | Gửi cùng `request_id` 2 lần (lần 1 mất ack); Then một vòng, một lần trừ Phù/MP | Go transport test |
| A6 | Hai lệnh khác `request_id` cùng lượt; Then lệnh 2 `turn_stale`, UI không kẹt | Go + e2e |
| A7 | Tải lại trang ở lượt 3; Then vào lại trận lượt 3, đúng HP/MP/quái sống | e2e |
| A8 | Cắt WebSocket ngay sau gửi lệnh kết liễu, nối lại; Then thưởng đúng một lần, không còn trận | e2e |
| A9 | Lệnh bị từ chối vì thiếu MP; Then thấy câu tiếng Việt, không thấy chữ tiếng Anh | e2e |
| A10 | Owner chơi 5 trận có dùng Phòng thủ, 1 trận tải lại giữa chừng | Manual, ghi `P02-review.md` |

## 10. Failure focus

Nhân thưởng khi lặp lệnh kết liễu; trừ Phù/thuốc hai lần; auto và tay gửi chồng; client kẹt `busy` sau lỗi; trận dở trong save cũ vượt 50 lượt; hệ số đàn tính theo số quái còn sống thay vì lúc vào trận; Phòng thủ cộng dồn với skill `guard` vượt trần.

## 11. Dependencies / decisions

- Gate: P19 push trước (cùng sửa `battle_action.go`).
- **Cần owner duyệt — số Phòng thủ (đề xuất):** giảm **50%** sát thương nhận đến hết vòng, hồi **5% MP tối đa**, thực hiện **đầu vòng** (trước mọi đòn, như Chạy) để có tác dụng ngay. Cộng với skill `guard`: lấy mức mạnh hơn, không cộng dồn (cùng nhóm buff `armor`).
- D01–D08 đã chốt (P02-scope §4.1).

## 12. Delivery / evidence

Commit tách: (1) rules + thưởng D06, (2) Hòa D05, (3) đổi mục tiêu D07, (4) Phòng thủ, (5) mã lỗi + client tiếng Việt, (6) test transport + e2e, (7) docs. Chạy `go test ./internal/...` (trên máy owner/CI), `vitest`, Playwright. Không push `main` khi owner chưa OK (push = auto tag + deploy). Rollback: revert từng commit; khóa `rules.json` cũ vẫn đọc được.

## 13–14. Review gameplay và tuning

Trước S01: owner chơi kịch bản §1 `P02-review.md`. Sau S01: chơi A10, đo thời gian trận và số lần dùng Phòng thủ; kết luận giữ/chỉnh cho số Phòng thủ và hệ số đàn.

## 15. Online / performance impact

Không đổi tần suất intent (một lệnh/lượt). Payload thêm 1–2 event nhỏ. Không thêm truy vấn DB. Không cần đo tải riêng.
