# Phimond — Master Gameplay Spec & Phase Plan

**Ngày baseline:** 2026-09-23  
**Trạng thái:** Draft v6 — cập nhật định hướng HD-2D, desktop/mobile web và HUD/menu cấu hình ngày 2026-10-09 theo quyết định chủ dự án; giữ các luật gameplay đã chốt. Đây là master spec để chia phase/sprint, chưa phải implementation plan và chưa cấp phép tự triển khai roadmap.
**Mục tiêu:** Phát triển bản reconstruction hiện tại thành một game nuôi linh thú có vòng chơi hoàn chỉnh, điều khiển rõ ràng, combat có phản hồi tốt, giữ cốt lõi game gốc đồng thời phát triển bản sắc HD-2D riêng của Phimond; đạt trải nghiệm online nhiều người chơi với tối thiểu 50 người chơi hoạt động đồng thời trên cấu hình triển khai được kiểm chứng.
**Stack hiện tại:** Godot 4, Go, MySQL, Next.js companion. **Định hướng nền tảng ghi nhận 2026-10-09:** desktop web và mobile web; chưa chứng nhận thiết bị/trình duyệt hỗ trợ. Godot Web là candidate/default hiện tại; P12:D20–D22 đề xuất benchmark Godot 4 Web với Three.js trước chốt renderer production. Benchmark, selection và migration cần phê duyệt riêng.
**Nguồn tham chiếu gốc:** video Pokezoo 4:33 đã được người dùng xác nhận; APK 3.2/8.4 cung cấp asset nhưng có khác biệt phiên bản. Video/asset giữ vai trò bằng chứng về nhận diện và flow gốc; môi trường HD-2D, HUD thích ứng web và menu cấu hình là hướng phát triển riêng được duyệt, không phải phục dựng lịch sử.

## 1. Cách sử dụng tài liệu

**Cập nhật thực thi 2026-09-23:** Đã triển khai nền tảng P00: public combat event/presentation, reconnect no-replay, validation, checks và metrics/load harness. Xem [P00 verification](phases/P00-baseline/P00-verification.md). Các nhận định baseline ban đầu bên dưới được giữ làm lịch sử; kết quả sửa và bằng chứng mới nằm trong báo cáo P00. Tải 10 account hoàn tất nhưng combat p95 1659ms vượt budget; chưa đạt gate online 50 CCU. Các phase sau vẫn cần lập/duyệt phạm vi trước triển khai.

Đây là tài liệu cấp sản phẩm và phase. Mỗi phase mô tả kết quả người chơi cần nhận được, phạm vi lớn, phụ thuộc và exit gate. Các sprint bên dưới chỉ là **cách chia đề xuất**, chưa chốt thời lượng, nhân lực hoặc giải pháp kỹ thuật.

Quy trình: **master spec → phase scope → sprint spec → sprint implementation plan → implement → verify → cập nhật evidence**.

- Mỗi sprint chọn một kết quả chơi được xuyên suốt client/server/data; tránh sprint chỉ “xong backend” nhưng chưa ai dùng được.
- Mỗi requirement có ID ổn định dạng `P02-R03`; sprint dẫn chiếu ID thay vì sao chép toàn bộ master plan.
- Mỗi sprint có implementation plan riêng sau khi khảo sát lại code ở thời điểm bắt đầu. Không coi tên file/hàm hiện tại là thiết kế bắt buộc vĩnh viễn.
- Chỉ đánh dấu phase hoàn thành khi exit gate có bằng chứng; số lượng file/code/test không thay thế kết quả gameplay.
- Thay đổi mục tiêu, economy, schema hoặc lịch sử game phải cập nhật decision log của sprint và master spec.
- Dùng [template sprint](SPRINT_SPEC_TEMPLATE.md) để tách việc. Không bắt đầu thực thi các phase chỉ vì tài liệu này đã được tạo.

## 2. Product contract

### Vòng chơi mục tiêu

Đăng nhập → hiểu nhiệm vụ đầu tiên → khám phá → gặp đúng quái → chiến đấu hoặc bắt → nhận kết quả rõ ràng → xem/đổi/hồi phục/huấn luyện pet → hoàn thành nhiệm vụ → mở vùng mới → luyện hai pet bố mẹ tới điều kiện cấp đã chốt → chọn dung hợp nâng sao hoặc dung hợp bổ trợ → nhận trứng theo nhánh đã chọn → ấp/nở → nhìn thấy con và phả hệ → tiếp tục xây đội mạnh hơn.

Một bản solo alpha được coi là có giá trị khi người chơi mới hoàn thành vòng trên qua UI thật, không cần chỉnh database, gọi lệnh debug hay người phát triển giải thích từng nút.

### Phạm vi bổ sung đã yêu cầu ngày 2026-09-23

- **P10 cập nhật 2026-09-28:** giữ baseline APK 8.4 gồm **152 species / 8 Race / 1★–5★** (135 thường, 17 thần thú). Race là phân loại/điều kiện học hoặc dung hợp; **Element là trục chiến đấu độc lập**, không ánh xạ 1:1 với Race. Tương tác dùng `skill.element` với `target.element`, không có STAB hay bonus stat tự động theo Race. Một số skill có thể dùng chung; pool/eligibility thuộc P13. Dữ liệu: `data/pets/roster_apk84.json`; quyết định chi tiết: `phases/P10-pet-model/P10-design-decisions.md`.
- **Hai nhánh dung hợp:** (1) hai pet cùng sao lên đúng bậc sao tiếp theo khi có hình ảnh pet đầu ra, ít nhất một bố mẹ thuộc hệ tộc đầu ra; (2) dung hợp bổ trợ cho pet chính trở về trứng level 0, giữ pet chính và tăng cường chỉ số/độ cộng. Pet phụ trong nhánh bổ trợ cũng bắt buộc cùng sao; **cả hai nhánh tiêu cả hai pet, giữ bố mẹ trong phả hệ**; không tự mở 6★.
- **Ngưỡng dung hợp lv20** là đủ; luyện cấp cao hơn làm tăng chỉ số theo cấp của bố mẹ, từ đó tạo trứng có chỉ số tốt hơn so với bố mẹ chỉ vừa đạt ngưỡng, khi các yếu tố khác tương đương. Công thức kế thừa và ảnh hưởng riêng của từng bố mẹ chưa chốt.
- **Level cap gốc:** 1★ lv60, 2★ lv70, 3★ lv80, 4★ lv90, 5★ lv100. Pet có độ cộng từ +00 tới +99; cap hiệu lực = cap gốc theo sao + độ cộng, nên 5★ +99 đạt tối đa lv199. Độ cộng khác level hiện tại, sao và số thế hệ; **chỉ mở level cap, không trực tiếp cộng stat**. Cùng level và điều kiện so sánh phù hợp, bậc sao cao có nền chỉ số/tăng trưởng mạnh hơn; chênh level vẫn có ý nghĩa, ví dụ 1★ lv159 mạnh hơn 5★ lv1 về sức mạnh chỉ số, không phải cam kết thắng mọi matchup.
- **Độ cộng (owner 2026-12-23):** độ cộng con = độ cộng bố + độ cộng mẹ + thưởng luyện cấp, tối đa +99; dùng chung cho cường hoá, nâng sao và thần thú, **nâng sao không còn reset về +00**. Công thức và bảng số: [P16-design](phases/P16-breeding/P16-design.md) §2. **+99 vẫn được cường hoá, độ cộng đầu ra tối đa +99**. Không bắt buộc đạt +99 mới được nâng sao. Cả hai nhánh đều tạo trứng lv0, ấp nở thành pet lv1. Không có thao tác đổi build riêng cho 5★ +99; dùng học/thay skill, hoàn nguyên/reroll và cường hoá theo luật chung.
- **Mang tối đa 3 pet.** Pet nở lv1 phải luyện lại từ map level thấp; không thêm sân tập/cơ chế bù level riêng. Có vật phẩm chia EXP giữa pet mang theo, cho phép pet mạnh kéo pet yếu khi có item; không chia EXP miễn phí mặc định.
- **Combat đã chốt:** PvE solo pet đầu danh sách ra trận, chạm quái vào combat auto **1 pet vs 3 quái**; PvP **3 pet mỗi người đấu nhau**; party tối đa **3 người**, mỗi người góp **1 pet** khi đánh quái. Quyền đổi pet trong trận, bố trí/lượt PvP và số quái của encounter party cần phase sở hữu làm rõ; không lấy ba pet mang theo thành ba pet ra trận trong PvE solo.
- **Công thức pet:** vật phẩm có hình pet, dùng một lần để học công thức dùng lâu dài cho dung hợp/cường hoá. Độ hiếm theo sao; công thức 1★–4★ có nguồn rơi từ quái, 5★ **chỉ từ sự kiện hoặc admin gửi**, không rơi từ quái. Tách công thức đã học khỏi pet/vật liệu/chi phí phải tiêu mỗi lần dung hợp.
- Có phase riêng cho chỉ số; skill pet/quái và tương tác tăng cường/khắc chế/triệt tiêu; trang bị pet; map và liên kết; level quái theo map phục vụ luyện pet/max cấp; trang trại riêng từng tài khoản.
- Viết **một tuyến truyện chính gắn với map sau khi hoàn thiện các hệ thống trong phạm vi phát hành**; truyện phụ bổ sung sau. Trước đó chỉ giữ hook/ID quest và mục đích của vùng để tránh sửa topology, chưa viết cốt truyện chi tiết.
- Đây là cập nhật phase, outcome, dependency và exit gate. Chưa chọn bảng hệ, công thức chỉ số/XP/kế thừa/độ cộng, danh sách skill/trang bị, bản đồ cụ thể, nội dung truyện hoặc implementation của bất kỳ phase nào.
- Yêu cầu mới là định hướng sản phẩm ưu tiên khi khác reconstruction cũ; không coi đó là bằng chứng lịch sử. Code/data/save hiện tại giữ nguyên tới khi phase sở hữu có spec và phương án chuyển đổi.

### Nguyên tắc không thương lượng

1. Server quyết định vị trí hợp lệ, ownership, RNG, battle, chi phí, capture, progression và rewards. Client dự đoán chuyển động và trình bày kết quả; không tự tính kết quả gameplay.
2. Runtime hiện hành và default client giữ Godot; Go authoritative. P12:D21 yêu cầu benchmark Godot 4 Web với Three.js trong phạm vi riêng được cấp quyền; không mặc định engine đã chọn trước benchmark. Renderer production/migration phải được chủ dự án phê duyệt sau evidence. Next.js phục vụ tài khoản, bách khoa, planner, journal/phả hệ; không tạo HUD gameplay thứ hai.
3. Giữ tinh thần bố cục/flow gốc dựa trên video: vùng world rõ, HUD ổn định, nút điều khiển và log luôn hiện, panel compact, raster/9-slice đúng tỷ lệ. Được thích ứng kích thước cho desktop/mobile web và bổ sung menu cấu hình; giữ tỷ lệ world trong từng layout, không co giãn méo. Môi trường HD-2D theo quyết định 2026-10-09 được ưu tiên khi khác nền 2D gốc; không chuyển thành dashboard hoặc mobile gacha hiện đại.
4. Mỗi chi tiết fidelity có nhãn: **observed / inferred / reconstructed / unknown**. Không dùng “100%” hoặc % fidelity nếu chưa có thước đo và dữ liệu đủ.
5. Không đổi công thức gameplay chỉ để UI dễ triển khai. Chọn/chuyển ruleset là quyết định riêng, có kiểm thử và kế hoạch giữ save.
6. Chỉ dùng database riêng `phimond_reconstruction` và môi trường test được định danh. Không đụng schema/dữ liệu cũ `philandz`.
7. Các thao tác tiêu thụ pet/tài nguyên phải trình bày rõ điều kiện, đối tượng và hậu quả. Retry/reconnect không được double-spend hoặc nhận thưởng hai lần.
8. Chưa đưa real-money, thanh toán, quảng cáo hay auto-grinding không giám sát vào phạm vi mặc định.

### Chất lượng hình ảnh và thiết kế nhân vật/quái vật

**Quyết định của chủ dự án:** Đồ họa hiện tại chỉ được chấp nhận ở mức **POC**, chưa phải chất lượng cuối cùng để đưa tới player. Không dùng ảnh baseline hiện tại làm mức trần chất lượng hoặc bằng chứng đã đạt release.

**Giữ nguyên lối thiết kế đồ họa nhân vật và quái vật hiện tại:** silhouette, tỷ lệ cơ thể, nét tạo hình, bảng màu nhận diện và phong cách sprite/raster. Được hoàn thiện frame, animation, pivot, hướng nhìn, độ rõ, ánh sáng/hiệu ứng và độ nhất quán; không tự đổi nhân vật/pet sang realistic, model 3D, chibi khác tỷ lệ hoặc vẽ lại làm mất nhận diện. **Môi trường 3D đã được chủ dự án chọn trong định hướng HD-2D ngày 2026-10-09**, tách biệt với việc giữ sprite nhân vật/pet. Các thay đổi art direction khác vẫn cần quyết định riêng của chủ dự án. Lưu bộ ảnh chuẩn của nhân vật/quái vật hiện tại tại P00 để so sánh xuyên các phase.

HUD, map, typography, icon, VFX, audio và chuyển cảnh cần tiếp tục hoàn thiện thành một trải nghiệm nhất quán. Polish không chỉ là trang trí: phải giúp đọc tình huống, chọn hành động và hiểu kết quả tốt hơn, đồng thời đáp ứng frame-time budget. P05 là mốc solo alpha được polish để chơi thử; P09 mới xét chất lượng cuối của bản phát hành đã chọn phạm vi.

### HD-2D và bản sắc riêng — quyết định 2026-10-09

**Art direction đã chọn:** môi trường 3D thật với Godot là runtime/default hiện hành, kết hợp nhân vật/pet sprite 2D hiện có; tham khảo chiều sâu, ánh sáng và vùng nét–mờ kiểu Octopath, không cam kết sao chép toàn bộ hiệu ứng hoặc chất lượng trên mọi điện thoại. Dựng lại môi trường dựa trên nhận diện các map gốc, phát triển phối cảnh, ánh sáng, nước/cây/chuyển động và không khí riêng cho Phimond.

- Giữ core loop bắt–nuôi–luyện–dung hợp–xây đội, luật PvE/party/PvP và server authority đã chốt. Gameplay vẫn là X/Y trên mặt phẳng, map nối bằng portal; độ cao của kiến trúc/cảnh là trình bày, không tự thêm tầng đi lại, nhảy, platforming hoặc luật combat theo độ cao.
- Dùng lại bộ sprite của roster 152 species theo trạng thái nghiệm thu từng asset; không redraw hàng loạt chỉ vì chuyển HD-2D. Điều chỉnh scale/pivot/bóng/vật liệu/animation là tích hợp; sửa art riêng khi có lỗi hoặc yêu cầu mới được duyệt. Candidate đã vẽ không mặc nhiên là art đã duyệt hoặc đã active trong runtime; giữ provenance và nguồn gốc.
- Camera góc nhìn có kiểm soát, phù hợp sprite hiện có; không mặc định xoay tự do hoặc yêu cầu thêm mọi hướng vẽ. Tiền/hậu cảnh có độ mờ chọn lọc để tạo chiều sâu; vùng đang chơi và các bên trong combat phải đủ rõ. Pet ngoài vùng lấy nét có thể mờ, nhưng không làm mất target/HP/trạng thái hoặc tín hiệu quan trọng. HUD, nút và log nằm ngoài blur của world.
- Mobile web là ràng buộc từ thiết kế, không phải port muộn. Godot Web/Compatibility hiện không có DOF camera tích hợp như Forward+/Mobile; P01 kiểm chứng cách tạo blur phù hợp web, không chốt shader/engine thay thế trong master spec. Có thể dùng bóng/ánh sáng tính trước và giảm hiệu ứng động mà vẫn giữ môi trường 3D thật.
- Trước sản xuất hàng loạt môi trường, P01 phải có bằng chứng cảnh đại diện trên điện thoại/trình duyệt mục tiêu: frame time, bộ nhớ, tải đầu, đổi map và phục hồi. Taipei Rush là đối chứng khả năng web 3D, không phải benchmark chứng nhận Phimond hoặc lý do đổi khỏi Godot.

**P12:D20–D22 — change control:** same Emerald Forest Logical World/asset scope cho benchmark Godot 4 Web và Three.js; không dùng khác gameplay/data/preset để so kết quả. Những yêu cầu Godot/Web Compatibility bên dưới mô tả candidate/default hiện tại, không loại Three.js khỏi benchmark. HD-2D/browser-first không chứng nhận production hoặc cấp quyền chuyển engine. Quyền chạy Stage 3 và quyết định renderer/migration tách biệt, cần owner approval riêng.

**P12:D01–D12/D34 — fidelity boundary:** bảo toàn Map ID, identity, topology, chức năng và logic X/Y của world gốc đã xác minh hoặc reconstruction đã được duyệt; chưa chọn canonical map baseline theo roster APK8.4. Remaster hình ảnh có kiểm soát; thay layout/coordinate/collision/portal/progression phải có before/after/provenance và phê duyệt riêng. Fidelity không ghi đè các luật sản phẩm pet/combat/dung hợp đã chốt; không suy source gameplay từ hình ảnh. P12:D07 không mở lại redraw đã nghiệm thu hoặc tự đổi selected manifest.

### HUD, menu và cấu hình chất lượng — phạm vi bắt buộc

**Thứ tự sở hữu:** P01 thiết kế khung HUD và luồng menu trước khi tích hợp màn cấu hình; không đợi P05 mới có chỗ mở settings. Giữ 21 phase và ID hiện có, bổ sung requirement rõ trong P01/P05 thay vì tạo phase HUD riêng. P05 hoàn thiện và nghiệm thu UX toàn game.

- HUD giữ nút điều khiển và log dễ thấy khi chơi trên web, không buộc người chơi dùng bàn phím. Layout phải phù hợp vùng an toàn, kích thước chạm, xoay/resize và bàn phím ảo; chốt phạm vi hướng màn hình trong spec P01. Menu mở/đóng/back/focus rõ, không để thao tác UI xuyên xuống world hoặc tiếp tục di chuyển do kẹt input. Không giả định mở settings sẽ pause server/combat online.
- Lối vào trong game: **Menu → Cài đặt → Đồ hoạ**, có **Low / Medium / High** và mô tả dễ hiểu. Lưu lựa chọn trên thiết bị/trình duyệt khi lưu trữ khả dụng; fallback rõ nếu không lưu được. Chuyển mức an toàn, báo nếu cần tải lại cảnh; không mất tiến trình, reconnect sai hoặc giữ cả hai bộ texture vô hạn.
- Low là phiên bản HD-2D đơn giản hơn, không đổi game về một art style khác. Giảm cả chi phí GPU lẫn bộ nhớ khi phù hợp: độ phân giải world, texture môi trường, bóng, blur, mật độ trang trí, nước/cây và hạt phụ. HUD/text vẫn rõ. Không giấu đối thủ/quái tương tác hoặc bỏ tín hiệu hit/status/target để đạt FPS; không đổi RNG, damage, tick, rewards hoặc tốc độ gameplay.

| Thành phần | Low | Medium | High |
|---|---|---|---|
| Cảnh 3D, actor và thông tin gameplay | Đầy đủ trong phạm vi gameplay | Như Low | Như Low |
| Độ phân giải world / texture môi trường | Bản nhẹ | Cân bằng | Chi tiết hơn trong budget |
| Bóng / ánh sáng | Ưu tiên tính trước, bóng chân đơn giản | Bóng động chọn lọc | Chất lượng cao hơn trong budget |
| Blur chiều sâu | Nhẹ, giải pháp đơn giản | Mức vừa | Chất lượng cao hơn; không làm mất khả năng đọc |
| Chuyển động trang trí / hạt VFX phụ | Giảm | Vừa | Phong phú hơn |
| HUD, nút, log, target, HP, tín hiệu combat | Đọc rõ và thao tác được | Như Low | Như Low |

Bảng là hợp đồng chất lượng tương đối; thông số texture/render/blur cụ thể phải được đo và chốt trong P01, không phải preset đã triển khai. Lựa chọn giới hạn **30/60 FPS** tách khỏi Low/Medium/High, không hứa mọi máy đạt 60 FPS. Có thể đề xuất mức ban đầu; Auto/adaptive ngoài lựa chọn thủ công là tùy chọn cần chốt riêng, không tự ghi đè lựa chọn của người chơi.

Chỉ tải/giữ tài nguyên đang cần với cache có giới hạn; không nạp mặc định toàn bộ 152 atlas và mọi map. Đo cả peak chuyển cảnh/đổi preset và xu hướng bộ nhớ sau nhiều lần lặp. Kích thước PNG tải xuống không đại diện RAM/GPU texture; sprite gốc được giữ, bản dùng runtime có thể tối ưu nếu bảo toàn chất lượng/provenance. Chưa chốt mức RAM, máy tối thiểu hoặc chứng nhận mobile web; P01 sở hữu lựa chọn và kiểm chứng ban đầu, P05/P09 nghiệm thu.

### Online multiplayer và mục tiêu 50 CCU

