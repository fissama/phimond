# SFX — nguồn và giấy phép (HDP E1)

Tất cả file trong thư mục này lấy từ **Kenney — Interface Sounds 1.0** (www.kenney.nl), giấy phép **CC0 1.0**
(public domain, dùng thương mại được, không bắt buộc ghi công — vẫn ghi ở đây để truy nguồn).

- Bản lấy về: https://github.com/Calinou/kenney-interface-sounds (commit 4596a49e), thư mục `addons/kenney_interface_sounds/`.
- Xử lý: WAV gốc → mono 44.1 kHz, MP3 64 kbps (`ffmpeg -ac 1 -ar 44100 -c:a libmp3lame -b:a 64k`), không cắt/không chỉnh âm lượng
  (âm lượng từng nhóm đặt trong `src/ui/sound.ts` → `SAMPLES`). MP3 thay vì OGG để chạy chắc chắn trên Safari iPhone.

| Sự kiện (`sfx(...)`) | File |
| --- | --- |
| click | click_001–003 |
| open (mở bảng) | open_001–003 |
| close (đóng bảng) | close_001–003 |
| back | back_001–002 |
| confirm | confirmation_001–002 |
| error (intent bị từ chối) | error_004, error_006 |
| select | select_001–003 |
| tick | tick_001–002 |
| coin | drop_002–003 |
| sparkle | glass_002, glass_004 |
| level (lên cấp, nhận/xong nhiệm vụ) | maximize_006, maximize_008 |

Chưa có mẫu ghi thật (vẫn tổng hợp bằng WebAudio trong `sound.ts`): đòn đánh, phép, trượt, thắng/thua, bỏ chạy,
bước chân, cổng dịch chuyển, tiếng gõ chữ hội thoại. Gói thay thế đề xuất: Kenney *Impact Sounds* + *RPG Audio* (CC0) —
máy làm việc không tải được kenney.nl, owner tải zip về thì thả WAV vào `art/src/audio/` để chuyển đổi.
