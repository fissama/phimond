# P20 — Closure (2026-12-23)

**Kết luận: ĐÓNG (owner chốt 2026-12-23).** Đạt ở mức test tự động và soát ảnh; owner chưa chơi thử tay. S01–S05 đã lên origin/main; ba commit S06 (`12dfbc8f6`, `6465eec4a`, `4e035805d`) **chưa push**, phát hành chung với P16.

## Đã làm

| Bước | Kết quả |
|---|---|
| S01 | Học công thức từ bản vẽ trong túi, theo nhân vật, dùng lâu dài; học trùng bị từ chối, không mất bản vẽ; tắt cách học 30 vàng |
| S02 | Nâng sao theo loài đích: hai con kém một sao, một con cùng tộc, Lv20, 20 vàng + 1 Hồn Hợp Thành (phí tạm, P16 thay) |
| S03 | 11 map đang chạy rơi ngẫu nhiên bản vẽ 1★, 1,5% mỗi quái; server chặn sai sao so với nhóm map |
| S04 | Màn Menu → Công thức: 160 loài, đã học / có bản vẽ / chưa có, cách dung hợp, nơi có bản vẽ, học tại chỗ |
| S05 | Chuỗi Lv20 "Dấu Khắc Trên Cát" → Lão Sư Haru → "Rễ và cành" ra pet 2★ theo nhánh khởi đầu |
| S06 | Bản vẽ 5★ và 19 thần thú (gồm 4 thần thú 4★) chỉ từ sự kiện/admin; chặn ở quái, quầy, tiệm Tinh Thạch, nhiệm vụ, mốc, hộp quà; [review](P20-review.md) |

Làm kèm theo yêu cầu owner: miễn chạm quái 2 giây sau khi bấm Chạy.
Quyết định P20-D01…D10 và số liệu: [scope](P20-scope.md).

## Exit gate

| Điều kiện (master spec P20) | Kết luận |
|---|---|
| Học một lần, mất đúng một bản, còn quyền sau khi vào lại; học trùng/gửi lại không mất đồ | Đạt: `blueprint_test.go`, `blueprint.spec.ts` |
| 1★–4★ có nguồn hợp lệ | **Đạt một phần:** 1★ rơi ở 11 map; 2★ chỉ từ nhiệm vụ; 3★, 4★ đã có luật và tỉ lệ nhưng chờ dựng map |
| 5★ chỉ event/admin, không rơi từ quái | Đạt: `TestHighBlueprintOnlyFromEvents` |
| Dữ liệu công thức không mồ côi | Đạt: mọi loài thường 2★–5★ có bố mẹ cùng tộc (`TestEveryNormalTargetReachable`) |
| Một công thức dùng được nhiều lần; từ chối chưa học, sai pet, thiếu đồ | Đạt cho nâng sao: `starup_test.go`. Cường hoá và thần thú: P16 |

**Test:** Go toàn bộ đạt (`-race` trước hai chỉnh sửa validator cuối; sau đó chạy lại không `-race`); client 113 vitest, build đạt; e2e Chromium 38 đạt, 3 bỏ qua (sau S04; S06 không đổi client). **Chưa chạy:** MySQL thật, iPhone/Safari; chưa xem được kết quả CI phát hành.

## Chuyển sang phase khác

| Việc | Phase |
|---|---|
| Công dụng cho bản vẽ 1★ (cường hoá), công thức thần thú, phí theo bậc | P16 |
| Tiệm Tinh Thạch có bán **vật liệu** dung hợp thần thú không (D30 cho phép, hiện chưa bán): hỏi lại owner | P16 |
| Danh mục báo "đã đủ bố mẹ" (R06) | P16 |
| Nối nguồn rơi 2★–4★ khi dựng map: thêm bảng `blueprint_star` và nhóm map trong `mapBlueprintStar` | P01/P12 khi dựng map |
| Nhiệm vụ tặng 3★ (Lv41), 4★ (Lv61); nhiệm vụ phụ thưởng ngẫu nhiên 2★/3★. Loài theo nhánh đã có trong `rules.json` | P04/P17 |
| Cốt truyện chính không bắt buộc pet 5★ | P04/P17 |
| Sự kiện 5★ đầu tiên: kèm Tinh Thạch, xử lý người đã học loài đó | Khi soạn sự kiện |
| Chơi thử tay chuỗi Lv20 và danh mục trên iPhone | P05 |