**Yêu cầu sản phẩm đã chốt:** Phimond là game online nhiều người chơi. Bản phát hành phải phục vụ **ít nhất 50 người chơi hoạt động đồng thời (50 CCU)** trên một môi trường server/database được ghi rõ; không tính 50 socket đứng yên là đạt tải. Solo alpha chỉ là milestone kiểm chứng core loop, không thay thế mục tiêu multiplayer. P06 và gate 50 CCU là bắt buộc trước release; party/PvP cơ bản P07 đã được chọn, meta mở rộng P08 vẫn tùy nhánh.

Tối ưu xuyên suốt các phase: input/interpolation và render phía client; xử lý intent, broadcast/interest range và hàng đợi phía server; query/transaction/pool/checkpoint phía MySQL. Đo riêng client frame time, RTT, server receive→response-ready (bao gồm chờ queue/DB), thời gian commit và độ trễ cập nhật remote actor. Không giải quyết lag bằng cách bỏ validation, mất update bền vững hoặc thay đổi thiết kế nhân vật/quái vật.

**Ngân sách hiệu năng đề xuất để khóa tại P00:** 50 CCU, RTT ≤150ms, jitter ≤30ms, không chủ động gây mất mạng: server intent p95 ≤50ms/p99 ≤100ms; client send→authoritative ack p95 ≤250ms/p99 ≤400ms; remote movement state age p95 ≤250ms. Lệnh bị từ chối đúng luật không tính là lỗi hệ thống; timeout/lỗi nội bộ <0.1% request hợp lệ, không mất/nhân reward, pet hoặc tài nguyên. Input preview và frame pacing tuân thủ mục 7, kể cả có 50 actor trong cùng map. Các số này là acceptance dự kiến, **chưa phải kết quả đo hoặc cam kết không lag trên mọi mạng**; thay đổi budget phải ghi quyết định, không hạ gate chỉ để test qua.

**Bộ kiểm thử tải bắt buộc:**

- Ramp 1→10→25→50 account độc lập, đúng public protocol và cadence hợp lệ; soak 50 CCU ít nhất 2 giờ sau warmup. Lưu workload/script/seed, build, catalog, máy client, vCPU/RAM, region, cấu hình DB/pool và RTT. Load generator chạy riêng để không tranh CPU với server; ghi cả achieved request rate và số action/account/phút để phát hiện bot bị đứng.
- Chạy hai profile riêng: 50 người cùng map di chuyển/tương tác gây fan-out; và hỗn hợp 20 khám phá, 20 combat riêng, 10 thao tác pet/shop/quest. Bổ sung 50 trận PvE 1 pet vs 3 quái đồng thời để đo battle/persistence; profile party tối đa 3 người và PvP 3v3 phải bổ sung khi nghiệm thu P07. Dữ liệu tải 1v1 cũ chỉ là baseline lịch sử. Không chỉ benchmark API health hoặc idle connections.
- Cho 10/50 người reconnect trong khi 40 người còn lại chơi; kiểm tra retry/duplicate, đổi map đồng thời và slow consumer. Với RTT 300ms/jitter/mất kết nối, đánh giá phục hồi và tính đúng đắn riêng, không áp SLA của mạng ≤150ms.
- Stress 75 CCU ít nhất 15 phút để đo headroom và hành vi quá tải; chưa cam kết SLA 75 CCU. Có queue giới hạn, backpressure/rate limit và reconnect backoff; không để client chậm chặn cả map, DB pool cạn vô hạn hoặc broadcast không giới hạn.
- Theo dõi CPU/RAM/GC, queue depth, DB pool wait/slow queries/locks, commit/checkpoint lag, bytes/sec và fan-out. Mục tiêu headroom ở 50 CCU: CPU trung bình ≤70%, RAM đỉnh ≤80% giới hạn, không có queue/checkpoint backlog hoặc memory tăng không hồi phục trong soak. Đo overhead profiling riêng nếu có.
- Chạy client Godot thật trong khi load bots hoạt động để capture frame time và chơi world→combat→result→pet; bot pass không thay thế playtest cảm giác mượt. Review game design về mật độ quái, tranh encounter, chờ đợi và độ rõ màn hình đông người, đồng thời bảo toàn tạo hình nhân vật/quái vật.

Report tải thuộc evidence P06/P09, có percentile theo từng loại action/profile (không gộp che slow mutation), lỗi, tài nguyên, findings, tuning trước/sau và cách chạy lại. Chưa chốt cấu hình server/DB và chưa có report đạt thì chưa được ghi “hỗ trợ 50 CCU”.

### Review gameplay và game design bắt buộc ở mọi phase

Mỗi phase có requirement review riêng bên dưới, bao gồm ba task phải đưa vào sprint backlog:

1. **Đầu phase:** chơi lại flow liên quan và vòng chơi đã có; ghi friction, giả thuyết thiết kế, mục tiêu trải nghiệm và chỉ số cần đo trước khi sửa. Phân biệt lỗi triển khai với lựa chọn thiết kế chưa tốt và chi tiết nguồn chưa xác minh.
2. **Trong phase:** playtest sau mỗi lát cắt chơi được; review điều khiển, mức rõ ràng, lựa chọn có ý nghĩa, độ khó, nhịp độ, công sức/phần thưởng và đường phục hồi. Đề xuất tuning dựa trên quan sát; ghi rõ thay đổi mechanics nào cần quyết định ruleset. Tối ưu gameplay là cải thiện trải nghiệm và vòng chơi, không chỉ FPS/latency.
3. **Cuối phase:** chơi lại flow của phase cùng core loop bị ảnh hưởng; so sánh trước/sau, review game design và hình ảnh, kiểm tra giữ nguyên thiết kế nhân vật/quái vật. Kết luận **giữ / chỉnh / hoãn** cho từng finding, có lý do và evidence. Finding chặn outcome/exit gate phải được xử lý và chơi lại trước khi đóng phase; phần hoãn phải có owner, phase/sprint đích và lý do chấp nhận.

Deliverable: `PXX-review.md` trong folder của phase, dẫn chiếu build, scenario, người chơi/reviewer, capture/log, số đo, phản hồi định tính, quyết định tuning và task tiếp theo. Không coi test kỹ thuật qua hoặc danh sách feature hoàn thành là thay thế review. Phase không được đóng khi thiếu report và kết luận design review; phase không chọn triển khai được ghi rõ skipped cùng lý do, không đánh dấu verified.

## 3. Review baseline hiện tại

Review này gồm đọc code/data đang active, đối chiếu video audit và bằng chứng chơi thật của các lượt trước. **Không chạy lại toàn bộ game hoặc benchmark mới trong lượt lập kế hoạch này.** “Đã có” không đồng nghĩa “đã hoàn thiện”.

| Hệ thống | Trạng thái có bằng chứng | Khoảng trống cần xử lý | Phase chính |
|---|---|---|---|
| Account/session | Register/login, WS, reconnect và MySQL đã được thử thật | Trải nghiệm logout/đổi tài khoản, lỗi kết nối, phục hồi phiên và build cài đặt còn cần review đầy đủ | P00, P05, P09 |
| Di chuyển | X/Y, bốn hướng, preview/reconcile, cadence đã sửa | Chưa có walkable/collision map; đường đi tới mục tiêu đơn giản; NPC/portal server còn xét X | P01 |
| Gặp quái | Contact theo `wild_spawns`, đúng species, kiểm tra proximity, chống đứng yên tái kích hoạt | Vị trí sinh ra từ công thức; chưa có spawn lifecycle hay population dùng chung | P01, P06 |
| Combat | Một pet vs một enemy, attack/skill/item/defend/capture/auto/flee, giữ battle khi reconnect | Event presentation không nối đúng wire; result flow, status/target UX, timing cần làm chắc | P00, P02 |
| Sprite hướng | Đã sửa nhìn vào tâm và giữ anchor khi lật; đã xem render fixture | Chưa kiểm tra mọi loài/action/pivot trong live combat | P02, P05 |
| Pet | Instance, quality/growth/resistance, appraise, activate, learn, release có domain | UI chưa biểu diễn đủ dữ liệu thật; cần thiết kế lại hệ/sao/stat và quản lý trang bị | P10, P11, P14, P03 |
| Synthesis/strengthen | Rules, costs, retired parents, inheritance, lineage có backend; UI có chọn và xác nhận | Chưa có vòng cùng sao → trứng → nở theo yêu cầu mới; chưa chứng minh pacing từ account sạch | P16, P15, P03, P04 |
| Inventory/shop | Count, purchase, battle consumables, grid 6×4 | Chưa có bag capacity/equipment/storage thực; icon mapping và ngữ nghĩa số lượng còn thiếu | P03 |
| Quest/progression | Bốn quest, arena I, beach gate | Thiếu world graph/level vùng đầy đủ, nhịp luyện hai bố mẹ và tuyến truyện chính | P12, P15, P04, P17 |
| Visual/audio | Source HUD/panels, 5 map composites, 10 loài có source mapping | Cảnh rừng còn mảng ghép/layer thiếu tự nhiên; 4 loài chưa map art; icon, VFX, audio, font cần đối chiếu | P01–P05 |
| Multiplayer | Account qua server và persistence đã có | Chưa có presence, party, friends/chat/guild/PvP hoạt động; package tên tương ứng chủ yếu là scaffold | P06–P08 |
| Companion web | Encyclopedia, recipes, journal/lineage từng có bằng chứng integration | Chưa tái kiểm tra sau các lần refactor gần đây; phải đồng bộ catalog/API version | P03, P05 |
| Release/ops | Local server, tests và migration riêng | Chưa đạt production MMO: load/soak, restore, observability, rollout, đóng gói | P09 |

**Catalog kiểm đếm hiện tại:** 14 species, 29 skills, 6 recipes, 5 maps, 4 quests, 5 items. Số lượng này chỉ mô tả vertical slice, không phải mục tiêu hoàn thiện bản gốc.

### Findings ưu tiên từ code hiện tại

| ID | Finding và bằng chứng | Hậu quả / hướng xử lý |
|---|---|---|
| F01 — cao | `transport/server.go` gửi `data.events`; `character/engine.go::Snapshot` loại `battle.events`; `PhimondClient.gd` phát `events_received`, nhưng `reference_game.gd` chưa nối signal này vào renderer, còn `room.gd` đọc `next.events` | HP/log có thể đúng trong khi hit/VFX/floating numbers không chạy ở live. P00 sửa contract/integration; P02 làm presentation. Không coi fixture có `battle.events` là bằng chứng live. |
| F02 — cao | `room.gd` đọc `character.history`; domain lưu `battle_history` và public snapshot loại trường đó | Không dựa vào history trong snapshot để giữ animation/result cuối trận. Cần battle-completed presentation payload hoặc trạng thái kết thúc cục bộ từ event hợp lệ. Không lộ RNG/pet internals để chữa lỗi UI. |
| F03 — cao | `apply.go` và `helpers.go` dùng khoảng cách X cho NPC/portal; client dùng X/Y; contact quái đã kiểm tra cả hai trục | Flow “đứng xa vẫn giao dịch” hoặc “client nghĩ gần nhưng server khác” không nhất quán. P01 thống nhất tọa độ/proximity và save compatibility. |
| F04 — vừa | Pet UI tìm một số field như `strength/vitality/agility/intelligence` trực tiếp trên pet; domain có quality/growth và bộ derived stats riêng | Thiếu chỉ số hoặc nhãn gây hiểu nhầm. P03 lập mapping schema→label→nguồn; không bịa số để lấp UI. |
| F05 — vừa | `reference_art.gd` crop map bằng số cố định, trim từng frame, duration phân đều; một số evolved species không có mapping | Layer/pivot/camera/animation và pet không có hình là fidelity gap. P01/P02/P05 xử lý bằng manifest và reference. |
| F06 — vừa | UI combat chọn mục tiêu nhưng intent hiện chỉ có choice/skill/item; server combat hard-code một đối thủ | Baseline lịch sử chỉ hợp lệ 1v1. P02 cần contract actor/target và validation cho PvE 1v3; P07 tiếp tục cho party/PvP nhiều owner. |
| F07 — vừa | `docs/STATUS.md`, `GAMEPLAY.md`, README cũ còn mô tả horizontal-only, procedural art hoặc đường dẫn `internal/game`; có nhiều script client cũ | P00 chuẩn hóa đường chạy/checks/docs và lưu trữ legacy rõ ràng. Tên package không chứng minh feature đã có. Workspace hiện không có `.git`. |

Các finding trên là review kỹ thuật; không sửa production code trong lượt viết master plan này.

## 4. Kiến trúc và khu vực thay đổi

| Khu vực hiện có | Trách nhiệm giữ lại | Lưu ý khi chia sprint |
|---|---|---|
| `apps/game-client/scripts/reference_game.gd` | Flow UI, input, navigation, intent dispatch | Tách controller theo nhu cầu của sprint; tránh thêm toàn bộ MMO vào một file |
| `classic_hud.gd`, `reference_menus.gd`, `styles/` | Source visual components và menu dữ liệu | Một theme/token/layout source; acceptance bằng screenshot lẫn interaction |
| `room.gd`, `reference_art.gd`, `assets/reference/` | World/combat render, sprite/cache | Tách world model, animation/event playback khi P01/P02 cần; giữ anchor và asset provenance |
| `PhimondClient.gd`, `packages/protocol/` | Auth, snapshot/events, request lifecycle | Version contract; idempotency; kết quả cuối và lỗi thuộc request nào phải rõ |
| `apps/game-server/internal/character/` | Aggregate/Engine và gameplay hiện tại | Chỉ extract domain khi một feature cần ranh giới rõ; không rewrite toàn bộ trước khi sửa gameplay |
| `content/`, `data/` | Catalog, rules và validation | Stable IDs; provenance/version; validate cross references; kế hoạch giữ save khi đổi catalog |
| `transport/`, `persistence/`, `migrations/` | Server authority, transaction, checkpoint, recovery | Giữ phân biệt movement tạm thời và durable action; multi-character transaction là thiết kế mới ở P08 |
| `apps/web/` | Companion/read views | Không là lối tắt bắt buộc để hoàn thành core loop trong Godot |

## 5. Roadmap và phụ thuộc

### Tiến độ đã xác nhận — cập nhật 2026-12-28

Bảng tiến độ dự án, việc đang làm và thứ tự đề xuất: [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md).

- **Người chơi vẫn ở `v1.1.1` (2026-11-19).** Mọi phase đóng sau ngày đó chưa phát hành, chờ gộp `fix/release-layers`.
- **Đã đóng:** P00, P10, P11, P12, P13, P01 (có nợ), P19, P02, P14, P15, P03, P20.
- **Đang mở:** P16 và P04 (code xong, chờ owner chơi thử; P16 còn chờ phát hành), P17 (Chương 1–5 chơi được, Chương 6 đang làm).
- **Chưa bắt đầu:** P05, P21, P06, P07, P09, P18, P08.
- Client đang chạy là Three.js + Preact (ADR-0001, chốt ở P12), không còn là Godot như dòng "Stack hiện tại" ở đầu tài liệu.

| Phạm vi | Trạng thái | Bằng chứng / phần tiếp theo |
|---|---|---|
| P00 baseline | Đã đóng 2026-09-24 | Latency budget dev chưa đạt; chưa chứng nhận 50 CCU |
| P10 pet model — thiết kế | Đã đóng 2026-09-30 | [P10 closure](phases/P10-pet-model/P10-closure.md); O01–O08 có phase sở hữu |
| P10 redraw — phạm vi art riêng | **CLOSED160/160 (100%art)**, chủ dự án duyệt2026-10-21 | [160-art closure](phases/P10-pet-model/P10-redraw-closure-160-20261021.md); gồm **56/56** pet4★–5★ |
| Tích hợp atlas đã duyệt | Chưa nghiệm thu runtime | Routing theo species ID/hash, pivot/scale theo tier, playback và kiểm chứng battle ở P01/P02/P03/P05 |
| P11 stats | Design CLOSED2026-10-12; catalog v2, layout gate PASS; runtime chưa kích hoạt | [P11 closure](phases/P11-stats/P11-closure.md); P13/P15/P16/P19 triển khai và kiểm chứng tiếp |
| P12 world | Đã đóng 2026-10-17 | [P12 closure checklist](phases/P12-world/P12-closure-checklist.md); 12 mục hoãn có phase sở hữu |
| P13 skills | Design đã đóng 2026-10-20 | [P13 closure](phases/P13-skills/P13-closure.md); áp vào runtime từ v1.0.0 |
| P01 world slice | **Đóng có nợ 2026-11-13** | [P01 closure](phases/P01-world/P01-closure.md); v1.0.0/v1.1.0 đã phát hành; nợ N07–N16 (đo hiệu năng, thiết bị thật, QA). Các map sau: [B3](phases/P01-world/P01-B3-windrock.md), [B4](phases/P01-world/P01-B4-high-regions.md) (2026-12-24, đã lên origin/main, chưa phát hành) |
| P19 items | **Đã đóng 2026-11-26** | [P19 closure](phases/P19-items/P19-closure.md); test tự động + đối kháng; owner miễn chơi thử tay; đã lên origin/main 2026-12-02 |
| P02 PvE | **Đã đóng 2026-11-27** | [P02 closure](phases/P02-pve/P02-closure.md); Phòng thủ, Hòa 50 lượt, thưởng theo cấp + hệ số đàn, 18 FX, icon trạng thái, kiểm sprite 160 loài; owner miễn chơi thử tay/đo iPhone (→ P05/N09); đã lên origin/main 2026-12-02, owner xác nhận đóng 2026-12-14. Luật trận hiện hành + định hướng C1–C6: [combat-overview](../design/combat-overview.md) |
| P14 equipment | **Đã đóng 2026-12-15** | [P14 closure](phases/P14-equipment/P14-closure.md): 6 ô, rèn ở Thợ Rèn Gorun, cường hoá +10, đồ đúng sao, dòng chính % kèm cộng thẳng nhỏ; chơi tay → P05 |
| P03 pet UI | **Đã đóng 2026-12-15** | [P03 closure](phases/P03-pet-ui/P03-closure.md): kho 30–100 chỗ, Thẻ Đặt Tên, danh sách/chi tiết linh thú, giám định + bàn dung hợp ở Haru, phả hệ; art Codex theo dõi riêng, dung hợp đầu-cuối → P16, học bản vẽ → P20 |
| P15 training | **Đã đóng 2026-12-15** (chờ owner xác nhận) | [P15 closure](phases/P15-training/P15-closure.md): EXP theo bậc sao, bãi quái một loài một cấp, EXP theo chênh cấp từng pet, dải cấp toàn thế giới có validator, quái gác/mật thất, hành trình account sạch đo trên engine; P04 nghiệm thu lại từ account sạch; đã lên origin/main. Bổ sung [S05 cuối game](phases/P15-training/P15-S05-endgame.md) 2026-12-25, chưa push |
| P20 recipe | **Đã đóng 2026-12-23** | [P20 closure](phases/P20-recipe/P20-closure.md): học bản vẽ, nâng sao theo loài đích, danh mục công thức, rơi 1★ ở 11 map, nhiệm vụ tặng 2★; 5★/thần thú chỉ event/admin. Nguồn rơi 2★–4★ có ở P01-B4 (đã lên origin/main); cường hoá, thần thú → P16; chơi tay → P05 |
| P16 breeding | **Code xong, chưa đóng** | [P16 closure](phases/P16-breeding/P16-closure.md): trứng, độ cộng, cường hoá, 28 cặp thần thú, tẩy, tách. Còn owner chơi thử và phát hành. Từ 2026-12-25 chỉ bắt được linh thú 1★ |
| P04 onboarding | **Code Đợt 1–2 xong, chưa đóng** | [Kế hoạch](phases/P04-onboarding/P04-fix-kho-tinh-20261224.md): đã sửa theo ba lượt chơi khó tính. Còn owner nghiệm thu và thử iPhone |
| P17 campaign | **Đang làm** | [P17](phases/P17-campaign/README.md): owner duyệt cốt truyện Lv1–200; mở đầu và Chương 1–5 chơi được, Chương 6 đang làm |

160atlas art được chọn khóa đường dẫn/SHA-256 trong
[owner-atlas-selection-160.json](phases/P10-pet-model/redraw-kit/owner-atlas-selection-160.json). Historical152snapshot giữ nguyên.0147 cần profile contact-origin/scale đã duyệt; closureART-I01–06 giữ các gate runtime.
[Final160inventory](phases/P10-pet-model/redraw-kit/completion-20261021/done.json)
là đầu vào cho tích hợp; không chọn ảnh bằng tên hoặc tự lấy attempt mới nhất.
Bộ art đủ 1★–5★, gồm các Special theo roster; giữ dữ liệu APK gốc và lịch sử duyệt.
Hoàn tất redraw không đóng các gate gameplay, migration, numeric formulas,
hiệu năng hoặc nghiệm thu HD-2D. Không quy đổi160/160art thành100%toàn dự án.


**ID là định danh ổn định, không phải thứ tự thực hiện.** Giữ P00–P18 và requirement IDs đã có; thêm P19 (items), P20 (công thức pet), P21 (nhịp chơi hằng ngày, 2026-12-28). Bảng và mô tả phase cùng thứ tự; không đổi hồ sơ/evidence P00 hay coi roadmap đã triển khai.

