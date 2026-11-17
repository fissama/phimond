# Quà event (P19, D29)

`events.json`: `id → {start, end, title, body?, crystals?, gold?, items?, min_trainer_level?, created_before?}` (thời gian RFC 3339, ví dụ `2026-12-01T00:00:00+07:00`).
Khi nhân vật mở phiên trong cửa sổ `[start, end)` và đủ điều kiện, server gửi **một** thư (khóa `event:<id>`, không gửi trùng). Hết event không xóa thư đã gửi.
Item thưởng phải có nguồn `event`. Không đặt quà cho người chơi thật khi đang thử nghiệm.
