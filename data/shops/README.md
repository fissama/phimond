# Quầy shop (P19, D35)

`shops.json`: khóa là id NPC có chức năng `shop` (mỗi NPC một quầy riêng, bán bằng vàng) hoặc `crystal` (quầy Tinh Thạch, mở từ menu, P19c).
Mỗi món: `item` (id trong `items/items.json`, phải có nguồn `shop` hoặc `crystal_shop`) và `price` (> 0).
Server từ chối khởi động nếu NPC shop thiếu quầy, món không cho phép nguồn, hoặc giá bán lại (`sell_price`) không thấp hơn giá mua.
Giá là đề xuất (reconstructed), P15 chỉnh. Thiết kế: `.ai/plan/phases/P19-items/P19-design.md` §5.2.