| Thứ tự | Phase | Kết quả lớn | Phụ thuộc trước exit | Milestone |
|---|---|---|---|---|
| 1 | P00 | Baseline và integration đáng tin | Không | Nền kiểm chứng |
| 2 | P10 | Pet, 8 hệ tộc, sao, level và 3 slot mang theo | P00 | Pet design baseline |
| 3 | P11 | Chỉ số, tăng trưởng và kế thừa | P10 | Stat design baseline |
| 4 | P12 | World graph, loại map, quái/NPC và farm riêng | P10 | World design baseline |
| 5 | P01 | World HD-2D, di chuyển/collision/portal, HUD/menu và cấu hình web | P00, P12 | World slice |
| 6 | P13 | Skill pet/quái và tương tác giữa các hệ | P10, P11 | Combat rules design |
| 7 | P19 | Hệ thống items, nguồn nhận/dùng và EXP share | P10, P11, P12, P13 | Item foundation |
| 8 | P02 | PvE auto: pet đầu vs 3 quái | P01, P11, P13, P19 | Core combat |
| 9 | P14 | Trang bị pet và ngân sách sức mạnh | P11, P13, P19, P02 | Equipment loop |
| 10 | P15 | Level vùng, luyện lại từ đầu, EXP share bằng item | P12, P02, P14, P19 | Training progression |
| 11 | P20 | Bản vẽ pet, học công thức lâu dài, nguồn 1★–5★ | P10, P12, P19, P15 | Recipe progression |
| 12 | P03 | Quản lý 3 pet, inventory, appraisal và chuẩn bị bố mẹ | P10, P11, P13, P14, P15, P19, P20 | Pet management |
| 13 | P16 | Farm, dung hợp/cường hoá theo công thức, ấp/nở | P01, P03, P10, P12, P15, P20 | Breeding loop |
| 14 | P04 | Onboarding, quest và cân bằng core loop | P01, P02, P03, P15, P16, P20 | Full solo loop |
| 15 | P05 | HD-2D polish, HUD/UX, đóng gói desktop/mobile web và solo playtest | P04; tích hợp P10–P16, P19, P20 | **M1: Solo alpha** |
| 16 | P21 | Nhịp chơi hằng ngày: việc theo vùng, sổ linh thú, danh hiệu, mốc thưởng | P04, P16, P19; có thể làm cùng lúc P05 | Có lý do quay lại mỗi ngày |
| 17 | P06 | Shared world, social nền tảng (danh sách bạn bè) và 50 CCU | P01, P05, P12, P16 | Online world alpha |
| 18 | P07 | Party tối đa 3 người (mời từ danh sách bạn) và PvP 3 pet mỗi bên | P02, P03, P06, P13, P19 | **M2: Co-op/PvP cơ bản**, đã chọn |
| 19 | P17 | Một cốt truyện chính xuyên các map | P04. **Chạy song song từ P05 tới P07** (sửa 2026-12-28: các chương chơi một mình, không phải chờ P06, P07) | Main campaign |
| 20 | P09 | Kiểm định build có truyện chính và vận hành | P05, P06, P07, P17 + nhánh release đã chọn | **M4: Release candidate** |
| 21 | P18 | Truyện phụ, NPC giao lưu và mở rộng thế giới | P17, baseline phát hành P09 | Content expansion |
| 22 | P08 | Economy liên người chơi, bang hội cơ bản và meta theo nhánh | P03, P06, P14, P16, P19, P20; ranking cần P07; **sau P09** (sửa 2026-12-28: cần số liệu người chơi thật, tránh lỗi nhân đồ trước phát hành) | **M3: Extended MMO**, tùy chọn |

**Social — bạn bè và bang hội (owner chốt 2026-11-27, không thêm phase/ID mới):**
- **P06 — bạn bè:** danh sách bạn tối đa **50 người**; kết bạn **hai chiều** (một bên mời, bên kia đồng ý); chặn; online/offline; chat bạn. P06 cũng phải có **cơ chế ghi an toàn vào nhân vật khác** (khóa phiên, lưu bền, chống đua với chủ nhân vật đang thao tác), là nền cho thăm vườn của bạn, thư, giao dịch và bang.
- **P07:** mời bạn vào party; mời bạn đấu PvP từ danh sách bạn.
- **P08 (nhánh tùy chọn M3):** bang hội cơ bản (tạo/mời/rời/chức vụ/chat bang, gói `internal/guild`, wire `guild.*` §50). Endgame bang (kho bang, vườn bang, chiến bang) để sau bản phát hành, theo §38.
- **Vườn Căn Mạch Linh Viên** dùng bạn bè từ P06: tưới giúp, bắt sâu giúp, hái trộm có giới hạn lượt/ngày. Hái trộm là cơ chế game: **chủ vườn không thể tắt**; chỉ trộm được cây đã chín mà chủ chưa thu. Chi tiết: [docs/garden/PLAN-v2.md](../../docs/garden/PLAN-v2.md) §4.3, G28.

P19 đặt trước combat/trang bị/training để chốt item dùng và EXP share. P20 dùng nền item, hệ pet và nguồn vùng đã thiết kế, đặt trước P03/P16 để có flow học công thức trước dung hợp. Bản vẽ/hình pet và asset đích phải được đối chiếu từ P20, không đợi P05 mới phát hiện không thể nâng sao.

P02 chịu trách nhiệm multi-target PvE 1v3; P07 mở rộng sang nhiều chủ sở hữu/party và PvP 3v3. P03 hoàn thiện quản lý roster, nhưng P02 phải có chọn/sắp pet đầu tối thiểu để chơi được. P19 cung cấp nền item; P15 kiểm chứng phân EXP với combat thật, không tạo vòng dependency ngược. P20 cung cấp học/quyền công thức; P16 kiểm chứng tái sử dụng qua các lần dung hợp thật. Cấp/nhận công thức 5★ tối thiểu nằm ở P19/P20, không phụ thuộc auction/mail đầy đủ P08.

Các phase thiết kế có gate bằng tài liệu được review; phase tích hợp có gate bằng trải nghiệm chơi được. Review game design mục 2 vẫn bắt buộc. Master plan chỉ ghi phạm vi/flow/decision/gate; chưa tạo implementation plan, công thức số hoặc code trong lượt này. Fidelity, save compatibility và hiệu năng đi xuyên phase. P09 chuẩn bị metrics/backup từ P00 nhưng gate release sau P17; truyện phụ P18 làm sau, P08 meta không chặn nếu không chọn.

### 5.1. Review so với video/game gốc và phần cần cải thiện

Lượt review này đã đọc audit timeline và xem lại [bảng khung hình trích video](../../docs/research/reference/video-overview.jpg), không phát/xem lại toàn bộ video. Nguồn hình chỉ chứng minh nội dung nhìn thấy; không khôi phục được công thức từ montage.

| Bằng chứng tham chiếu | Khoảng trống của v3 | Xử lý trong v4 |
|---|---|---|
| City/NPC ở khoảng 00:45–01:30, hang/skill 03:00–03:30, quảng trường/bãi biển 03:45–04:15 theo audit | P01 chủ yếu nói di chuyển, chưa thiết kế world graph/loại map | P12 tách map an toàn, vùng quái, farm riêng; P15 nối vùng với training |
| Menu pet/thuộc tính khoảng 01:45–02:15 | P03 gom UI, stats, skill, breeding thành một phase | P10/P11/P13 thiết kế riêng rồi tích hợp P03 |
| Tooltip skill nước ở 03:30 có mô tả đánh nhiều địch | P02 1v1 chưa chứng minh group skill hoặc synergy | P13 chốt rules; P02 kiểm chứng PvE 1v3, P07 kiểm chứng party/PvP; không suy ra type chart từ tooltip |
| Tab trang bị pet có ở 01:58–01:59; farm riêng/synthesis/ấp trứng chưa có flow được xác minh | V4 trước review này ghi nhầm equipment là chưa thấy; chưa biết đầy đủ slot/stat rules | P14 đối chiếu tab trang bị; P16 vẫn cần thiết kế lifecycle trứng/farm owner, không gắn nhãn luật gốc |
| Video không thể hiện trọn chiến dịch hoặc toàn bộ tuyến map | P04 onboarding chưa thay thế cốt truyện | P17 một tuyến chính, P18 truyện phụ sau |

Đã mở lại [hướng dẫn người chơi ngày 19/05/2010](https://m.ali213.net/gonglue/100519/11194.html): bài mô tả pet 1–5 sao, bố mẹ cùng sao với thêm điều kiện level/chủng tộc/giới tính, và cap level liên quan sao. Đây là nguồn người chơi theo phiên bản, **không chứng minh “phải max cấp” hoặc mọi cặp cùng sao đều tăng đúng một sao**. [Hướng dẫn skill ngày 08/09/2010](https://m.ali213.net/gonglue/100908/10529.html) và [fidelity ledger](../../docs/research/fidelity.md) là nguồn đối chiếu family/status; không đủ để khẳng định một ma trận 8 nguyên tố gốc. Lần mở lại trang catalog Bahamut bị lỗi, nên không bổ sung claim mới từ trang đó.

**Các hướng cân nhắc khi vào phase thiết kế:**

- Pet/hệ — cập nhật P10 2026-09-28: 8 Race theo catalog APK; Race và Element độc lập. Không dùng Family như một trục gameplay trùng Race. Native skill pool của species, skill thực học và inherited pool phải phân biệt; P13 chốt eligibility, không mặc định mọi pet học được mọi skill.
- Training đã chốt: lv20 đủ điều kiện, luyện cao hơn cho trứng có chỉ số tốt hơn. P15 phải so sánh dung hợp sớm với luyện lâu, tính cả hai bố mẹ và nhiều thế hệ; không biến max cấp thành điều kiện bắt buộc ngầm.
- Nếu chọn +1 sao và tiêu cả hai bố mẹ, một pet 5★ cần tối thiểu 16 pet 1★ và 15 lần dung hợp từ đầu, chưa tính thất bại/recipe/material/XP. Đây là phép đếm theo giả định thiết kế, không phải dữ liệu lịch sử. Không dùng thời gian “first synthesis” làm thước đo duy nhất.
- Tương tác hệ: ưu tiên một bộ tương tác nhỏ, dễ đọc và có counterplay trước khi mở rộng. Status/kháng và learned-skill inheritance giúp tạo bản sắc riêng; không cần bê nguyên bảng khắc hệ Pokémon.
- Các phần dễ thiếu đã gắn owner: bắt/appraise/chọn giống (P03), kho và vòng đời trứng (P16), đường hồi phục/ngân sách XP-vàng-vật liệu/boss-arena gates (P15/P04), đồng bộ bách khoa/planner (P03/P16/P05), công cụ kiểm tra content và migration (P04/P09). Không thêm crafting, housing hoặc daily mặc định; PvP cơ bản 3v3 đã được chọn ở P07, ranking vẫn tùy chọn.
- Mốc truyện: chỉ dành hook vùng/NPC từ P12/P04, viết tuyến chính ở P17 sau hệ thống để đúng yêu cầu. P09 vẫn phải chạy sau truyện vì quest/reward/save mới cũng cần kiểm định.

### 5.2. Nghiên cứu bổ sung và quyết định sau review

**Trạng thái:** Đã nhận lựa chọn của chủ dự án; bảng dưới thay thế khuyến nghị cũ. Roadmap có 21 phase sau khi thêm P19/P20. Đề xuất bị từ chối không được đưa lại vào implementation plan như scope mặc định. Lượt này đọc lại video audit, xem contact sheet 01:52–02:07 và tìm nguồn trên web; không xem lại toàn bộ video. Đã sửa nhận xét sai về trang bị: có tab ở 01:58–01:59, chỉ luật chi tiết còn chưa rõ.

**Nguồn và giới hạn:**

- [Video Pokezoo](https://www.youtube.com/watch?v=FXJtLBPoGgo) qua [audit có timestamp](../../docs/research/VIDEO_UI_AUDIT_2026-09-23.md): tab stat/resistance/equipment/skill, party, đánh nhiều mục tiêu và auto trong trận có bằng chứng. Không suy ra quy mô đội, công thức damage hoặc auto farm offline.
- [Hướng dẫn skill 08/09/2010](https://m.ali213.net/gonglue/100908/10529.html): mô tả các hệ có hiệu ứng trạng thái/giải trạng thái, buff/debuff riêng và con lai có thể kế thừa skill đặc thù của bố mẹ khác hệ. Là lời người chơi theo phiên bản, chưa xác minh bộ 8 hệ mới.
- [Hướng dẫn synthesis 22/12/2010](https://m.ali213.net/gonglue/101222/9961.html): mô tả học công thức dùng lâu dài, tra công thức tại ranch, nguồn công thức khác nhau theo sao. Tham khảo vòng khám phá→công thức→lai, không sao chép điều kiện thương mại của bản đó.
- [Hướng dẫn chọn/luyện pet 05/08/2010](https://m.ali213.net/gonglue/100805/10818.html): nhấn mạnh chọn bố mẹ theo hướng vật lý/phép, chuẩn bị skill và tuyến luyện pet. Không lấy thời gian hoặc số liệu của bài làm balance hiện tại.
- [Monster Sanctuary — giới thiệu của nhà phát hành](https://store.steampowered.com/app/814370/Monster_Sanctuary/?l=english): skill tree, khả năng riêng từng loài và pet giúp khám phá môi trường. Chỉ tham khảo giá trị lựa chọn build/khám phá, không chuyển Phimond sang platformer.
- [Siralim Ultimate 2.0 — ghi chú nhà phát triển](https://www.thylacinestudios.com/blog/siralim-ultimate-2-0-patch-notes): cải thiện UI fusion, xem trước hình dung hợp, đánh dấu yêu thích, điều kiện macro và tùy chọn giảm chờ hiệu ứng. Tham khảo khả năng đọc kết quả và giảm thao tác lặp, không lấy độ phức tạp/số lượng content làm mục tiêu.

| Đề xuất cũ | Quyết định hiện tại | Owner |
|---|---|---|
| Q01 — trợ giúp luyện lại | Không chọn sân tập/bù level. Pet nở lv1 farm lại ở map thấp; mang tối đa 3 pet và có item EXP share để pet mạnh kéo pet yếu | P19, P15, P03 |
| Q02 — combat/party | Đã chốt PvE pet đầu 1v3 auto; PvP 3 pet/người; party tối đa 3 người, mỗi người 1 pet | P02, P07 |
| Q03 — công thức/coverage | Chọn học một lần dùng lâu dài, hiếm theo sao; 1★–4★ rơi từ quái, 5★ chỉ event/admin; thêm phase công thức riêng | P20 |
| Q04 — bản sắc loài/kế thừa skill | Chấp nhận để brainstorm sâu tại phase, ghi checklist bắt buộc cho spec/implementation plan tương lai; chưa chốt luật kế thừa khác hệ | P10, P13, P16 |
| Q05/Q06 — so sánh/khóa/preview/planner nâng cao | Không mở rộng theo đề xuất; làm rõ cơ chế dung hợp/cường hoá tại phase sở hữu. Giữ thông tin điều kiện/chi phí/tiêu pet tối thiểu của product contract | P03, P16 |
| Q07 — boss/endgame thử build mới | Không chọn; không thêm track thử thách/endgame riêng. Arena/progression có từ trước vẫn theo scope cũ | Không tạo phase |
| Q09 — pet mở lối/khám phá phụ | Không chọn | Không tạo phase |
| Q08/Q10 — QoL auto/sân thử build mở rộng | Giữ auto combat; bỏ thao tác đổi build riêng cho 5★ +99; không tự thêm macro nâng cao, sân tập hoặc respec sớm | P02, P13, P16 |

Không dùng phần nghiên cứu nguồn làm bằng chứng rằng mọi đề xuất đã được chọn. Chi tiết cơ chế công thức xem P20; các luật sản phẩm mới ưu tiên hơn reference lịch sử.

### 5.3. So với Octopath và game gốc, hướng mở rộng — 2026-12-28

**Trạng thái:** owner duyệt đưa vào kế hoạch 2026-12-28. Luật và số của từng mục vẫn chốt ở phase sở hữu, bảng này không phải thiết kế.

**Kết luận:** Phimond mạnh ở nuôi và lai tạo; yếu nhất ở lý do quay lại mỗi ngày.

| Khoảng trống | Hiện trạng trong code | Tham chiếu |
|---|---|---|
| Việc lặp lại | 28 nhiệm vụ thường, mở muộn nhất Lv24, không có việc hằng ngày | Game gốc: [mỗi map có việc hằng ngày và việc lặp](https://m.ali213.net/gonglue/091104/11870.html) |
| Sự kiện, mốc thưởng | `data/events/events.json` và `data/milestones/milestones.json` đều rỗng. Tinh Thạch chỉ có từ đơn vườn và quà admin gửi | D29 đã định nguồn: event, admin, nhiệm vụ mốc |
| Đấu trường | Một bậc, một đối thủ cố định | Game gốc: danh dự và quân hàm |
| Quái gác | Khỏe hơn, chưa có cơ chế riêng | Octopath: khiên và điểm yếu. C2 đã cho boss có cơ chế khó |
| Ngày đêm | Chỉ là ánh sáng ở client | Octopath II: đêm đổi NPC, quái, chợ |
| NPC | 46 NPC vai `free` chủ yếu để nói chuyện | Octopath: tương tác riêng với dân làng |
| Vận hành | Chỉ có lệnh admin trên server; chưa thấy đo người chơi rời game ở cấp nào | Cần trước khi mở rộng người chơi |

| Ưu tiên | Hướng | Phase sở hữu |
|---|---|---|
| 1 | Việc trong ngày theo vùng | P21 |
| 2 | Sổ linh thú, danh hiệu, mốc thưởng | P21 |
| 3 | Quái gác có thế thủ, đánh đúng hệ để phá. Chỉ nâng quái gác đang có, **không** mở chế độ thử thách mới (Q07 vẫn không chọn) | P05, cần owner chốt luật |
| 4 | Đêm có nội dung riêng: loài đêm, NPC đêm, cá đêm. Giờ do server quyết định | Cùng đợt câu cá FSH |
| 5 | Đấu trường nhiều bậc và quân hàm; đánh máy trước, PvP sau | P07 |
| 6 | NPC giao lưu: đấu thử, đổi đồ, tặng quà mở chuyện riêng | P18 |
| 7 | Boss thế giới theo giờ, làng bang hội | Sau P07 và P08 |

**Chưa làm:** xây thị trấn đầy đủ, thêm lục địa, sao thứ 6, treo máy không giám sát (nguyên tắc 8).

## 6. Phase specifications

### P00 — Khóa baseline và sửa đường dữ liệu cốt lõi

**Outcome:** Cùng một build, cùng một flow test, mọi người biết tính năng nào thực sự chạy và đâu là dữ liệu mô phỏng.

- **P00-R01:** Ghi nhận baseline version, entry scene, server command, catalog/ruleset và bộ test active; thiết lập quản lý phiên bản/restore point trước sprint code tiếp theo. Không xóa legacy chỉ vì tên giống.
- **P00-R02:** Sửa F01/F02: thống nhất snapshot/event/completed battle contract; mỗi event có đủ context để render một lần, kể cả action kết thúc trận. Không dựa vào field đã bị public serializer loại bỏ.
- **P00-R03:** Chuẩn hóa asset/reference ledger: mỗi screen có timestamp, screenshot, mapping, phần chưa biết và người kiểm tra. Chọn sustained blue/gold client làm baseline presentation.
- **P00-R04:** Baseline performance và fault matrix: input→preview, request→ack, frame cadence, asset warmup, disconnect/timeout; phân biệt FPS với độ trễ DB/network. Chốt workload, cấu hình thử và performance budget 50 CCU tại mục 2; chuẩn bị harness/metrics từ đầu để mỗi phase có thể đo regression.
- **P00-R05:** Đồng bộ docs/check scripts với active client; test accounts dễ nhận biết và có chính sách dọn riêng, không mất account người dùng.

- **P00-R06:** **Task review gameplay & game design bắt buộc:** Review vòng chơi đang có từ login đến encounter/combat/pet; tách bug kỹ thuật, friction và khoảng trống game design. Chốt baseline đo gameplay, danh sách POC visual debt và bộ ảnh chuẩn giữ thiết kế nhân vật/quái vật. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

**Sprint đề xuất:** S01 baseline + canonical checks; S02 live combat event bridge + terminal result; S03 fault/performance/reference baseline nếu không thể gộp mà vẫn review được.

**Exit gate:** Live battle thực sự hiển thị ít nhất damage/heal/miss/status và kết quả cuối; reconnect không replay effect/reward; fixtures dùng public wire shape; docs không còn gọi script cũ là bằng chứng active. Có report lỗi còn mở theo severity.

**Ngoài scope:** Thêm vùng, loài, party hoặc đổi công thức damage.

### P10 — Thiết kế lại pet: 8 hệ, 5 sao và level

**Outcome:** Có một mô hình pet thống nhất để các phase stat, skill, map, training và dung hợp cùng sử dụng.

- **P10-R01:** Giữ nguyên 152 species và phân bố Race × Star từ APK 8.4: 50/30/24/21/27 loài ở 1★…5★, gồm 4 thần thú 4★ và 13 thần thú 5★. Bảo toàn ID/tên/race/sao/asset và cặp bố mẹ thần thú có nguồn. Race và Element độc lập; bỏ Family nếu chỉ trùng Race. Tương tác `skill.element` với `target.element`, không STAB; bảng nguyên tố và eligibility skill thuộc P13. Các quyết định thiết kế mới phải phân biệt với dữ liệu quan sát từ APK.
- **P10-R02:** Giữ 1★–5★ với cap gốc lần lượt 60/70/80/90/100; cap hiệu lực bằng cap gốc cộng độ cộng +00…+99 (5★ +99 = lv199). Phân biệt sao, level/XP hiện tại, độ cộng và generation; tăng cap không tự cấp thêm level hay trực tiếp tăng stat. Sao quyết định nền stat/growth, level quyết định phần tăng trưởng đã luyện; kiểm chứng sao cao ưu thế khi cùng level và 1★ lv159 mạnh hơn 5★ lv1 về chỉ số. Công thức tăng độ cộng còn brainstorm, không tự mở thêm sao.
- **P10-R03:** Thiết kế hai nhánh P16: nâng đúng một sao từ hai pet cùng sao, có hình ảnh pet đích và ít nhất một bố mẹ cùng hệ tộc đích; bổ trợ giữ pet chính, về trứng level 0 và tăng chỉ số/độ cộng. Nâng sao giữ và cộng độ cộng theo P16-D01/D02 (owner 2026-12-23, thay luật reset +00); cả hai nhánh ra trứng lv0 và nở pet lv1. +99 vẫn được cường hoá nếu đủ điều kiện chung; đầu ra của pet chính +99 vẫn +99. 5★ không lên 6★ nhưng tiếp tục bổ trợ được. Bỏ thao tác đổi build riêng cho 5★ +99; dùng các cơ chế chung. Cường hoá vẫn tiêu hai pet và chi phí, ra trứng lv0 rồi nở lv1; +99 chỉ giới hạn độ cộng/cap, không tự xác định trần chỉ số kế thừa. Phân biệt với strengthening hiện có; chốt chuyển đổi thay vì mặc định tái sử dụng nguyên luật donor cũ. **Phạm vi:** các giới hạn nhánh trong đoạn này áp dụng cho nâng sao thường/cường hoá; recipe Special cùng sao theo P10-R06, điều kiện Plus chưa chốt.
- **P10-R04:** Review bản thiết kế và ảnh hưởng tới species/cá thể/save/recipe/planner đang có; giữ vai trò individual variance, learned-skill inheritance và phả hệ qua nhiều thế hệ.
- **P10-R05 — 2026-09-28:** MP là resource riêng ở P11. Pet mới nở 0 skill vẫn dùng nút đánh thường; skill học được và đánh thường là hai phần riêng. Pet → Egg không tự reroll, nhưng sau hoàn nguyên được dùng lại item reroll growth; bonus kế thừa và snapshot bố mẹ không đổi do reroll. Tab Thuộc tính dùng phương án A: `grown_stat + inheritance_bonus` (186 +12); tổng vĩnh viễn là 198, Overview cộng trang bị đúng một lần. Kế thừa con dùng tổng vĩnh viễn bố mẹ, không tính đồ/buff hoặc cộng lại bonus cũ. Công thức số thuộc P11/P16.
- **P10-R06 — Special:** dùng đúng 17 thần thú và cặp bố mẹ cùng sao trong catalog APK, với hồn `KetHopTT4S`/`KetHopTT5S`. Đây là recipe cùng sao riêng với nâng sao N→N+1. Plus/cost/success/validation phía server chưa đọc được phải để unresolved ở P16, không tự coi là luật gốc. Người dùng chốt chờ xác minh game gốc cho Plus đầu ra (2026-09-28); chưa duyệt reset +00 hay giữ Plus bố chính làm fallback, chưa triển khai kết quả Plus khi thiếu bằng chứng. **Cập nhật 2026-12-23:** owner chốt thần thú dùng chung công thức độ cộng và được cường hoá tiếp ([P16-design](phases/P16-breeding/P16-design.md)).

- **P10-R07 — Chuẩn hoá 2026-09-28:** ID mới theo `data/p10/id_registry.json`; catalog authoring `data/p10/` tách khỏi raw APK và catalog runtime cũ. Tên/mô tả Việt trong localization; giữ source ID và asset provenance. Contract triển khai: `phases/P10-pet-model/P10-data-contract.md`; tình trạng/gate: `phases/P10-pet-model/P10-readiness.md`. Không migrate save hay bật recipe chưa xác minh chỉ vì ID đã chuẩn hoá.

**Exit gate:** Có bản thiết kế được review, glossary thống nhất, quyết định về 8 hệ/5 sao/level và các ràng buộc liên phase; các luật chưa chọn có owner/gate. Chưa yêu cầu code hay bộ content đầy đủ.

### P11 — Hệ thống chỉ số pet và quái

**P11 design baseline 2026-10-12:** [Current spec](phases/P11-stats/P11-final-spec.md) và [current catalog160](phases/P11-stats/P11-species-catalog-160.md) hoàn thiện theo uỷ quyền owner. F02/F03 sửa rõ P10-D14/D16 và R03a bên dưới: giữ lineage credit mạnh hơn theo từng stat một lần, cộng credit do luyện mới, áp dụng cả Normal Star-up; không tính buff/gear vào di truyền. Đây là Phimond design, chưa runtime/migration. P11 v2 đã đóng2026-10-12; cập nhật v3/160 ngày2026-10-13 đồng bộ14 role4★/5★ và8 authored IDs P10, giữ ngân sách/grade/kế thừa và ưu thế8 Race; layout smoke đã sửa và PASS; xem [readiness](phases/P11-stats/P11-readiness.md). Nội dung R03a cũ được giữ làm lịch sử, không ghi đè amendment này.

**Outcome:** Người chơi hiểu sức mạnh pet đến từ đâu và có lý do giữ, luyện hoặc chọn một cá thể làm bố mẹ.

- **P11-R01:** Thiết kế HP/ATK/MAG/DEF/SPD/Status Resistance theo baseline P10; một DEF dùng chung và một Status Resistance ảnh hưởng xác suất nhận status, không giảm thời hạn. **MP là resource riêng**, P11 chốt maxMP, tăng trưởng và hồi phục, P13 chốt tiêu thụ. Không có stat kháng nguyên tố riêng; Element chart thuộc P13. Công thức/hệ số phải được review trước triển khai; hiển thị stat kế thừa đã chốt theo P10-R05.
- **P11-R02:** Phân biệt base species, quality/potential cá thể, growth, level, sao, resistance/status resistance, buff và trang bị. Kế thừa phải phản ánh phần chỉ số tăng do level của bố mẹ: cùng các yếu tố khác, bố mẹ luyện cao hơn lv20 cho trứng tốt hơn. Chốt phần đóng góp của level/base/growth/inheritance cũ để tránh cộng lặp qua thế hệ; tránh cộng buff/trang bị tạm thời vào di truyền. Độ cộng +xx chỉ tăng cap; lợi ích stat đến từ luyện level và kế thừa được tính riêng. Thiết kế phải duy trì ưu thế chỉ số của sao cao khi cùng level, đồng thời giữ giá trị chênh level lớn; đánh giá theo vai trò/budget, không biến thành mọi stat của mọi loài đều xếp hạng tuyệt đối.
- **P11-R03:** Pet sở hữu và quái ngoài map dùng quy tắc chỉ số nhất quán, có ngoại lệ boss được khai báo; appraisal và UI giải thích phần ẩn/hiện.
- **P11-R03a — P10 chốt A (2026-09-28):** Cường hoá bảo toàn mức sàn bonus kế thừa theo từng stat của pet chính: `child.inheritance_bonus[s] >= main.inheritance_bonus[s]`, kể cả tại +99. Phần tăng thêm giảm dần, không trần cứng và không mặc định tăng tối thiểu +1. Đây là sàn bonus, không giữ tổng stat cấp cao, growth hoặc level; con vẫn nở Lv1. Không cộng lại bonus cũ sau khi đã tính trong tổng vĩnh viễn bố mẹ. P11/P16 chốt công thức/làm tròn; không tự áp sàn này cho nâng sao hay Special fusion. Luật game gốc tương ứng chưa xác minh.
- **P11-R04:** Review vai trò/build, tốc độ tăng sức mạnh qua thế hệ và ngân sách cho P13/P14; thiết kế lợi ích kế thừa giảm dần, không trần cứng (chốt B, 2026-09-28), và cách chuyển phần kế thừa khi nâng sao, không coi reset +00 là tự xóa hoặc tự nhân chỉ số di truyền; yêu cầu mô phỏng kiểm chứng khi triển khai, không khóa công thức số trong master plan.

**Exit gate:** Bộ stat và nguồn đóng góp/di truyền rõ, có kịch bản so sánh cá thể cùng loài/cùng sao/khác level được review, không khiến mọi pet cùng loài trở nên giống nhau.

### P12 — Thiết kế thế giới, liên kết và loại bản đồ

**Outcome:** Mỗi map có vai trò trong hành trình, đường đi/đường về và nội dung NPC/quái được xác định.

- **P12-R01:** World graph và liên kết portal, điểm đến an toàn, tuyến chính/nhánh, điều kiện mở vùng và đường hồi phục; phân biệt topology gameplay với ảnh nền APK.
- **P12-R02:** Phân loại thành phố/làng/hub NPC an toàn không có quái hoang; map dã ngoại có quái; trang trại riêng từng tài khoản; arena/challenge riêng nếu cần. Ngoại lệ combat ở hub phải được thiết kế riêng, không sinh quái từ pool mặc định.
- **P12-R03:** Mỗi vùng có NPC/dịch vụ, roster quái, phân bố/khu spawn và vai trò khám phá; level/XP cụ thể thuộc P15, lifecycle thuộc P01. Phân biệt quái chiến đấu với pet follower/trưng bày.
- **P12-R04:** Phân biệt map template và instance: public world, private farm theo owner; điểm vào/ra, quyền truy cập và tính bền vững. P06 hiện thực presence; không chờ P06 mới phát hiện farm dùng chung sai owner.
- **P12-R05:** Review route, readability, trở lại vùng cũ và thiếu tài nguyên; dành hook cho truyện P17, chưa viết truyện hoặc chốt toàn bộ số lượng map.
- **P12-R06:** Định hướng cảnh HD-2D theo mục 2: giữ nhận diện vùng từ game gốc, phát triển môi trường 3D riêng, camera có kiểm soát và vùng chơi thoáng. Phân biệt hình khối trang trí với mặt phẳng X/Y có walkable/NPC/portal; không phát sinh tầng đi lại. Bàn giao ràng buộc cảnh/asset cho P01 kiểm chứng web trước sản xuất diện rộng.

**Exit gate:** World graph, ma trận loại map/NPC/quái/quyền truy cập, tuyến mở vùng và ràng buộc cảnh HD-2D bàn giao P01 được review; không có portal cụt ngoài chủ ý, farm lẫn account hoặc mặc định quái xuất hiện ở khu an toàn.

**P12 documentation promotion — 2026-10-12:** [D01–D60](phases/P12-world/P12-decision-registry.md), [owner-approved supplemental scope](phases/P12-world/P12-scoped-design.md), [gaps](phases/P12-world/P12-gap-analysis.md), [pending SCPs](phases/P12-world/P12-spec-change-proposals.md). Owner authorized documentation/spec updates theo D01–D60/FLOW-01/Q01–Q09. Preservation/governance contracts được promotion trong các section liên quan; không gắn source verified, cấp quyền stage/engine migration hoặc đóng P12.

**P12 staged scope — owner-authorized documentation promotion 2026-10-12:** World Registry và directed graph draft bao phủ các nguồn local được phép, không bỏ map chưa làm. Detailed scope đề xuất: City, toàn vùng Emerald Forest, Treasure Beach, Farm, arena/challenge phục vụ tuyến đó và mọi dependency critical về đường đi/unlock/recovery/tài nguyên; exact Map IDs/submaps cần owner duyệt sau inventory. Vùng ngoài scope có explicit unknown/deferred, owner/phase/reason; critical không defer.

**Baseline entry khác phase closure:** owner-reviewed P12 baseline đủ identity/bounds/X-Y/collision, portal/access/safe arrival và tuyến Emerald tới safe hub + đường về hoặc recovery hợp lệ có thể mở một prototype P01 được cấp quyền riêng. Topology/access unresolved chặn phần phụ thuộc. Collision/safe arrival cục bộ chỉ reconstructed sau approval, không shortcut/gate bypass/interaction change; collision đổi connectivity phải xử lý như topology. Baseline không đóng P12, không hoàn tất P01 và không cấp quyền triển khai gameplay ngoài slice được duyệt. Dependency P01 trước full exit vẫn giữ; ngoại lệ entry chỉ cho prototype scope đã cấp quyền.

**Giữ thứ tự D51:** Stage 1 global local-source audit → Stage 2 Emerald + critical outward links → Stage 3 Golden Scene/render rồi traversal/benchmark phối hợp P01 → Stage 4 detailed-world expansion → Stage 5 exit review. Mỗi stage có authorization riêng; Stage 3 diễn ra khi P12 còn mở và trước mass conversion. Prototype kiểm chứng X/Y/collision/portal/arrival/access; NPC/quái presentation không là service/spawn/combat acceptance. Engine selection/migration riêng sau benchmark evidence.

**P12 Exit:** giữ P12-R01–R06 và exit gốc; thêm evidence/validation + complete scoped portal/NPC/spawn/access/type/ownership/recovery matrices, global coverage/conflict/deferred register, zero unresolved critical trong approved scope và owner exit review. Prototype readiness không thay P12 Exit; Golden Scene hoặc số stage hoàn tất không tự đóng phase. Phần không thuộc P12 giữ downstream owner; P12 phối hợp Stage 3 không phải nghiệm thu toàn P01.

**P12:D37–D41/D46 — farm contract:** fixed layout (D40 Option A), không placement/decorations customization. Farm private/account-owned mặc định; owner invitation có read-only visits/di chuyển, server authorization/revocation; khách không dùng/lấy pet/egg/item. Selected display tham chiếu PetInstance thật; limited optional idle/roaming không copy inventory/EXP/ownership, có budget/evidence/approval. Pet display D39 không đổi layout D40. Faithful farm và functional expansion được duyệt phải phân biệt source/new; không coi mọi công trình/NPC vốn có ở bản gốc. P12 bàn giao layout/access contract; P03/P16 quản lý/display, P06/P07 visits/presence và P19/P16 bảo vệ assets. Không implement multiplayer visits hoặc cơ chế farm ở phase design.

### P01 — World HD-2D, traversal, HUD/menu và cấu hình web

**Outcome:** Người chơi đi tới đâu nhìn thấy đúng vị trí, tương tác đúng vật thể và không bị mắc kẹt/vào trận ngoài ý muốn.

- **P01-R01:** Một mô hình tọa độ X/Y giữa map, renderer, NPC, portal, spawn; bounds và safe arrival hợp lệ khi qua cổng, reconnect, đổi content.
- **P01-R02:** Walkable/collision dữ liệu theo map, camera/framing/layer đúng; sửa các mảng ghép rừng và seam thấy trong playtest. Không suy ra collision từ một ảnh nền rồi coi là dữ liệu lịch sử chính xác.
- **P01-R03:** Giữ phím/D-pad mượt; release/focus loss/menu/battle dừng đúng; click-to-approach đi đường hợp lệ, bị chặn thì dừng và giải thích. Nội suy không teleport hoặc xuyên vật cản được server chặn.
- **P01-R04:** NPC/portal proximity hai chiều và điều kiện sử dụng thống nhất; phản hồi bị khóa map/NPC ngoài tầm rõ ràng.
- **P01-R05:** Chốt spawn lifecycle cho solo: contact, target identity, active battle, defeat/capture/flee, cooldown/respawn, reconnect. Phân biệt private encounter với shared spawn; chưa giả lập tranh quái multiplayer.

- **P01-R06:** **Task review gameplay & game design bắt buộc:** Review cảm giác di chuyển, đường đi, khả năng đọc map, mật độ gặp quái, contact/cooldown và nhịp khám phá. Đo thao tác hụt, mắc kẹt và encounter ngoài ý muốn; chỉnh để di chuyển/gặp quái tự nhiên, kiểm tra silhouette nhân vật và quái vẫn rõ trên map. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

- **P01-R07:** Nền render môi trường 3D + sprite 2D theo mục 2; ánh xạ X/Y gameplay vào cảnh, camera/pivot/bóng/occlusion thống nhất. Kiểm chứng Web Compatibility và blur phù hợp web trên cảnh đại diện trước sản xuất hàng loạt môi trường; không đổi model server hoặc redraw roster mặc định.
- **P01-R08:** Tải/giải phóng tài nguyên theo map và nhu cầu, cache hữu hạn; kiểm soát peak qua portal/đổi preset và giật do tải shader/texture. Chốt ma trận thiết bị/trình duyệt, budget bộ nhớ/tải/frame theo bằng chứng; đo riêng CPU/Wasm, texture/GPU và phần không quan sát được, không ghi một chỉ số heap là tổng RAM.
- **P01-R09:** **HUD/menu foundation trước màn cấu hình:** chốt khung world/HUD/log/nút cảm ứng và luồng menu/back/focus, vùng an toàn, resize/xoay/keyboard ảo. Lối Menu → Cài đặt được review trước tích hợp P01-R10; không đợi P05 và không biến Next.js thành HUD gameplay thứ hai.
- **P01-R10:** Menu → Cài đặt → Đồ hoạ có Low/Medium/High, giới hạn 30/60 FPS riêng, lưu lựa chọn/fallback và chuyển mức an toàn theo mục 2. Chứng minh giảm tài nguyên/chi phí thực ở Low bằng đo đạc, không chỉ đổi nhãn; giữ nguyên thông tin và luật gameplay, không tự pause online. Auto chưa bắt buộc.

**Sprint đề xuất:** coordinate/proximity và kiểm chứng HD-2D/mobile web trước sản xuất art diện rộng; collision/navigation/camera; HUD/menu foundation **trước** tích hợp cấu hình; asset lifecycle/presets; spawn/transition/recovery. Chia sprint cụ thể trong spec P01, không coi đây là implementation plan.

**Exit gate:** Chạy được một route city→forest→city→ranch bằng keyboard/D-pad/click; không xuyên chướng ngại/teleport; gặp đúng quái; rời trận không lặp vô hạn; vị trí khi reconnect khớp state hợp lệ. Playtest các góc map, cửa sổ đổi tỷ lệ và focus loss. Có cảnh HD-2D đại diện chạy trên desktop web và điện thoại iOS/Android trong ma trận đã chọn; HUD/menu/cấu hình thao tác được, đổi preset/portal không tích luỹ tài nguyên vô hạn. Báo cáo budget, giới hạn và thiết bị chưa đạt; native smoke không thay bằng chứng web, chưa đạt gate thì chưa sản xuất hàng loạt môi trường.

**Ngoài scope:** Shared-world ownership và party follow, thuộc P06/P07.

### P13 — Skill pet/quái và tương tác giữa các hệ

**Outcome:** Skill tạo lựa chọn chiến thuật thông qua phối hợp, khắc chế và xử lý trạng thái, giữ bản sắc nuôi/lai pet.

- **P13-R01:** Thiết kế skill theo Species Native Skill Pool, Inherited Skill Pool và eligibility Race/quest/item/trainer nếu được chọn; Family không là trục trùng Race. Race và Element không ánh xạ 1:1. **Đánh thường là action riêng, không chiếm slot skill**, pet mới nở chưa học skill vẫn đánh thường được. Nhánh vật lý/phép, damage/support/control, học/nâng/thay skill và điều kiện dùng thuộc P13; không tự cấp toàn bộ skill cho pet. Quái dùng pool/hành vi theo loài/vùng/level.
- **P13-R01a — P10 quyết định 2026-09-28:** Level là điều kiện học skill, không khóa sử dụng skill đã học được giữ sau Pet → Egg → nở lại Lv1. Skill giữ lại dùng được ngay nếu đủ MP và thỏa điều kiện sử dụng khác của P13. Trứng mới từ dung hợp/bắt vẫn nở với 0 current skills; inherited pool không tự trở thành skill đã học. Đây là quyết định thiết kế, chưa xác minh hành vi game gốc.
- **P13-R01b — P10 quyết định 2026-09-28:** Chốt A cho Species Native Skill Pool: số skill có thể khác giữa các loài, P13 thiết kế nội dung/số lượng theo vai trò và bản sắc; không ép cùng số lượng. Giới hạn 6 current skills giữ nguyên, pool không tự thành skill đã học. Cân bằng xét chất lượng và phối hợp skill, không chỉ số lượng; pool APK của 152 loài chưa được xác minh đầy đủ.
- **P13-R02:** Thiết kế `skill.element` đối chiếu `target.element`; không STAB và không stat kháng nguyên tố riêng. Phân biệt tương tác sát thương, phối hợp tăng cường và giải trạng thái; **một Status Resistance chung** tác động xác suất nhận mọi trạng thái bất lợi: khống chế, độc/cháy và giảm chỉ số (chốt A, 2026-09-28). Không giảm duration, sát thương trực tiếp hoặc sát thương mỗi tick của trạng thái đã áp thành công; kháng được trạng thái kèm đòn không xóa sát thương trực tiếp của đòn đó. P13 chốt bảng hệ, hệ số, hit/crit, thời hạn/stack và cách UI giải thích.
- **P13-R03:** Thiết kế single/group target cho PvE 1 pet vs 3 quái (P02), party tối đa 3 người mỗi người 1 pet, PvP 3 pet mỗi bên (P07). Không buộc tất cả người chơi tham gia party mới dùng được hệ skill cơ bản.
- **P13-R04:** Giữ khác biệt species skill pool với skill bố mẹ thực sự học; ràng buộc học/kế thừa skill chung, skill cùng hệ và skill khác hệ phối hợp P16, tránh một combo vừa tối ưu mọi map vừa triệt tiêu vai trò mọi hệ khác. **Chốt A (2026-09-28):** eligibility kế thừa theo từng skill, có thể cho nhiều Race hoặc giới hạn Race cụ thể; khác Element với pet con không tự bị loại. Skill hợp lệ chỉ vào inherited pool để học, không tự thành current skill. Level học được xét lúc học, không dùng level ban đầu của con để loại khỏi pool. P13/P16 chốt giới hạn từng skill; chưa duyệt mọi skill đều kế thừa được.
- **P13-R05:** Review ma trận tương tác và kịch bản counterplay; có kế hoạch kiểm chứng vòng lặp buff/control vô hạn và phản hồi chiến đấu, không liệt kê hàng trăm skill ở đây.

- **P13-R06:** **Ghi chú bắt buộc khi viết phase spec/implementation plan:** brainstorm bản sắc loài trong cùng tộc/sao (vai trò, growth, skill pool); phân biệt skill chung, bản địa và skill thực học kế thừa. So sánh phương án kế thừa khác hệ có giới hạn, số slot, skill vật lý/phép và giải trạng thái; giữ giá trị bố mẹ ngoài stat, tránh pet có mọi ưu điểm 8 hệ. Giới hạn đã chốt 6 current skills; pool bản địa khác nhau theo loài, eligibility theo từng skill. Chưa phê duyệt công thức hay cho mọi skill đều được kế thừa. Kết luận design phải có trước task implementation liên quan, phối hợp P10/P16.

**Exit gate:** Species/Race eligibility, native/inherited/common skill pools và Element chart độc lập được review; có ví dụ vật lý/phép, đánh thường khi 0 skill, tăng cường, tương khắc, triệt tiêu và trung tính. Mỗi tình huống ghi rõ solo PvE 1v3, party hay PvP 3v3; gate runtime lần lượt thuộc P02/P07.

### P19 — Hệ thống items và vật phẩm chia EXP

**Outcome:** Vật phẩm có loại, công dụng, nguồn nhận và quy tắc sử dụng nhất quán; phục vụ combat, training, trang bị và học công thức.

- **P19-R01:** Thiết kế catalog item theo chức năng: hồi HP/MP, bắt pet, nguyên liệu/chi phí dung hợp-ấp nếu được chọn, vật phẩm nhiệm vụ, EXP share, bản vẽ pet và trang bị tham chiếu P14. Mỗi item có ID, tên/mô tả, hình/icon, rarity, stack và điều kiện dùng; không tự thêm crafting/housing hoặc loại tiền mới.
- **P19-R02:** Nguồn nhận/tiêu: quái, shop, quest, event và admin grant theo allowlist từng loại. Thiết kế drop table theo quái/map và độ hiếm, kiểm soát gold/material sources-sinks. Công thức 5★ bị loại khỏi mọi drop quái kể cả boss/quái sự kiện; thưởng event trực tiếp hoặc admin gửi do P20 quy định.
- **P19-R03:** Inventory/kho có ownership, count/stack/capacity, trang bị/đang dùng/tiêu một lần; chốt bound/tradable/sell/discard theo loại trước triển khai. Intent dùng item bị từ chối vì sai điều kiện không mất đồ; kết quả gameplay thất bại như bắt pet hụt vẫn tiêu item theo luật đã chốt; retry/reconnect không dùng/nhận hai lần. Luật UI tích hợp ở P03, không cần thêm màn hình mới chỉ để chia phase.
- **P19-R03a — P10 quyết định 2026-09-28:** Phase Item định nghĩa hòm thư hệ thống của player để nhận trang bị trả về khi túi đầy: dung hợp tự tháo đồ cả hai bố mẹ, Pet → Egg tự tháo đồ pet; phần đủ chỗ vào túi, phần dư vào thư. Chốt lưu thư, nhận đồ, sức chứa/thời hạn và retry đúng một lần tại P19, phối hợp P14/P16. Không làm mất/nhân đôi đồ; thao tác và việc ghi nhận đồ vào túi/thư phải nhất quán. Quyết định này không mở thêm thư giữa người chơi.
- **P19-R03b — P10 quyết định 2026-09-28:** Hòm thư hỗ trợ pet bố mẹ khôi phục khi tách mà kho pet thiếu chỗ. Lưu nguyên identity và trạng thái snapshot đã khôi phục; pet chưa nhận không được dùng/giao dịch. Nhận khi đủ chỗ vào kho, đúng một lần, không reset level hoặc đổi thành trứng. P19/P16 chốt dung lượng, thời hạn lưu, UI nhận và thứ tự đưa bố mẹ vào kho/thư; không tự suy ra hạn thư. Tách tiêu con và ghi nhận cả hai bố mẹ vào kho/thư phải nhất quán, không mất/nhân pet.
- **P19-R04:** **EXP share là item bắt buộc trong thiết kế:** cho pet mạnh kéo pet yếu trong danh sách tối đa 3 pet. Chốt item trang bị hay kích hoạt/tiêu hao, phạm vi nhận EXP, tỷ lệ chia hay bonus, thời hạn/số lượt, pet gục/cap, thay roster giữa trận và party. Chưa chốt con số; không áp XP share miễn phí, không nâng thẳng pet mới nở lên level bố mẹ. P15 đo pacing qua combat thật.
- **P19-R05:** Event/admin gửi vật phẩm có người nhận, nguồn/lý do, quyền hạn và nhận một lần; xây flow cấp/nhận tối thiểu không phụ thuộc mail/auction P08. Chốt xử lý túi đầy và học công thức 5★ qua P20. Không gửi vật phẩm thật cho user trong lượt viết plan.
- **P19-R06:** Review gameplay/game design đầu-trong-cuối phase theo mục 2: hiểu công dụng, nguồn farm, chi phí, độ hiếm và lợi ích EXP share; xác định công thức/balance còn cần P15/P20 kiểm chứng, không coi catalog JSON là hoàn thành.

**Cập nhật owner 2026-11-17 (D29–D35, chi tiết [P19-design](phases/P19-items/P19-design.md)):** thêm tiền **Tinh Thạch** kiếm trong game, không nạp tiền thật, chỉ từ event/admin/mốc, theo nhân vật (thay câu "không tự thêm loại tiền mới" ở R01); shop Tinh Thạch bán chia/nhân EXP, mở rộng, vật phẩm pet hiếm, bản vẽ 5★ và thần thú 4★/5★ (sửa nguồn 5★ ở R02/D23; bản vẽ 5★/thần thú đã bỏ khỏi tiệm 2026-12-23, P20-D10); quái rơi EXP + vàng + bản vẽ 1★–4★ + hạt/sâu vườn + đồ cường hoá trang bị 4★/5★ ở phòng bí mật, thuốc/seal/nguyên liệu chỉ mua ở quầy NPC riêng; túi theo ô; binding theo loại; thư không hết hạn có trần mềm; EXP share theo thời gian online, cả 3 pet nhận 100%, không giới hạn chênh cấp ngoài cap sao (R04); admin grant bằng CLI. Trang bị thật vẫn thuộc P14, kinh tế giữa người chơi vẫn thuộc P08.

**Exit gate:** Thiết kế item/nguồn dùng được review; khi triển khai, nhận→xem→dùng/tiêu/lưu lại qua relog hoạt động, retry không nhân item, nguồn cấm bị chặn. Item EXP share có contract đủ cho P02/P15; gate chia EXP và kéo level cuối cùng thuộc P15. Trang bị và bản vẽ có liên kết đúng P14/P20.

**Ngoài scope:** Crafting, housing, auction/mail đầy đủ, tiền thật và auto farm offline.

### P02 — PvE auto: một pet đấu ba quái

> **Trạng thái 2026-11-27: ĐÓNG** — [P02-closure.md](phases/P02-pve/P02-closure.md). Quyết định D01–D10 ở [P02-scope.md](phases/P02-pve/P02-scope.md) §4.1 (Phòng thủ −50%/+10% MP, thua khi pet đầu gục, Tự động nhớ sang trận sau, trần 50 lượt, thưởng theo cấp quái × hệ số đàn 1,0/1,3/1,6, đổi mục tiêu tự động, tặng đòn đầu khi chọn pet). Định hướng sau đóng C1–C6 (quái thường giữ đơn giản để farm; độ khó qua cấp map + boss/map đặc biệt ở P15; party 3 người mỗi người 1 pet ở P07): [combat-overview.md](../design/combat-overview.md).

**Outcome:** Chạm quái vào trận PvE auto với pet đầu danh sách đối đầu 3 quái; đọc rõ từng actor/target, kết quả và trạng thái auto.

- **P02-R01:** Command→skill/item→target→submit→resolution→next turn/result có state rõ; back/cancel/disabled/busy không gửi lệnh thừa. Auto PvE có chỉ báo, xử lý target chết và MP/item không đủ; quyền dừng/chuyển lệnh tay/capture cần chốt trong spec, không tự mở auto farm offline.
- **P02-R02:** Event playback dựa trên kết quả server: actor/target, hit/miss, damage/heal, status/buff, MP/item, capture, faint; cân chỉnh duration theo clip và reference, không tự đoán damage từ hiệu ứng.
- **P02-R03:** Kiểm tra tất cả mapped species/action: quay vào đối thủ, chân/shadow/HP/name/target marker cùng anchor; sprite attack không dịch sai hitbox; kết quả không biến mất trước effect cuối.
- **P02-R04:** Trình bày skill cost, học/chưa học, MP thiếu, item hết, seal/capture restrictions; không cho thao tác trông khả dụng rồi chỉ trả lỗi chung.
- **P02-R05:** Win/loss/flee/capture là bốn flow rõ, có reward/destination/recovery; pet gục vẫn có đường tiếp tục chơi. Resume battle khôi phục turn/resources/target state, không gửi lại action chưa rõ kết quả.

- **P02-R06:** **Task review gameplay & game design bắt buộc:** Review quyết định attack/skill/item/defend/capture/flee, nhịp chờ giữa lượt, feedback và khả năng hiểu thắng/thua. Đo thời gian trận, thời gian chờ, chọn nhầm và lỗi hiểu turn; tối ưu flow/timing, đề xuất balance riêng nếu cần; giữ tạo hình và hướng/pivot của mọi actor. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

**Sprint đề xuất:** S01 command/result/reconnect flow; S02 animation, floating feedback và status; S03 auto/capture/edge cases + battle fidelity acceptance.

**Exit gate:** Chạm quái→auto pet đầu vs 3 quái, xử lý target đã chết/bị bắt và điều kiện kết thúc; chơi bằng UI thật đủ bốn kết quả; xem rõ hit/miss/heal/status trên wire thật; test duplicate request, stale turn, disconnect trước/sau ack và finishing blow. Không còn bug hướng/pivot ở bộ pet alpha.

- **P02-R07:** Người chơi mang tối đa 3 pet, pet đầu ra trận solo; encounter sinh 2–3 quái **cùng loài, cùng cấp** (40%/60%), mỗi quái là một đơn vị A/B/C riêng; quái khác loài chỉ cho boss/sự kiện (P02-D01, owner 2026-11-18); server quyết định loài/level theo map. Single/group target, chết/bắt/chạy và kết thúc trận phải xử lý nhiều quái; chọn loài/bố trí/đổi pet giữa trận là decision của phase, không tự bật cả 3 pet người chơi. Kế hoạch giữ/resume battle 1v1 cũ phải rõ.

- **P02-R08:** Combat trong cảnh HD-2D ở cả Low/Medium/High: đủ vùng lấy nét cho actor/target, rõ HP/status/hit/capture/result; chỉ giảm chi tiết phụ. Đo VFX trên mobile web và kiểm tra đổi cấu hình không làm sai playback hoặc gửi lệnh thừa; là phần bắt buộc của exit gate P02.

**Ngoài scope:** Party và PvP thuộc P07; auto farm không giám sát/offline chưa được chọn. Multi-target PvE thuộc chính P02.

### P14 — Hệ thống trang bị cho pet

**Outcome:** Trang bị tạo lựa chọn build bổ trợ pet, với flow nhận–xem–trang bị–tháo rõ ràng.

- **P14-R01:** Chốt loại/slot, điều kiện trang bị theo pet, nguồn nhận và ngân sách stat theo P11; scope đã yêu cầu; video có tab trang bị ở 01:58–01:59, nhưng chưa xác minh số slot, loại đồ và công thức bonus gốc.
- **P14-R02:** Quan hệ với inventory/storage, binding/trade, active/retired pet và lifecycle dung hợp: dung hợp/Pet → Egg tự tháo đồ về túi, phần thiếu chỗ gửi hòm thư player theo P19-R03a. Tách khôi phục bố mẹ không mặc đồ; snapshot không tạo lại trang bị đã trả về túi/thư.
- **P14-R03:** Hiển thị so sánh trước/sau; persist/reconnect nhất quán; không cộng trùng chỉ số hoặc tạo đồ qua tháo/lắp/retry. Luật kế thừa pet không mặc nhiên kế thừa bonus trang bị.
- **P14-R04:** Review giá trị build so với sao/level/quality/skill; cân bằng để trang bị không xóa động lực bắt và lai cá thể tốt. Set bonus không tự thuộc scope. **Đổi scope 2026-11-27 (owner D36):** rèn và cường hoá (tụt cấp từ +6, không vỡ) thuộc P14; 6 ô; đồ N★ chỉ cho pet đúng N★. Thiết kế đã triển khai: [P14-design.md](phases/P14-equipment/P14-design.md).

**Exit gate:** Luật trang bị được chốt và một vòng nhận–lắp–dùng trong trận–tháo–đăng nhập lại kiểm chứng được khi triển khai; có xử lý trang bị của bố mẹ trước dung hợp, không mất/nhân đồ.

### P15 — Level quái theo map và tiến trình luyện pet

> **Trạng thái 2026-12-15: ĐÓNG** — [P15-closure.md](phases/P15-training/P15-closure.md). Quyết định D01–D08 ở [P15-scope.md](phases/P15-training/P15-scope.md) §0; dải cấp `data/world/levels.json`; bàn giao P01/P03/P04/P16/P07/P08/P09 ở closure §5.

**Outcome:** Người chơi biết luyện pet ở đâu, nuôi được hai bố mẹ đạt điều kiện và đưa pet con trở lại vòng chơi.

- **P15-R01:** Thiết kế dải level quái theo vùng/khu spawn, độ khó/skill, XP/drop, tuyến mở map/arena, phân biệt trainer level và pet level. Các khoảng level lịch sử là reference theo phiên bản, chưa là bảng cân bằng cuối.
- **P15-R02:** Áp ngưỡng lv20 đủ dung hợp và cap theo sao + độ cộng của P10. Luyện cao hơn cải thiện chỉ số trứng, không bắt buộc max cấp; so sánh hiệu quả thời gian giữa dung hợp sớm và luyện sâu trước dung hợp.
- **P15-R03:** Đo thời gian/công sức nuôi **hai** bố mẹ, nhiều thế hệ tới 5★, pet con level thấp và trở lại vùng cũ, các vòng bổ trợ giữ sao và đường luyện tới cap cao nhất lv199. Không mặc định phải tạo 199 map hoặc một map cho mỗi level. Pet nở lv1 phải farm lại từ các map thấp, không có sân tập/bù level riêng. Mang tối đa 3 pet; item EXP share theo P19 cho phép pet mạnh kéo pet yếu. Chốt tỷ lệ chia, đối tượng nhận, giới hạn chênh level và xử lý pet chạm cap khi thiết kế; không tự chia EXP khi thiếu item. Farm cá nhân không mặc nhiên sinh XP.
- **P15-R04:** Economy cơ bản gồm seal, hồi HP/MP, học skill, đồ, dung hợp và ấp; đường phục hồi khi hết tài nguyên/pet gục. Review nhịp grind, chênh level, phần thưởng boss/arena và lý do đi nhiều map thay vì một bãi tối ưu duy nhất.

**Exit gate:** Có tuyến luyện theo sao/level/map được review và playtest khi tích hợp, đo được thời gian tới hai bố mẹ đủ điều kiện; kiểm tra đi lại map thấp để farm từ lv1 và trường hợp kéo level bằng item EXP share; đo EXP khi không có/có item và tổng thưởng không bị nhân ngoài luật. P04 nghiệm thu lại toàn bộ từ account sạch.

### P20 — Bản vẽ pet, học công thức và nguồn thu thập theo sao

**Outcome:** Người chơi nhận bản vẽ có hình pet, dùng một lần để học công thức, rồi dùng công thức lâu dài cho các lần dung hợp/cường hoá đủ điều kiện.

- **P20-R01:** Tách ba khái niệm: **bản vẽ** là item có hình/định danh pet; **công thức đã học** là quyền dùng lâu dài; **lần dung hợp/cường hoá** là thao tác tiêu hai pet và chi phí riêng. Tiêu bản vẽ khi học thành công, không tiêu lại quyền công thức mỗi lần; một file ảnh đơn thuần không cấp quyền học.
- **P20-R02:** Độ hiếm tăng theo sao. Công thức 1★–4★ có thể rơi từ quái với nguồn phân theo vùng/loài/độ khó; tỷ lệ cụ thể chốt sau. Công thức 5★ **chỉ nhận qua thưởng sự kiện hoặc admin gửi**, không nằm trong drop table quái thường/boss/quái sự kiện. Không tự thêm quest/shop như nguồn 5★, kể cả shop Tinh Thạch (owner 2026-12-23, P20-D10, thay ngoại lệ của D30); quyền học không tự mở chỉ vì đã thấy pet trong bách khoa.
- **P20-R03:** Công thức liên kết loài/hình pet đích, bậc sao, nhánh áp dụng và điều kiện pet chính/phụ. Chốt quy ước sao nhãn theo pet đích, recipe riêng hay dùng chung cho nâng sao/bổ trợ, tiêu chí asset đầu ra đủ dùng; bảo đảm hai pet cùng sao và ít nhất một bố mẹ cùng hệ đích khi nâng sao theo P16.
- **P20-R04:** Học công thức từ item trong túi; lưu lâu dài và còn sau relog. Chốt phạm vi account/character, xử lý học trùng, trao đổi/binding và bản vẽ thừa. Khuyến nghị học trùng bị từ chối không tiêu item, nhưng quyết định này phải ghi trong phase spec. Chưa chọn market/trade như điều kiện bắt buộc để tiếp cận công thức.
- **P20-R05:** Nguồn event/admin 5★ có quyền cấp, người nhận, danh sách thưởng/điều kiện event và lịch sử nhận. Có thể nhận vật phẩm ở event rồi học sau; hết event không xóa công thức đã học. Chốt chuyển nhượng bản vẽ 5★ có được phép hay không trước economy P08; không mở kênh mua bán để lách nguồn chỉ event/admin.
- **P20-R06:** Danh mục công thức gắn world graph và coverage asset 8 hệ/1★–5★: chỉ rõ nhánh có thể làm, thiếu công thức, thiếu pet nguyên liệu hoặc thiếu asset. Giải thích người chơi cần học công thức nào; chưa làm planner/preview nâng cao bị từ chối. Ghi rõ 5★ là nội dung được phân phối có kiểm soát, không hứa farm quái thường sẽ nhận được. Trước chốt progression/truyện chính, xác định campaign có cần 5★ hay không và người chơi bỏ lỡ event tiếp cận nội dung ra sao; không tự mở nguồn drop/shop mới để giải quyết.
- **P20-R07:** Review đầu-trong-cuối phase theo mục 2: dễ hiểu sự khác nhau bản vẽ/quyền học/chi phí mỗi lần, động lực farm 1★–4★, tiếp cận event 5★ và nguy cơ nhánh không có đầu ra. P16 tích hợp quyền công thức vào hai thao tác thật.

**Luồng hướng dẫn ở mức thiết kế sản phẩm:**

1. **Thu thập:** đánh quái ở vùng phù hợp để nhận bản vẽ 1★–4★; nhận thưởng event/admin cho 5★. Vật phẩm nằm trong túi, có hình/tên pet và sao; chưa học thì chưa được dùng công thức.
2. **Học:** chọn bản vẽ → thao tác học → server kiểm tra quyền sở hữu/chưa học → tiêu một bản vẽ và ghi quyền công thức cùng một kết quả bền vững. Retry không tiêu thêm bản vẽ; xử lý đã học phải được chốt rõ.
3. **Tra cứu:** công thức đã học tồn tại trong danh mục dung hợp/cường hoá; giải thích pet đích, nhánh áp dụng và điều kiện. Không yêu cầu người chơi giữ thêm một bản vẽ trong túi.
4. **Sử dụng:** tại nơi dung hợp theo P16, chọn công thức/nhánh và hai pet hợp lệ tối thiểu lv20, cùng sao. Kiểm tra asset đích, hệ tộc, chi phí và quyền dùng; áp trần đầu ra +99, không từ chối chỉ vì pet chính đã +99; công thức không thay thế điều kiện nguyên liệu.
5. **Nhận kết quả:** tiêu hai pet và chi phí theo P16 → trứng lv0 → ấp nở lv1; quyền công thức còn nguyên. Nâng sao và cường hoá dùng chung luật độ cộng P16-D01; cường hoá giữ loài/sao.
6. **Lặp lại:** chuẩn bị hai pet/chi phí mới để dùng lại công thức; không cần farm lại bản vẽ đó. Mất hai pet nguyên liệu không làm mất quyền công thức.

**Ví dụ minh hoạ convention cần chốt:** nếu nhãn sao bám pet đích, bản vẽ pet X 2★ dùng cho nhánh nâng hai pet 1★ thành X 2★; công thức bổ trợ X 2★ dùng hai pet 2★ với X làm pet chính. Bản vẽ 1★ vẫn có ý nghĩa cho cường hoá pet 1★, không tạo pet 0★. **P10-D23 đã chọn:** một bản vẽ pet X mở quyền công thức theo target Species. Loài thường 1★ mở cường hoá; loài thường 2★–5★ mở nâng sao vào đích và cường hoá đích. Special mở recipe cùng sao chính xác; quyền cường hoá Special còn chờ P10-O02. Không cần hai bản vẽ cùng đích cho hai nhánh thường. Không dùng ví dụ này thay luật loài/hệ/recipe thực tế.

**Exit gate:** Nhận item→học một lần→mất đúng một bản vẽ→còn quyền sau relog; học trùng/retry không mất đồ ngoài luật; danh mục 1★–4★ có nguồn hợp lệ, 5★ chỉ được cấp event/admin và không thể roll từ quái. Kiểm chứng dữ liệu recipe/asset không mồ côi. Khi tích hợp P16, dùng một công thức đã học qua ít nhất hai lần dung hợp/cường hoá hợp lệ vẫn còn quyền; từ chối recipe chưa học, sai pet, thiếu asset hoặc nguồn cấp không hợp lệ.

**Cần chốt ở phase detail trước implementation plan:** owner account/character; sao bản vẽ theo đầu ra; công thức chung/hai nhánh; loài/recipe đích; drop rate 1★–4★; duplicate/binding/trade; sự kiện và cấp admin; thời điểm nhận, túi đầy và nguồn hiển thị; không tự thiết kế schema/API hoặc công thức balance trong master plan.

### P03 — Quản lý pet, inventory và chuẩn bị lai tạo

**Outcome:** Bắt pet có ý nghĩa: xem được điểm mạnh, nuôi đúng hướng, chọn bố mẹ hiểu được chi phí và nhận thế hệ mới có thể sử dụng.

- **P03-R01:** Mapping domain→UI cho name/species/race/element/gender/star/level/XP, derived stats, quality/growth/resistances và appraisal visibility. Không dùng field gần nghĩa làm số liệu thay thế.
- **P03-R02:** Danh sách mang theo tối đa 3 pet, thứ tự slot quyết định pet đầu ra trận PvE; follower/active pet, sắp thứ tự ngoài trận/learn/release. Quyền đổi pet giữa trận chốt P02/P07; pet đang retired không thể dùng; ngoại lệ tách trứng hợp lệ ở P16 khôi phục chính bố mẹ đó về trạng thái sử dụng được. Tên/rename chỉ thêm khi chốt domain và validation.
- **P03-R03:** Inventory/shop tích hợp item rules P19 và bản vẽ/công thức P20: đúng icon đã map hoặc fallback rõ, count/stack, selection/detail, quantity/cost/confirmation; dùng item ngoài combat chỉ khi có rule tương ứng. Chốt capacity/storage ở sprint spec trước khi áp vào save đang có.
- **P03-R04:** Appraise/strengthen và chuẩn bị synthesis theo thiết kế P10/P16: chọn pet hợp lệ, giải thích từng điều kiện thiếu, trình bày chi phí và xác nhận tiêu hai pet; cơ chế chi tiết thuộc P16, không thêm scope preview/planner nâng cao từ Q05/Q06; kết quả dung hợp/trứng/con và phả hệ được tích hợp, nghiệm thu end-to-end ở P16. Không buộc mở companion web để hiểu kết quả.
- **P03-R05:** Recipe discovery/học công thức từ vật phẩm theo P20; learn skill theo NPC; companion journal/lineage đọc cùng dữ liệu. Trang bị là scope bắt buộc của P14; P03 tích hợp UI theo slot/stat rules đã chốt. Không dựng tab đồ giả.

- **P03-R06:** **Task review gameplay & game design bắt buộc:** Review giá trị của bắt/nuôi/chọn bố mẹ, khả năng hiểu stats/recipe, chi phí và hậu quả tiêu pet. Chơi flow từ quản lý pet đến sử dụng con lai, ghi số bước thừa và quyết định gây nhầm; kiểm tra portrait/sprite/biến thể giữ thiết kế hiện tại. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

- **P03-R07 — UI/UX refresh bắt buộc (owner quyết định 2026-12-02):** Toàn bộ plan UXR ([đánh giá + plan](phases/UXR-ui-refresh/UXR-review-and-plan-20261202.md)) nằm trong P03 và **phải hoàn thành trong P03**, không chuyển phase khác, không đóng P03 khi còn bước UXR dở. Gồm: UXR-0 hệ thống thiết kế + cổng kiểm ảnh chụp 3 cỡ màn; UXR-1 giao diện trận đấu; UXR-2 HUD/bố cục máy tính; UXR-3 túi, tiệm, Tiệm Tinh Thạch, hòm thư; UXR-4 linh thú, nhiệm vụ; UXR-5 phản hồi/chuyển động; UXR-6 lượt điện thoại. Mỗi bước nhận khi có ảnh trước/sau ở 1280×720, 1024×768, 390×844, không tràn ngang/chữ một từ một dòng, vùng chạm ≥ 44 px trên điện thoại, không còn hình CSS phẳng trong màn đó, test cũ vẫn đạt, và owner chấm ≥ 7/10.

**Sprint đề xuất:** S00 UXR-0 (nền tảng, làm trước mọi sprint khác); S01 pet/schema/inventory UX + UXR-3, UXR-4; S02 training/appraisal + recipe eligibility + UXR-1, UXR-2; S03 chọn bố mẹ/strengthening/lineage + UXR-5, UXR-6 và chấm lại toàn bộ màn; phối hợp P14 về equipment và P16 về storage/trứng. Toàn bộ dung hợp nghiệm thu ở P16.

**Exit gate:** Qua UI thật bắt pet, xem/appraise chỉ số, học skill, quản lý trang bị/túi/kho và chọn hai bố mẹ; giải thích được điều kiện thiếu theo ruleset đã chọn. **UXR-0…6 hoàn thành theo P03-R07; bản chấm lại kiểu "người chơi khó tính" cho mọi màn đạt ≥ 7/10 và không màn nào dưới 6 (mốc 2026-12-02: trung bình 4,7).** Giữ được dữ liệu sau login lại; release/strengthen/retry không mất hoặc nhân pet/tài nguyên ngoài luật. Vòng dung hợp ra trứng và nở con nghiệm thu tại P16; account sạch và pacing toàn vòng nghiệm thu tại P04.

### P16 — Trang trại tài khoản, dung hợp và vòng đời trứng

**Thiết kế chi tiết:** [P16-design](phases/P16-breeding/P16-design.md) (owner duyệt 2026-12-23). Khi khác đoạn dưới, bản thiết kế này được ưu tiên.

**Outcome:** Mỗi tài khoản có nơi quản lý đàn pet, chọn dung hợp nâng sao hoặc bổ trợ, nhận trứng và nuôi thế hệ mới.

- **P16-R01:** Farm instance riêng theo account (sửa 2026-11-17, D32: **theo nhân vật** vì mỗi tài khoản có 3 nhân vật độc lập; P16 xác nhận), lưu tiến độ; vai trò quản lý pet/kho/ấp, NPC và quyền khách nếu chọn. Không tự thêm trồng trọt, xây nhà, sản xuất offline hoặc mua bán farm.
- **P16-R02:** Cả hai pet tối thiểu lv20; cần công thức tương ứng đã học theo P20, không tiêu lại bản vẽ mỗi lần; nhánh nâng sao cần hai pet cùng sao, lên đúng bậc kế tiếp khi có hình ảnh pet đích và ít nhất một bố mẹ thuộc hệ tộc đích. Chốt species/recipe đích, lựa chọn khi bố mẹ khác hệ, định nghĩa asset đủ dùng, chi phí/giới tính; cả hai nhánh tiêu cả hai pet và giữ phả hệ đã chốt. Nhánh bổ trợ dùng pet phụ bắt buộc cùng sao, giữ loài/hệ/sao pet chính, trả về trứng level 0 và tăng cường chỉ số/độ cộng. Không tự chọn đầu ra khác khi thiếu ảnh, không sinh 6★.
- **P16-R03:** Cả cường hoá và nâng sao đều ra trứng lv0; sau ấp là pet lv1, không giữ level chiến đấu bố mẹ. Trứng là trạng thái thật có ownership, dung lượng, điều kiện ấp/nở, hủy/di chuyển nếu được chọn và recovery khi offline/reconnect; không đổi tên child hiện tại thành “trứng” trong UI rồi coi đã xong.
- **P16-R03a — P10 cập nhật:** Pet hoàn nguyên về Egg được dùng item reroll growth; hatch không tự reroll, cố định kế thừa và snapshot bố mẹ giữ nguyên. Khi nở lại Lv1, tính lại MP tối đa theo trạng thái mới bằng luật P11 và đặt MP hiện tại bằng mức tối đa mới; không giữ số MP hoặc tỷ lệ MP của pet trước hoàn nguyên (quyết định thiết kế 2026-09-28, chưa xác minh hành vi game gốc). Các formula Special cùng sao dùng catalog nguồn và hồn thần thú riêng; luật chưa khôi phục cần chốt tại P16. Những quyết định P10 còn đang debate được theo dõi trong `phases/P10-pet-model/P10-review.md`.
- **P16-R04:** Con nhận bonus stat kế thừa theo P11 và pool skill từ current skills bố mẹ theo P13; growth profile được roll mới, không sao chép growth bố mẹ, có lợi ích từ chỉ số tăng theo level bố mẹ. Thiết kế độ cộng tối đa +99, cap gốc theo sao + độ cộng; công thức chốt 2026-12-23 ở [P16-design](phases/P16-breeding/P16-design.md) §2, dùng chung cho cả nâng sao; pet chính +99 vẫn được cường hoá và đầu ra giữ +99, không ép +99 mới cho nâng sao. Cặp khác độ cộng: cộng cả hai, pet +99 dùng được ở slot phụ; bảo toàn phả hệ của cả hai bố mẹ đã tiêu/retire; không dùng bố mẹ khi còn ở trạng thái đã tiêu. **Chốt A (2026-09-28):** con dung hợp đã nở được hoàn nguyên về Egg rồi tách lại đúng hai bố mẹ theo snapshot trước dung hợp. Tách tiêu trứng con và khôi phục bố mẹ về trạng thái dùng được trong cùng giao dịch, không nhân bản pet; tiến bộ của con không chuyển ngược sang bố mẹ, không hoàn phí dung hợp/reroll. Trang bị trả về túi hoặc hòm thư theo P19-R03a, không khôi phục từ snapshot; **Quyền sở hữu chốt A (2026-09-28):** quyền tách đi cùng con qua giao dịch hợp lệ; chủ hiện tại nhận cả hai bố mẹ, không trả về chủ cũ trong snapshot. Giữ identity/trạng thái bản thân bố mẹ, không chuyển trang bị đã tháo. Không được lách bound của bất kỳ bố mẹ nào; P08/P19/P16 chốt chi tiết binding. **Thiếu chỗ chứa pet chốt A (2026-09-28):** bố mẹ đủ chỗ vào kho pet, phần dư chờ nhận trong hòm thư chủ hiện tại, giữ nguyên trạng thái khôi phục. Pet trong thư chưa được dùng/giao dịch; nhận khi đủ chỗ, không tạo trứng hoặc reset level, không nhân bản. P19/P16 chốt lưu/nhận và thứ tự giao pet. Không có nhánh đổi build riêng cho 5★ +99. Cường hoá tại +99 vẫn tính kế thừa theo luật chung P11/P16; kế thừa dùng lợi ích giảm dần không trần cứng (chốt B), chưa chốt công thức/làm tròn và không mặc định mỗi lần đều tăng mọi stat. Đồng bộ planner, journal và bách khoa; trang bị xử lý theo P14.
- **P16-R04a — Sàn kế thừa cường hoá:** Áp P11-R03a cho từng chỉ số, kể cả donor yếu và pet chính +99. Mô phỏng mức sàn sau tính toán/làm tròn, không cộng lặp kế thừa cũ; vẫn tiêu hai pet và chi phí, tạo trứng/nở Lv1 theo luật chung.
- **P16-R05:** Cơ chế dung hợp/cường hoá phải được trình bày rõ trong phase spec; không thêm preview/planner nâng cao bị từ chối. Review toàn vòng bắt–luyện–chọn bố mẹ–dung hợp–nhận trứng–nở–dùng con, số pet/kho cần có, thời gian lặp tới 5★; đo cả nhánh nâng sao và bổ trợ pet 5★. So sánh lặp lv20 với nuôi gần max; mô phỏng lặp cường hoá pet chính +99 với độ cộng giữ +99, chuyển stat qua pet phụ/cặp chênh +, reset + khi nâng sao và lặp nguyên liệu nhiều thế hệ. Chốt B: bonus kế thừa không có trần cứng, mức tăng giảm dần; P11/P16 chốt công thức/làm tròn, P15 mô phỏng tốc độ tăng dài hạn.

**Exit gate:** Hai account có farm riêng; dùng lại công thức đã học qua nhiều lần dung hợp/cường hoá hợp lệ mà không cần thêm bản vẽ; UI hoàn thành vòng dung hợp/ấp/nở, con dùng được và lineage đúng sau relog. Retry/timeout ở mỗi bước không mất/nhân bố mẹ, trứng, đồ hoặc tiền; kiểm chứng +99 vẫn cường hoá với chi phí/tiêu pet đúng, đầu ra không vượt +99, nâng sao cộng độ cộng đúng P16-D01, trứng lv0→pet lv1, giới hạn 5★ và storage đầy. P04 tiếp tục đo vòng này từ account sạch.

### P04 — Onboarding, progression và content có phiên bản

**Outcome:** Từ tài khoản mới, người chơi tự biết bước tiếp theo và có đủ nội dung/tài nguyên hợp lý để đạt first synthesis rồi mở vùng mới.

- **P04-R01:** Quest chain giới thiệu di chuyển, NPC, combat, capture, heal, skill learning, appraisal, synthesis→trứng→nở và arena gate; contextual hints biến mất sau khi hiểu, không chiếm HUD lâu dài.
- **P04-R02:** Quest state/reward/marker/tracking nhất quán; điều kiện thiếu và đường quay lại NPC rõ; không nhận reward hai lần.
- **P04-R03:** Đo progression từ account sạch: thời gian trận, trận/bắt thành công, XP, tiền tiêu/thu, chi phí nuôi hai bố mẹ. Tách difficulty/cadence khỏi fidelity lịch sử; không tune bằng cảm giác hoặc cộng tài nguyên debug.
- **P04-R04:** Tích hợp active ruleset có version/provenance từ P10/P15/P16; lv20 và cap theo sao/độ cộng là luật sản phẩm đã chốt; level 30 và gender/race lịch sử là reference, không tự thay hai nhánh dung hợp của yêu cầu mới. Chuyển ruleset phải xác định save compatibility và công thức nào đổi.
- **P04-R05:** Tích hợp nguồn item/công thức P19/P20: 1★–4★ theo drop quái/vùng, 5★ chỉ sự kiện/admin (P20-D10), không để quest/drop thường lách luật 5★. Mở content theo vùng hoàn chỉnh: map/NPC/quests/spawns/pets/skills/recipes/items có source coverage, không tăng số lượng JSON rời rạc. Có validation IDs, economy sources/sinks và đường thoát soft-lock.

- **P04-R06:** **Task review gameplay & game design bắt buộc:** Review onboarding, động lực tiếp tục, độ khó, grind và sources/sinks từ account sạch. Đối chiếu thời gian tới first capture/synthesis/vùng mới và phản hồi người chơi; lặp tuning rồi chơi lại, ghi rõ thay đổi reconstruction so với nguồn. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

**Sprint đề xuất:** S01 first expedition/quest chain; S02 first synthesis pacing; S03 arena→beach→next region + catalog versioning.

**Exit gate:** Ít nhất một playthrough account mới tới dung hợp, nở con sử dụng được và mở beach không cần trợ giúp debug; lần hai kiểm tra save/recovery và thứ tự quest khác. Report chỉ ra thời gian/chi phí thực đo, chỗ phải grind và quyết định tuning. Không có dead-end khi hết potion/seal/vàng hoặc pet gục.

### P05 — HD-2D polish, HUD/UX, web packaging và solo alpha

**Outcome:** Một bản solo alpha dễ chạy, dễ đọc, trình bày nhất quán và có thể đưa người khác chơi thử.

- **P05-R01:** Hoàn thiện source mapping cho pet alpha, HUD, D-pad, shield, skill/item icons, panels/tabs/tooltips, background layers; ghi riêng asset khác phiên bản và chưa xác minh.
- **P05-R02:** Side-by-side các yếu tố kế thừa với timestamp và art target HD-2D được duyệt cho phần mới; không dùng pixel-match nền 2D cũ làm gate cho cảnh 3D. Typography Việt/Latin/CJK, selection/focus, truncation, scaling và resize ổn định. Hoàn thiện layout từ P01 cho desktop/mobile web, giữ nút/log dễ thấy, tỷ lệ hợp lý và vùng chạm; ghi rõ khác biệt có chủ ý so với video.
- **P05-R03:** VFX/audio feedback cho thao tác, hit/capture/result/portal; volume/mute và nguồn sử dụng asset rõ trước khi phân phối. Không lấy âm thanh khác game để mặc nhiên coi là bản gốc.
- **P05-R04:** Account/logout/reconnect/settings/help thực dụng; bản build không phụ thuộc `.tools` của máy tác giả hoặc test script tự tạo account. User progress không bị mất vì đổi sang build mới.
- **P05-R05:** External playtest theo kịch bản P01–P04, ghi blocker/friction bằng thời điểm và repro; baseline memory/frame/network trên máy được chọn. Kiểm tra companion API/catalog parity.

- **P05-R06:** **Task review gameplay & game design bắt buộc:** Review toàn bộ solo loop với người chơi thử: hiểu mục tiêu, điều khiển, nhịp chơi, lựa chọn và chất lượng nghe/nhìn. Đóng visual debt POC trong phạm vi alpha theo ưu tiên ảnh hưởng người chơi; so sánh bộ ảnh chuẩn để bảo toàn thiết kế nhân vật/quái vật, ghi riêng nợ chất lượng còn lại trước release. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

- **P05-R07:** Hoàn thiện HUD/menu trước nghiệm thu toàn bộ màn cấu hình kế thừa P01: khả năng tìm settings, back/confirm/focus, bàn phím ảo không che thao tác thiết yếu, log đọc được. Kiểm tra Low/Medium/High và 30/60 FPS, lưu lựa chọn qua reload, fallback storage, đổi preset trong world/combat/chuyển map; cùng thông tin gameplay trên mọi mức.
- **P05-R08:** Build renderer Web được duyệt (Godot Web là default khi benchmark/chọn engine chưa hoàn tất) phân phối được trên HTTPS; kiểm chứng Safari iOS và Chrome Android trên thiết bị cụ thể cùng desktop web. Đo tải đầu/cache, phiên chơi dài, peak memory, chuyển app/khoá màn hình/quay lại, reconnect và lỗi context/tab reload. Chốt phạm vi hỗ trợ theo evidence; không coi PWA hoặc desktop native pass là chứng nhận mobile web.

**Sprint đề xuất:** S01 asset/render/localization và HUD/menu polish; S02 hoàn thiện cấu hình/audio/web packaging; S03 solo alpha playtest trên ma trận thiết bị và sửa blocker.

**Exit gate M1:** Tải/chạy/login→full solo loop→quit/login lại trên build phát hành thử; không debug controls, không mất dữ liệu và không blocker. Các fidelity gap còn lại có danh sách rõ. HUD/menu/settings đạt P05-R07 và build web đạt P05-R08 trên ma trận được công bố; HD-2D là hướng riêng có đối chiếu nhận diện gốc, không gắn nhãn “clone hoàn chỉnh”.

### P21 — Nhịp chơi hằng ngày

**Outcome:** Mỗi ngày vào game 10–15 phút có việc ngắn, rõ, đáng làm; nghỉ vài hôm không thấy bị phạt.

- **P21-R01:** Việc trong ngày theo vùng: mỗi ngày vài việc ngắn chọn theo cấp, dùng lại hệ nhiệm vụ P04. Server chọn và chốt theo giờ Việt Nam; làm lại hoặc gửi trùng không nhận thưởng hai lần. Bỏ lỡ không mất chuỗi, không phạt.
- **P21-R02:** Sổ linh thú: đã gặp, đã có, đã ấp theo loài và theo vùng; thưởng theo mốc sưu tầm. Tính được cho nhân vật cũ.
- **P21-R03:** Danh hiệu và mốc thưởng một lần, là nguồn Tinh Thạch đều đặn đầu tiên theo D29. Danh hiệu để khoe, không cộng sức mạnh nếu owner chưa chốt khác.
- **P21-R04:** Lịch sự kiện dùng `events.json` có sẵn; có ít nhất một sự kiện mẫu chạy trọn vòng trên bản thử.
- **P21-R05:** Số thưởng đi qua mô phỏng kinh tế P15; không để việc hằng ngày thành đường luyện cấp nhanh nhất.
- **P21-R06:** **Task review gameplay & game design bắt buộc** theo mục 2, chơi thử ít nhất bảy ngày trong game.

**Sprint đề xuất:** S01 sổ linh thú và mốc thưởng; S02 việc trong ngày; S03 sự kiện mẫu, cân số và chơi thử.

**Exit gate:** Nhân vật mới và nhân vật cũ đều có việc đúng cấp; qua 0 giờ đổi việc đúng một lần kể cả khi mất mạng; tổng thưởng bảy ngày nằm trong trần đã chốt.

### P06 — Shared world và social nền tảng

**Outcome:** Hai người thật nhìn thấy và tương tác trong cùng một thế giới, không chỉ cùng kết nối tới API.

- **P06-R01:** Map/room ownership theo loại map P12, cô lập farm theo account P16 và quyền khách nếu được chọn; enter/leave, presence snapshot/delta, interest range và disconnect cleanup; không phát toàn bộ character/pet private state cho người khác.
- **P06-R02:** Remote actor interpolation, map transition và resync; quy tắc hai session cùng account phải chốt trước khi triển khai.
- **P06-R03:** Chọn private hay shared spawn cho từng loại nội dung; nếu shared, server giữ ownership/reservation/respawn và xử lý hai người cùng chạm. Không lấy latch của client làm khóa dùng chung.
- **P06-R04:** Nearby list và chat tối thiểu có identity, rate limit, mute/block; friends/invite state cần persisted contract. Không làm mọi channel ngay từ sprint đầu.

- **P06-R05:** **Task review gameplay & game design bắt buộc:** Review hai người cùng khám phá: nhận diện người khác, tranh/chia encounter, cảm giác đông map, nhiễu chat và khả năng tiếp tục solo. Playtest ownership/reconnect dưới góc nhìn công bằng và rõ ràng; kiểm tra remote actor không đổi tỷ lệ/phong cách thiết kế. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

- **P06-R06:** Chạy client HD-2D web thật trên ma trận thiết bị với preset phù hợp trong hot map, đo frame/memory và readability; server 50 CCU không thay bằng chứng client. Đạt bộ kiểm thử 50 CCU tại mục 2: world fan-out, battle/mutation load, reconnect và client thật dưới tải. Profile rồi tối ưu interest range/delta cadence, queue/backpressure, contention, DB pool/query/checkpoint theo bottleneck đo được; không mặc định cần nhiều replica để đạt 50 CCU.

**Sprint đề xuất:** S01 two-client presence; S02 disconnect/resync + spawn ownership; S03 nearby/chat/friends tối thiểu; S04 tải 50 CCU và tuning/playtest đông người.

**Exit gate:** Hai client qua nhiều map thấy đúng nhau; reconnect không nhân đôi actor; không rò data; simultaneous contact có kết quả đúng thiết kế; đạt profile tải/fan-out 50 CCU và budgets đã khóa tại P00, kèm playtest client thật dưới tải và report review gameplay đông người.

### P07 — Party tối đa ba người và PvP ba pet mỗi bên

**Outcome:** Party tối đa 3 người, mỗi người điều khiển 1 pet khi đánh quái; hai người đấu PvP bằng đội 3 pet mỗi bên.

- **P07-R01:** Party tối đa 3 user; mỗi user góp 1 pet khi đánh quái. Invite/accept/leave/kick/disband, leader, disconnect/rejoin và quyền vào trận; UI dựa trên đoạn nearby/party của video.
- **P07-R02:** Tái sử dụng multi-target PvE P02, mở rộng command ownership nhiều user, team/formation, target chết/không hợp lệ, thứ tự và timeout. PvP có 3 pet mỗi người (3v3); chốt bố trí, lượt/auto, điều kiện thắng và trường hợp thiếu pet hợp lệ. Số quái/độ khó encounter party cần chốt riêng; không mặc định tăng theo 3 quái mỗi user. Tương thích battle đang lưu.
- **P07-R03:** Single/group/self skill mapping, synergy/triệt tiêu nhiều actor theo P13 và target UX, reconnect giữa lượt, auto/AFK policy không chiếm quyền người khác.
- **P07-R04:** Reward/capture ownership, loot/XP split và leave/disconnect outcomes được chốt trước code; game không trao cùng một vật/pet cho hai owner ngoài rule đã chọn.

- **P07-R06:** Kiểm chứng party/PvP trong cảnh HD-2D trên desktop/mobile web và Low/Medium/High: vẫn đọc rõ đủ actor/target/HP/status, không mất lợi thế thông tin ở Low. Đo frame/memory/VFX của trận nhiều chủ sở hữu; kết quả là điều kiện của exit gate P07.

- **P07-R05:** **Task review gameplay & game design bắt buộc:** Review phối hợp nhóm, vai trò/lựa chọn, thời gian chờ đồng đội, đọc target/turn, chia thưởng và AFK. Chơi nhóm thật rồi chỉnh pacing và feedback; đánh giá đội hình đông có che sprite/UI hoặc làm mất nhận diện nhân vật/quái vật không. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

**Sprint đề xuất:** S01 party lifecycle tối đa 3 user; S02 battle ownership/renderer mỗi user 1 pet; S03 group skills/rewards/recovery và playtest party 2–3 user; S04 PvP 3v3, quyền điều khiển/thắng thua/reconnect. Sprint spec quyết định chi tiết sau.

**Exit gate M2:** Chơi party 2 rồi 3 client, mỗi người đúng 1 pet; từ chối người thứ tư. Hai client PvP có 3 pet mỗi bên, phân quyền command/target và thắng thua đúng; thành viên disconnect/timeout/leave không làm khóa trận hoặc nhân thưởng. Có replay/debug trace đủ hiểu command nào tạo kết quả nào.

**Ngoài scope:** PvP ranking/mùa giải và toàn bộ guild/auction; PvP cơ bản 3v3 nằm trong scope P07.

### P08 — Economy và meta mở rộng, chỉ triển khai nhánh đã chọn

**Outcome:** Mở rộng tương tác dài hạn mà không phá ownership hoặc economy đã kiểm chứng.

- **P08-R00a — P10 quyết định 2026-09-28:** Nếu pet/trứng con được chuyển chủ hợp lệ, quyền tách và snapshot bố mẹ đi cùng con; chủ hiện tại nhận bố mẹ khôi phục. Kiểm tra ràng buộc bound của cả hai bố mẹ để ngăn chuyển pet bị khóa qua dung hợp/tách; không suy ra mọi pet con đều tradable. Phối hợp P16-R04 và P19.
- **P08-R01:** Nền ledger/escrow và transaction nhiều account cho vật phẩm, pet, tiền; giới hạn tradable/bound/retired/active pet, idempotency và recovery. Một transaction aggregate đơn người hiện tại chưa đủ chứng minh an toàn.
- **P08-R02:** Tái sử dụng hòm thư hệ thống P19 (trang bị/pet overflow); mail delivery/claim/expiry có atomic claim theo chính sách retention đã duyệt, không tự áp expiry làm mất pet; direct trade hai bên xác nhận cùng offer version; reject khi một bên đổi offer hoặc disconnect.
- **P08-R03:** Auction listing/bid/buyout/expiry/return/fee dựa trên escrow; concurrent buyers, retry và job restart không tạo duplication. UI companion chỉ dùng cùng authoritative API.
- **P08-R04:** Guild/permissions, PvP ranking/mùa giải (không gồm PvP cơ bản P07), daily/repeatable quest là các sub-spec riêng: chỉ vào sprint sau khi xác minh reference hoặc ghi rõ thiết kế reconstruction.

- **P08-R05:** **Task review gameplay & game design bắt buộc:** Review game design cho từng nhánh được chọn: động lực giao dịch/meta, nguồn-tiêu tài nguyên, công bằng, rủi ro nhầm offer và áp lực lặp nhiệm vụ. Đo hành vi và mô phỏng economy trước/sau tuning; không thêm daily/ranking chỉ để đủ checklist, không đổi art direction khi thêm nội dung. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

**Sprint đề xuất:** S01 ledger/escrow design + một flow hoàn chỉnh; S02 mail/trade; S03 auction; guild/ranking/daily tách track, không gom vào một sprint “social”.

**Exit gate:** Race/retry/crash tests cho mỗi loại chuyển quyền; conservation accounting; admin truy vết được mọi transfer. Chỉ bật các nhánh đạt gate. P08 có thể bỏ qua ở lần phát hành đầu.

### P17 — Một cốt truyện chính gắn với bản đồ

**Outcome:** Sau khi các hệ thống trong phạm vi phát hành ổn định, có một hành trình chính liền mạch với mở đầu, mục tiêu, cao trào và kết thúc.

- **P17-R01:** Viết premise, nhân vật/NPC chủ chốt và chương truyện theo world graph P12; mỗi map có lý do xuất hiện và vai trò trong hành trình, không chỉ tăng level quái.
- **P17-R02:** Gắn mốc truyện với khám phá, bắt/nuôi pet, dung hợp/trứng, skill, arena/boss và mở vùng đã kiểm chứng; không thêm mechanic lớn chỉ để cứu một đoạn truyện.
- **P17-R03:** Tích hợp quest/dialogue/objective/reward với P04; nhịp truyện tôn trọng thời gian training P15, có recap/tiếp tục khi quay lại, không soft-lock vì đã tiêu pet/vật phẩm trước khi nhận quest.
- **P17-R04:** Review tuyến chính từ đầu tới kết thúc ở account mới và save cũ. Để hook cho truyện phụ nhưng chưa viết hàng loạt nhánh, daily hoặc lore ngoài tuyến chính.

**Exit gate:** Một campaign chính chơi trọn vẹn qua các map trong scope, pacing/reward phù hợp và save/reconnect đúng; có story/gameplay review. Sau đó P09 kiểm định release trên chính build có campaign này.

### P09 — Release hardening và vận hành

**Outcome:** Build có thể triển khai, giám sát, phục hồi và nâng cấp mà không dựa vào thao tác thủ công của tác giả.

- **P09-R01:** Môi trường dev/staging/prod, config/secrets riêng; TLS xác minh chứng chỉ khi triển khai ngoài dev; không đưa opt-in insecure của workspace vào production mặc định.
- **P09-R02:** Release/version compatibility giữa client/protocol/catalog/schema; backup/restore diễn tập, migration forward/rollback hoặc restore strategy được thử trên bản sao.
- **P09-R03:** Logs/metrics/traces không chứa token/password; giám sát battle errors, mutation latency, checkpoint lag, socket count, save failures, memory và content mismatch.
- **P09-R04:** Load/soak/disconnect/restart/failure injection theo concurrency và cấu hình công bố. Kiểm tra nhiều server replica chỉ sau khi thiết kế ownership/cache invalidation tương ứng, không nhân bản process một cách mù quáng.
- **P09-R05:** Quy trình phát hành/rollback, operator tooling quyền tối thiểu, hỗ trợ người chơi, moderation nếu có social, lịch live content và chống abuse có bằng chứng.

- **P09-R06:** **Task review gameplay & game design bắt buộc:** Review gameplay/game design tổng thể trên release candidate: account mới và save cũ, cốt truyện chính P17, solo cùng online scope đã chọn, độ mượt, progression và recovery. Review hình ảnh ở chuẩn player-facing cuối cùng; xử lý visual debt chặn release, xác nhận nhân vật/quái vật giữ thiết kế gốc hiện tại và có kết luận go/no-go về trải nghiệm, không chỉ vận hành. Thực hiện đủ review đầu/trong/cuối phase và lưu report theo mục 2.

- **P09-R07:** Kiểm định lại HD-2D/HUD/settings và budget web mục 7 trên thiết bị/trình duyệt công bố, gồm phiên dài, portal/preset, phục hồi và Low không mất thông tin gameplay. Chạy lại toàn bộ gate 50 CCU trên release candidate và cấu hình gần production, bao gồm MySQL/TLS/network thực tế; chứng minh soak, headroom, reconnect và frame pacing client. So sánh với P06, sửa regression rồi đo lại trước go/no-go; ghi rõ cấu hình hỗ trợ 50 CCU và giới hạn đã đo.

**Sprint đề xuất:** S01 packaging/environment/restore; S02 load + observability + failure recovery; S03 release rehearsal và go/no-go.

**Exit gate M4:** Chốt nền tảng, cấu hình triển khai, DB latency và error budget của release; đạt tối thiểu 50 CCU theo bộ kiểm thử và budgets đã khóa; restore/migrate/reconnect thử thành công; không còn blocker mất/nhân dữ liệu. Chất lượng hình ảnh/âm thanh và gameplay phải đạt checklist player-facing đã chốt từ review P05/P09, không còn hạng mục POC chặn release; các sai khác còn chấp nhận phải được ghi rõ. P06 và gate 50 CCU là bắt buộc cho release online; P07 party/PvP cơ bản đã được chọn và phải đạt gate, P08 chỉ bắt buộc cho nhánh meta được công bố. Solo alpha là bản thử trung gian, không được thay thế release multiplayer.

### P18 — Truyện phụ và mở rộng nội dung sau tuyến chính

**Outcome:** Thế giới có chiều sâu và lý do quay lại vùng cũ sau khi tuyến chính đã hoàn chỉnh.

- **P18-R01:** Chọn từng cụm truyện phụ theo NPC/map/pet, dùng nền quest hiện có, có phần thưởng và điều kiện rõ; không tự mở thêm sao hoặc reset progression.
- **P18-R02:** Phân biệt truyện phụ kể chuyện với repeatable/daily ở P08; không bắt làm mọi nhánh mới hoàn thành được tuyến chính.
- **P18-R03:** Review tác động tới lore, economy, thứ tự quest/save cũ và nhịp khám phá; phát hành từng gói qua kiểm định hồi quy P09.

**Exit gate:** Mỗi gói có tuyến phụ hoàn chỉnh, không mâu thuẫn tuyến chính hoặc phá progression; chỉ lên lịch sau P17 và baseline P09. Không chặn bản phát hành đầu.

## 7. Quality gates chung

Các budget baseline 2026-09-23 bên dưới là mục tiêu đề xuất, không phải thông số game gốc hoặc thành tích đã đạt. **Bổ sung HD-2D/web 2026-10-09 do P01 chốt bằng chứng ban đầu, P05/P06/P07/P09 kiểm định theo scope; không sửa lịch sử hoặc coi P00 đã chứng nhận mobile web.**

| Mặt đo | Gate đề xuất | Cách lấy evidence |
|---|---|---|
| Frame pacing | Giữ target 60Hz baseline: p95 ≤16.7ms, p99 ≤33.3ms sau warmup; profile 30 FPS có budget riêng chốt tại P01, không lấy pass 30 thay chứng nhận 60. Tách preset và FPS cap | Route world/menu/battle trên từng thiết bị/browser/preset/resolution; cold-load spike và phiên chơi dài để phát hiện nhiệt/tụt FPS |
| Memory / tải web | Budget theo thiết bị chốt ở P01; cache hữu hạn, peak đổi map/preset nằm trong budget, không tăng không giới hạn qua lặp; chưa có ngưỡng RAM chung được chứng nhận | Ghi tải xuống, CPU/Wasm, texture/GPU ước tính và giới hạn đo; lặp portal/preset, mở roster/menu, phiên dài; không OOM/tab reload trong acceptance run |
| HUD / cấu hình | Menu → Cài đặt → Đồ hoạ; Low/Medium/High + FPS cap, lưu/fallback, không mất thông tin hay khác luật chơi | P01 foundation/menu trước settings; P05 touch/resize/keyboard/reload và full loop trên Safari iOS/Chrome Android/desktop |
| Phục hồi web | Quay lại từ background, mất kết nối/context hoặc reload có đường phục hồi state server; không double-spend/replay reward | P01 kiểm chứng đầu, P05 full loop, P09 release; ghi rõ cần reload khi không phục hồi context trực tiếp |
| Input | Preview nhìn thấy ở frame kế tiếp khi không bị khóa; focus loss/keyup dừng đúng | Capture input và vị trí, không chỉ đo request latency |
| Network | Không mất intent, replay chi phí hoặc stuck khi RTT 50/150/300ms, jitter và reconnect | Fault scenarios có request/revision/event trace; không hứa mượt tuyệt đối mọi mạng |
| Online capacity | Tối thiểu 50 active CCU; soak 2 giờ, hot map và battle/mutation profiles theo mục 2 | Report server/DB/network + client thật dưới tải; reconnect/stress riêng; P06 và P09 bắt buộc |
| Persistence | Durable rewards/costs exactly-once theo request ID; movement rollback window được đo và công bố | Duplicate, timeout-after-commit, restart/checkpoint failure, restore |
| Visual | Mỗi major screen có reference/implementation pair; POC không là chuẩn release; giữ art direction nhân vật/quái vật | Kiểm tra idle, pressed, selected, disabled, loading/error và bộ ảnh chuẩn actor; phân loại visual debt alpha/release |
| Gameplay | Hoàn thành milestone từ account sạch không debug/DB edits; có review gameplay/game design đầu/trong/cuối mỗi phase | Playthrough UI thật + save/relogin, số đo pacing/friction, quyết định tuning và report review; không thay bằng mock-rich account |

Một sprint xong phải có: task review gameplay/game design thuộc scope đã thực hiện, kiểm tra giữ thiết kế nhân vật/quái vật và cập nhật report phase, scope acceptance đạt, test liên quan qua, manual scenario tương ứng, bằng chứng lỗi trước/sau nếu là bug, không regress flow đã có, docs/decision/evidence cập nhật và rollback/build xác định được.

**P12:D19/D22–D24 — benchmark targets:** Low mobile khoảng 30 FPS, mid mobile khoảng 30–60, high mobile khoảng 60 và desktop khoảng 60 là mục tiêu, không phải kết quả đo. Low/Medium/High tách FPS cap; occlusion/day-night và gameplay information giữ trên mọi tier, Auto chưa chốt. Compatibility/function/FPS/loading là hard gates trước balanced score: visual 30%, mobile performance 30%, input 15%, reuse 15%, maintainability 10%. Chốt device/browser/resolution/scene/network/cache/warmup, memory/loading/frame budgets trước benchmark. Không score bù failed gate; pass 30 FPS không chứng nhận 60Hz. Preload portal neighbors theo budget, cache hữu hạn, không tải mặc định mọi map/atlas.

**P12:D28/D52 — evidence & authority:** giữ nhãn nguồn gốc `observed/confirmed/likely/inferred/reconstructed/unknown` trong raw record; không ánh xạ tự động observed/confirmed/likely thành verified. Verification per-record cần source locator/version, evidence resolution và review/checks được ghi; reconstructed chỉ usable ở gate cần approval rõ. Decision record tách `approval_status`, `evidence_status`, `spec_promotion_status`, `implementation_status`. Namespace `P12:D01`–`P12:D60` giữ ID questionnaire nguyên vẹn, không nhầm Master §8-Dxx hoặc P10-Dxx. Document approval không là source verification/runtime certification.

**P12 supplemental evidence contract:** verified per-record/source-version cần locator, kiểm tra cách đọc và semantic proof, xử lý known conflicts; không yêu cầu cứng hai nguồn. Review theo gói tuyến/function với exact record list, before/after graph và annotated positions khi có source data; partial approval không bao gồm record phát sinh. Thiếu source thể hiện missing, không invent coords/edges. Local-first; critical gap còn lại phải trình targeted next investigation cho owner chọn.

## 8. Rủi ro và quyết định cần chốt ở phase sở hữu

| ID | Quyết định / rủi ro | Mặc định để planning | Gate cần chốt |
|---|---|---|---|
| D01 | Target release gốc có nhiều phiên bản | Blue/gold footage là presentation baseline; yêu cầu sản phẩm mới ưu tiên khi khác reconstruction cũ | P00 provenance; P10/P16 thiết kế; P04 tích hợp ruleset |
| D02 | Video chỉ 4:33, nhiều screen không có | Không bịa fidelity; APK/additional research tạo evidence riêng | Trước acceptance của screen thiếu nguồn |
| D03 | Nền tảng — **chốt 2026-10-09** | Desktop/mobile browser là định hướng; Godot Web và Three.js cần benchmark P12:D21 trước chốt production renderer. Native/Mac là môi trường phát triển, không thay chứng nhận browser; budget/device/engine migration cần duyệt riêng | P01 baseline web/ma trận thiết bị; P05 alpha; P09 release |
| D04 | Private/shared spawn, respawn | Private contact cho solo; coordinate dựng lại phải được gắn nhãn | P01 lifecycle; P06 ownership |
| D05 | Combat/roster — **đã chốt** | Mang 3 pet; PvE pet đầu vs 3 quái auto; PvP 3 pet/người; party tối đa 3 user mỗi user 1 pet. Swap/lượt/PvP formation và enemy count party chốt tại phase | P02, P03, P07 |
| D06 | Equipment/capacity/storage | Trang bị pet bắt buộc theo yêu cầu mới; slot, capacity và compatibility chưa chốt | P14 equipment; P03 inventory; P16 farm/trứng |
| D07 | Cấu hình server/DB, latency và cost vận hành | Mục tiêu đã chốt: tối thiểu 50 active CCU; cấu hình và budgets khóa ở P00, không suy capacity từ local smoke | P00 budget/harness, P06 load gate, P09 release rerun |
| D08 | Rights/provenance khi phân phối asset | Lưu nguồn/hash/phạm vi sử dụng và asset cần thay | P05 build share, P09 release |
| D09 | Save đang tồn tại và test accounts | Giữ nguyên người dùng hiện có; test tách biệt; migration có recovery | Mọi sprint đổi schema/catalog semantics |
| D10 | Điều kiện success của progression | First synthesis là milestone chính; thời gian mục tiêu chọn sau khi đo | P04 tuning review |
| D11 | Race/Element — **cập nhật 2026-09-28** | 8 Race từ roster 152 loài; Race và Element độc lập, không Family trùng Race. Tương tác skill.element vs target.element, không STAB; một Status Resistance chung, không kháng nguyên tố riêng. Đây là thiết kế mới được chọn | P10 baseline; P11 stats/MP; P13 eligibility/chart |
| D12 | Ngưỡng dung hợp — **đã chốt** | Lv20 đủ; level cao hơn làm chỉ số bố mẹ tăng và cho trứng tốt hơn khi các yếu tố khác tương đương; không bắt buộc max cấp | P11 kế thừa; P15 pacing; P16 eligibility |
| D13 | Nhánh nâng sao — **đã chốt hướng** | Hai pet cùng sao → bậc sao kế tiếp nếu có ảnh pet đích; ít nhất một bố mẹ cùng hệ tộc đích. Chưa chốt loài/recipe và cách chọn đích; không mở 6★ | P10/P16; asset coverage P05 |
| D14 | Tiêu nguyên liệu — **đã chốt**; recipe/giới tính còn mở | Cả hai nhánh tiêu cả hai pet để tạo một trứng; bố mẹ chỉ còn trong phả hệ, không dùng lại. Loài đầu ra/recipe, giới tính và slot chính/phụ chưa chốt toàn bộ | P16; đánh giá save và planner |
| D15 | Trang trại riêng và ấp trứng | Private theo account; kho pet gốc30 và hatch cần slot active trống đã chốt ở P10. Quyền khách, thời gian ấp và mở rộng kho thuộc phase sở hữu | P12 phân loại; P16 lifecycle |
| D16 | Tương tác hệ theo chế độ | P02 single/group target PvE 1v3; P07 synergy party và PvP 3v3. Học/kế thừa khác hệ brainstorm sâu tại P13, chưa tự chốt mọi skill đều truyền | P13/P16 |
| D17 | Thứ tự cốt truyện | P17 sau hệ thống release đã chọn, trước P09; P18 sau tuyến chính | P17 campaign; P09 release |
| D18 | Level cap và độ cộng — **đã chốt luật nền** | Cap gốc 1★…5★ = 60/70/80/90/100; +00…+99 chỉ tăng cap, không trực tiếp tăng stat. +99 vẫn cường hoá, đầu ra tối đa +99; không bắt buộc +99 mới được nâng sao. **Sửa 2026-12-23:** nâng sao không reset; công thức tăng + đã chốt ở [P16-design](phases/P16-breeding/P16-design.md) §2 | P10/P11/P15/P16 |
| D19 | Eligibility bổ trợ — **đã chốt** | Pet phụ bắt buộc cùng sao; kết quả giữ loài/hệ/sao pet chính, về trứng lv0 và tăng chỉ số/độ cộng. Pet phụ có thể khác Race/Element theo D27; Special eligibility vẫn chờ xác minh | P16 trước spec |
| D20 | Tốc độ tăng sức mạnh qua nhiều lần cường hoá | +99 không khóa cường hoá. Chốt B: lợi ích kế thừa giảm dần, không trần cứng. Kiểm chứng donor, reset + và làm tròn; chưa chốt công thức/hệ số, không cam kết tổng sức mạnh có giới hạn hữu hạn | P11/P16; mô phỏng P15 |
| D21 | Vòng đời trứng và asset đầu ra | Cả hai nhánh ra trứng lv0, nở pet lv1 — đã chốt. Điều kiện ấp, ảnh/sprite cần cho nâng sao, trường hợp thiếu asset chưa chốt | P16/P05 |
| D22 | Items/EXP share — **đã chốt hướng; chi tiết chốt 2026-11-17 ở D33** | Item chia EXP giữa tối đa 3 pet mang theo; thiếu item phải tự farm; tỷ lệ/cách kích hoạt/thời hạn/tiêu item/giới hạn chưa chốt | P19/P15 |
| D23 | Bản vẽ và công thức — **đã chốt** | Dùng bản vẽ 1 lần để học, công thức dùng lâu dài cho dung hợp/cường hoá; 1★–4★ rơi từ quái, 5★ chỉ event/admin, không rơi từ quái | P20/P19/P16 Sửa 2026-11-17 (D30): 5★ nhận từ event, admin **hoặc shop Tinh Thạch**; vẫn không rơi từ quái kể cả boss. Sửa 2026-12-23 (P20-D10): bỏ shop Tinh Thạch, bản vẽ 5★/thần thú **chỉ event/admin** |
| D24 | Chi tiết quyền công thức | Sao nhãn gắn với pet đích là convention đề xuất; chốt owner account hay character, một công thức áp một hay hai nhánh, học trùng/binding/trade. Không tự biến đề xuất thành luật | P20 |
| D25 | Art direction — **chốt 2026-10-09** | HD-2D: cảnh 3D thật, sprite giữ nhận diện, chiều sâu/blur chọn lọc; X/Y phẳng và portal, gameplay gốc theo luật đã duyệt. Không redraw roster mặc định | P12 cảnh; P01 render/web; P02 combat; P05 polish |
| D26 | HUD/menu/cấu hình — **chốt 2026-10-09** | HUD/nút/log luôn hiện khi chơi; khung menu trước settings. Low/Medium/High và 30/60 FPS riêng, lưu lựa chọn, giảm tài nguyên thực; Auto là tùy chọn chưa chốt | P01-R09 trước P01-R10; P05-R07/R08 nghiệm thu |
| D27 | Khả năng mobile web HD-2D — **chưa chứng nhận** | Không cam kết RAM/FPS mọi máy; DOF web cần kiểm chứng riêng, asset loading có budget; Taipei Rush chỉ là tham chiếu khả thi | P01 trước art diện rộng; P06/P07 cảnh đông; P09 gate release |
| D28 | P01 đóng có nợ — **owner chốt 2026-11-13** | Phần đo hiệu năng và kiểm thử thiết bị thật của P01 (R10 chứng minh Low nhẹ hơn, R08 benchmark và budget, iPhone/Safari thật, QA thủ công, e2e WebKit/reconnect, tải 10 CCU) chuyển thành nợ N07–N13 trong [P01-scope §6](phases/P01-world/P01-scope.md), không chặn đóng P01. D27 vẫn **chưa chứng nhận**: không cam kết RAM/FPS mọi máy | P05-R07/R08 nghiệm thu; P06 trước cảnh đông; P09 gate release |
| D29 | Tiền Tinh Thạch — **owner chốt 2026-11-17** | Dùng lại trường `crystals`; tiền hiếm kiếm trong game, **không nạp tiền thật**; theo nhân vật; nguồn chỉ event, admin, nhiệm vụ mốc một lần; không rơi từ quái/boss, không đổi từ vàng, không giao dịch. Thay câu cấm thêm tiền ở P19-R01; nguyên tắc 8 giữ nguyên | P19 sổ/nguồn/shop; P04/P15 danh sách mốc và lượng |
| D30 | Shop Tinh Thạch — **owner chốt 2026-11-17** | Bán chia/nhân EXP, mở rộng túi/kho, reroll và vật liệu thần thú, tiện ích, bản vẽ 5★ và thần thú 4★/5★ kèm vật phẩm kết hợp/cường hoá, cường hoá trang bị 4★/5★. Item mua bằng Tinh Thạch khóa, không bán lấy vàng. Sửa 2026-12-23 (P20-D10): **không bán bản vẽ 5★/thần thú** | P19; nội dung P14/P16/P20 |
| D31 | Nguồn rơi từ quái — **owner chốt 2026-11-17** | EXP + vàng + bản vẽ pet 1★–4★ thường + hạt giống/sâu vườn (P16) + đồ cường hoá trang bị 4★/5★ ở phòng bí mật (P14, đồng thời có ở shop Tinh Thạch). Thuốc, seal, nguyên liệu dung hợp chỉ mua. Validator chặn 5★/thần thú/Tinh Thạch trong mọi bảng rơi | P19 engine; tỉ lệ P20/P16/P14/P15 |
| D32 | Túi, binding, thư, chủ sở hữu — **owner chốt 2026-11-17** | Túi theo ô, mỗi ô một chồng (số ô/chồng là đề xuất P15 chỉnh); binding gắn theo id/loại, thận trọng; thư hệ thống không hết hạn, trần mềm (thư trả pet/đồ/quà luôn nhận); hòm thư, Tinh Thạch và trang trại **theo nhân vật** (sửa P16-R01 "theo account") | P19; P16 xác nhận farm |
| D33 | EXP share và nhân EXP — **owner chốt 2026-11-17** | Tiêu hao theo **thời gian online** (đồng hồ dừng khi không có phiên). Khi bật, cả 3 pet trong đội nhận 100% EXP trận; không giới hạn chênh cấp ngoài cap sao + độ cộng. Nhân 2/3 EXP cùng kiểu đồng hồ, không cộng dồn, nhân cho mọi pet nhận EXP, vàng không nhân. Rủi ro nhảy cấp nhanh giao P15 chỉnh đường cong | P19 contract; P02/P15/P07 |
| D34 | Admin grant — **owner chốt 2026-11-17** | CLI tối thiểu trên server (chạy thử mặc định, khóa chống gửi trùng, ledger, trần mỗi lệnh); back office sau dùng cùng hàm | P19; back office sau |
| D35 | Shop vàng và học công thức — **owner chốt 2026-11-17** | Mỗi NPC shop một quầy riêng; healer miễn phí; kỹ năng pet học ở NPC bằng vàng, không bản vẽ; học công thức dung hợp bằng 30 vàng giữ tạm tới P20 rồi tắt, công thức đã học giữ nguyên | P19; P20 tắt học bằng vàng |

Ghi chú lịch sử: không cần chốt mọi quyết định để bắt đầu P00; P00 đã đóng theo hồ sơ phase. Quyết định mới 2026-10-09 thuộc các phase nêu trên, không mở lại P00. Phase không được tự ý lấp một quyết định chưa chốt bằng UI thành công giả hoặc cơ chế phá save.


### Các câu hỏi thiết kế tiếp theo sau khi chốt hai nhánh dung hợp

Các mục dưới là backlog interview của phase sở hữu, không mở rộng scope implementation hiện tại:

1. **P16 — Danh tính/phả hệ:** hai nhánh tiêu bố mẹ nhưng có snapshot tách khôi phục theo P10. Cần chọn ID/version cho con và Pet↔Egg, giữ ancestry/restoration links; không dùng bố mẹ khi còn consumed, chỉ kích hoạt lại qua tách hợp lệ.
2. **P10/P16 — Độ cộng:** **Độ cộng đã chốt 2026-12-23** ([P16-design](phases/P16-breeding/P16-design.md) §2). Pet chính +99 vẫn được cường hoá, đầu ra giữ +99; không có thao tác đổi build riêng. Kế thừa giảm dần không trần cứng theo P11 F02/F03.
3. **P11/P16 — Kế thừa:** đầu vào tổng vĩnh viễn đã chốt; lợi ích giảm dần không trần cứng và sàn từng bonus theo pet chính áp cho cường hoá. Cần chốt hệ số/precision/làm tròn và chuyển khi nâng sao; đối chiếu trứng cùng level, điều kiện tương đương để đo lợi ích luyện bố mẹ.
4. **P10/P16 — Loài/hệ đầu ra:** đã chốt chọn target từ formula đã học; nâng sao thường cần ít nhất một bố mẹ cùng Race đích, hai bố mẹ cùng sao N và đích N+1. Bổ trợ cho donor khác Race/Element. Special dùng cặp chính/phụ chính xác, luật server còn chờ P10-O01/O02.
5. **P13/P16 — Skill:** đã chốt gộp/deduplicate current skills bố mẹ rồi lọc eligibility từng skill, không RNG chọn skill, không tự loại vì khác Element. Newborn fusion có0 current skills; re-hatch sau hoàn nguyên giữ skills. Tối đa6 current skills, native pool theo loài; còn cần nội dung và cân bằng P13.
6. **P16 — Trứng:** đã chốt trứng lv0 và nở lv1; còn ấp theo thời gian, hoạt động hoặc vật liệu; cơ chế kết quả/chi phí được giải thích thế nào (không mở scope preview nâng cao); dung hợp có thất bại không và chi phí nào mất?
7. **P15 — Pacing:** mất bao lâu để tới lv20, first 2★/5★ và +99; XP curve ở level cao; pet 1★ +99 cap159 so với pet 5★ +00 cap100 phải có trade-off rõ, không dùng sao như thứ hạng sức mạnh tuyệt đối.
8. **P12/P15 — Thế giới:** mở map theo trainer, pet, arena hay quest; map thấp phải quay lại được để luyện pet mới nở; phân bố quái và drop công thức 1★–4★; nguồn pet cùng sao đủ cho vòng bổ trợ.
9. **P14/P16 — Trang bị và kho:** đồ bố mẹ trả về đâu, kho đầy thì chặn trước hay xử lý thế nào; trứng có chiếm slot pet không; không được mất đồ vì tiêu pet.

**Đã chốt:** độ cộng chỉ mở cap; nâng sao cộng độ cộng theo P16-D01 (2026-12-23); trứng lv0 nở lv1. **Đề xuất để thử nghiệm, chưa chốt công thức:** giới hạn phần chỉ số kế thừa theo sao; không để buff/trang bị ảnh hưởng trứng; so sánh mô phỏng lặp lv20 với luyện gần max và các cặp chênh độ cộng. Không cần dùng cùng một công thức cho cả tốc độ tăng + và chất lượng di truyền.

### Nghiên cứu giới hạn sức mạnh — cập nhật cùng lượt chốt cap/reset

**Nguồn đối chiếu:** [trang chính thức Pokémon Sword/Shield về nuôi Pokémon](https://swordshield.pokemon.com/en-gb/gameplay/features-raise-pokemon/) phân biệt thay đổi hướng tăng trưởng, base points có thể đạt mức tối đa, XP/level và Egg Moves. Tham khảo nguyên tắc tách các nguồn sức mạnh và đặt giới hạn; không lấy công thức Pokémon làm công thức Phimond, không dùng nguồn này để tuyên bố level bố mẹ truyền sang con trong Pokémon. Các phương án dưới là phân tích thiết kế riêng, chưa phải kết quả mô phỏng hoặc luật game gốc.

| Phương án | Tác dụng | Giới hạn / quyết định |
|---|---|---|
| Chỉ giới hạn độ cộng +99 | Giới hạn level cap; vẫn cho cường hoá | Không giới hạn được stat kế thừa qua nhiều lần cường hoá; cần kiểm chứng cả lặp tại +99, đổi donor và nâng sao reset + |
| Giảm dần phần stat thêm qua các lần cường hoá | Giảm tốc độ tăng và khuyến khích bố mẹ tốt | **Chọn B, 2026-09-28:** không trần cứng kế thừa; công thức/làm tròn cần mô phỏng. Tổng các lần tăng nhỏ vẫn có thể không bị chặn |
| Trần cứng kế thừa theo sao | Chặn tổng bonus theo ngân sách | **Không chọn:** thay bằng lợi ích giảm dần; không áp lại trần cứng khi viết công thức |

**Ràng buộc đề xuất cho phase thiết kế, chưa khóa công thức:**

- Tách stat nền theo loài/sao, stat thực sự tăng do luyện level, phần di truyền có sẵn và hiệu ứng tạm/trang bị. Không cộng nguyên tổng stat chiến đấu của cả hai bố mẹ rồi lại cộng tiếp toàn bộ di truyền cũ vào trứng.
- Tính chất lượng kế thừa từ đóng góp của cả hai bố mẹ theo công thức lợi ích giảm dần. Khi các yếu tố khác tương đương và chưa bão hoà, luyện lv60+ phải cho chất lượng trứng tốt hơn lv20. Nếu có RNG, lợi ích phải được kiểm chứng qua phân bố và giải thích trong luật dung hợp; không hứa mọi lần roll đều tốt hơn.
- Kế thừa dùng lợi ích giảm dần không trần cứng; hệ số theo sao/loài/vai trò nếu cần thuộc P11/P16. Kiểm chứng cả cường hoá và nâng sao, không dùng trần +xx để suy ra giới hạn stat. Không tự thêm mức tăng tối thiểu +1 hoặc làm tròn gây mất toàn bộ tiến bộ nhỏ; thiết kế precision/làm tròn phải được mô phỏng.
- Khi nâng sao: level về trứng lv0→nở lv1, độ cộng theo P16-D01 (2026-12-23, thay luật reset +00); phần kế thừa được chuyển vào ngân sách bậc mới theo luật cần chốt, không mặc nhiên xóa công luyện bố mẹ hoặc mang nguyên stat lv159 sang pet lv1.
- Độ cộng đầu ra cường hoá giới hạn +99; pet chính +99 vẫn được thực hiện và đầu ra giữ +99. Không từ chối chỉ vì độ cộng không tăng ở trần. Công thức Plus dưới trần và kế thừa giảm dần không trần cứng thuộc P11/P16, chưa được suy ra từ ví dụ +03/+07.
- Ở 1★–4★ +99, người chơi có thể tiếp tục cường hoá ở +99 hoặc nâng sao nếu đủ điều kiện. Nâng sao giữ độ cộng theo P16-D01, không yêu cầu phải đạt +99 trước; đầu ra phải hợp lệ có ảnh. Không cho cường hoá vượt trần độ cộng.
- 5★ +99 không lên 6★; level cap vẫn lv199. Được tiếp tục cường hoá theo luồng chung: tiêu hai pet/chi phí, ra trứng lv0, nở lv1 và giữ +99. Không có thao tác đổi build riêng; vẫn học/thay skill hoặc hoàn nguyên/reroll theo luật chung. Reroll có thể thay đổi stat sau luyện lại; trần độ cộng không phải trần stat kế thừa.

**Bằng chứng cần có khi vào P11/P15/P16:** so sánh cùng level khác sao; 1★ lv159 với 5★ lv1 theo sức mạnh chỉ số; bố mẹ lv20 với lv60+; lặp nhiều đời; cặp chênh + và đảo slot chính/phụ; donor +99; nâng sao reset +00; trần 5★ +99; không nhận lợi ích di truyền từ đồ/buff. Đo cả chất lượng trứng và chi phí/thời gian, không chỉ kiểm tra số stat hữu hạn. Chưa chạy mô phỏng balance vì công thức chưa được chọn.

**Quyết định bổ sung đã xác nhận (cập nhật 2026-09-28):** cả hai nhánh dung hợp tiêu hai pet, lưu ancestry. Bỏ thao tác đổi build riêng; pet +99 vẫn được cường hoá với đầu ra giữ +99, không khóa người chơi tại trần. P11/P16 chốt công thức kế thừa giảm dần không trần cứng, P15 mô phỏng vòng lặp và tốc độ tăng dài hạn; không tự áp luật giữ nguyên stat, trần cứng hoặc đảm bảo mọi lần đều tăng mọi stat.

## 9. Sprint đầu tiên nên chọn

**P00-S01 — Baseline active client, canonical checks và reference ledger.** Thứ tự thống nhất với mục 6; xem [Implementation plan chi tiết P00](phases/P00-baseline/P00-implementation-plan.md).

- S01 bao phủ P00-R01/R03/R05 và review đầu phase P00-R06: restore point, active commands, baseline gameplay, ledger và bộ ảnh chuẩn actor.
- S02 xử lý P00-R02/F01/F02: live event bridge, terminal presentation, reconnect; giữ privacy và server rules. Có review gameplay sau thay đổi.
- S03 xử lý P00-R04 và review cuối phase: metrics/harness cho 50 CCU, fault baseline, evidence và quyết định exit gate.
- Không gộp particle/skill mới, rework map, party, balance hoặc rewrite architecture vào P00.
- Chỉ đánh dấu P00 hoàn thành khi cả ba sprint và exit gate có bằng chứng; plan đã viết không có nghĩa code đã triển khai.

## 10. Nguồn nội bộ và cách cập nhật

**Tham chiếu kỹ thuật cho quyết định 2026-10-09 (không phải evidence nghiệm thu):** [Godot Web export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html), [giới hạn DOF camera](https://docs.godotengine.org/en/stable/classes/class_cameraattributespractical.html), [WebGL memory/render budgets](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), [Taipei Rush](https://www.taipei-rush.app/). Kiểm tra lại hỗ trợ renderer ở phiên bản engine triển khai; không suy hiệu năng Phimond từ game khác.

- [Video audit toàn timeline](../../docs/research/VIDEO_UI_AUDIT_2026-09-23.md)
- [Gallery đối chiếu](../../docs/research/ui-comparison-2026-09-23/index.html)
- [UI verification và giới hạn](../../docs/research/UI_RECONSTRUCTION_VERIFICATION_2026-09-23.md)
- [Contact playtest](../../docs/research/CONTACT_PLAYTEST_2026-09-23.md)
- [Historical fidelity ledger — có đoạn cũ cần đọc theo ngày](../../docs/research/fidelity.md)
- [Protocol hiện tại](../../packages/protocol/README.md)
- [Client entry/manual checks](../../apps/game-client/README.md)

Khi hoàn thành sprint: cập nhật requirement ID, link sprint spec/implementation plan/evidence, trạng thái `planned → in progress → verified`, và phần baseline bị thay thế. Giữ lịch sử quyết định; không ghi đè một phỏng đoán thành “confirmed” chỉ vì đã implement.
