# Trò chơi từ vựng

Ván ngắn 1-3 phút ở `/tu-vung/tro-choi/`, màn chơi `/tu-vung/tro-choi/choi/?game=<mã>`. Làm mới cho d-toeic, không lấy từ phần game MonQuiz.

## Các bước

1. Khung chung, Ghép cặp (và bản nghe), Xếp chữ. ✅
2. Đấu 60 giây: Đúng hay sai và Ghép cặp, đấu với máy theo hạng hoặc đua với bóng của mình. ✅
3. Thử thách ba mạng: Sinh tồn và Chữ rơi. ✅
   Ý tưởng chưa chốt: Nghe nhanh, Trận trùm từ khó.
4. Nối cụm và Xếp câu.

## Luật chung (`src/lib/games/games.ts`)

- Chỉ dùng từ đã học (thẻ khác New). Thứ tự ưu tiên: đến hạn, từ khó, học trong hai tuần gần đây, còn lại; cùng mức thì ngẫu nhiên.
- Kỷ lục: đúng nhiều hơn thắng, bằng nhau thì nhanh hơn thắng. Chỉ ván đủ từ (`size`) mới tính; ván "Luyện lại từ sai" không tính. Lưu ở bảng `kv`, khóa `games`, có trong sao lưu.
- Đồng hồ tắt được (`settings.gameTimer`) và không chạy lúc đọc lời giải.
- Mỗi ván ghi một dòng `activity` loại `game` để giữ chuỗi ngày; không cộng vào mục tiêu số câu.

## Tính vào lịch ôn

- **Xếp chữ**: từ đã đến hạn thì ghi qua `recordVocabAnswer` với kiểu `spell` (`recordSpelling` trong `src/db/game-repo.ts`). Đúng ngay = Good, phải gợi ý hoặc sửa = Hard, sai hoặc bỏ qua = Again. Từ chưa đến hạn thì không ghi. `spell` thuộc `CardKind`, không thuộc `QUESTION_KINDS`, nên phiên học không tự bốc kiểu này.
- **Ghép cặp**: không ghi, vì đoán mò và loại trừ được.

## Đấu 60 giây (`duel.ts`, `true-false.ts`, trang `/tu-vung/tro-choi/dau/?game=`)

- Cần ít nhất 8 từ đã học. Đúng +10, từ câu đúng thứ ba liên tiếp thêm 5; sai −15, không xuống dưới 0.
- **Máy**: nhắm tới điểm trung bình năm ván gần nhất nhân `strength` của hạng, xê dịch 12%. Test mô phỏng giữ tỉ lệ thắng ở ba hạng đầu trong khoảng 55-85%; đổi `RANKS` thì chạy lại test. Diễn biến của máy dựng sẵn trước trận.
- **Hạng**: Đồng, Bạc, Vàng, Bạch kim, Kim cương; chung cho mọi game đấu. Thắng 3 trận lên hạng, thua 3 trận liền xuống hạng.
- **Bóng**: diễn biến ván nhiều điểm nhất của từng game, không tính hạng. Chưa có bóng thì chơi một mình.
- Lưu ở bảng `kv`, khóa `duel`. Thoát giữa ván thì không tính. Rời app thì đồng hồ hai bên cùng dừng.
- Không ghi vào lịch ôn: bấm vội vì đua giờ không phản ánh trí nhớ.

## Hình ảnh game (`components/games/race/`)

Plan ba bước: 1 phần dùng chung và đường đua Đúng hay sai ✅; 2 Sinh tồn (chạy trốn chó) và Chữ rơi (kho hàng) ✅; 3 Ghép cặp (đấu: kéo co qua vũng bùn; thư giãn: hành lý sân bay) và Xếp chữ (toa tàu) ✅.

Tên hiển thị (`title` trong `GAMES`, `DUEL_TITLES`) đặt theo chủ đề; tài liệu và code vẫn gọi theo luật chơi, mã game không đổi vì là khóa kỷ lục:

| Luật chơi | Mã | Tên hiển thị |
|---|---|---|
| Đúng hay sai (đấu) | `dung-sai` | Đường đua từ vựng |
| Ghép cặp (đấu) | `ghep-cap` | Kéo co hội làng |
| Sinh tồn | `sinh-ton` | Chạy trốn chó dữ |
| Chữ rơi | `chu-roi` | Kho hàng nhảy dù |
| Xếp chữ | `xep-chu` | Chuyến tàu chữ cái |
| Ghép cặp | `ghep-cap` | Vali lên máy bay |
| Nghe rồi ghép | `ghep-nghe` | Vali bí ẩn |

- Nhân vật tự vẽ kiểu hoạt hình châu Á (đầu to vừa, mắt to, viền sẫm `#33263a`, bóng một mảng, sáng từ trên bên trái). `tools/characters/rig.mjs` là khung xương và các dáng (góc từng khớp), `cast.mjs` là vóc dáng, trang phục, đạo cụ của bốn nhân vật và sáu người cổ vũ; `node tools/characters/build.mjs` dựng ra `public/game/*.webp` và in vị trí tay, hông. Đổi chiều cao thì sửa `HIP` trong `racer-art.tsx` theo số in ra. Ảnh được precache nên chơi offline được. Hiển thị bằng `<Hero id pose>` (`arcade/hero.tsx`); thứ tự ô phải khớp `FRAMES`.
- Xe (`racer-art.tsx`), chó (`dog-art.tsx`) và ba map (`map-art.tsx`) vẽ bằng SVG trong code; xe và chó cùng nét viền `OUT` với nhân vật. Dữ liệu và câu thoại ở `lib/games/racers.ts`. Mã `ti` là Mini School, `thay` là Rose Teacher (mã đã lưu trong cài đặt, không đổi). Hai nhân vật này chỉ gợi phong cách qua vóc dáng, trang phục, đạo cụ và câu thoại tự viết: không vẽ nét mặt, hình xăm, biển số, không ghi tên hay chép câu nói của người thật.
- Sinh tồn và Chữ rơi vẽ ở `components/games/arcade/`, nhân vật theo tay đua đã chọn. `fx/use-stage.tsx` giữ phần chung của mọi cảnh: chữ lớn, rung, tốc độ trôi, đếm ngược, âm thanh.
- Kéo co (`tug-scene.tsx`): dây dịch theo `tugShift` từ chênh lệch điểm. Toa tàu (`train-scene.tsx`): mỗi toa là một ô chữ bấm được. Hành lý (`airport-scene.tsx`): chỉ để trang trí nên ẩn với trình đọc màn hình. `ArcadeFinish` là cảnh cuối của mọi game một người.
- Mỗi lớp nền là ô 400×130 lặp lại; vật không được tràn mép phải. Vị trí xe do `racePositions` tính từ chênh lệch điểm, luật chơi không đổi.
- Chuyển động dùng các lớp `race-*` trong `globals.css`, tự tắt khi giảm chuyển động; hiệu ứng bằng JS phải hỏi `calmMotion()`.
- Hạt hiệu ứng (tia lửa, khói, pháo hoa, giấy màu) tính ở `lib/games/particles.ts`, vẽ bằng `fx/fx-canvas.tsx`: một canvas, tối đa 260 hạt, chỉ chạy khi còn hạt. Chữ lớn, điểm bay, viền đỏ dùng lớp `fx-*`. Game sau dùng lại bộ này.
- Nháy đỏ và rung khi sai giữ nhẹ, rung không quá hai lần mỗi giây, để an toàn cho người nhạy với ánh sáng nháy.
- Âm thanh tạo bằng Web Audio (`lib/games/game-sound.ts`), tắt bằng cài đặt `gameSound`. Đếm ngược 3 giây chạy trước khi tính giờ, cho cả hai game đấu.

## Buff và debuff bất ngờ (`boosts.ts`)

Chỉ đổi điểm, thời gian, tốc độ trong ván, không ghi vào lịch ôn. Tên hiệu ứng theo chủ đề game; màn hình dùng `fx/surprise.tsx` bọc quanh cảnh. Có ở bốn chế độ có áp lực thời gian; ba game thư giãn (Xếp chữ, Ghép cặp, Nghe rồi ghép) không có.

- **Đấu 60 giây**: năm lần mỗi ván, bốc sẵn từ đầu (`planDuel`), cách nhau ít nhất 7 giây. Điểm nhân đôi hoặc còn một nửa trong 7 giây, khiên cho một câu sai, đối thủ mất hoặc được 15 điểm. Phần của đối thủ tính sẵn vào diễn biến của nó (`boostRival`) nên kết quả và hạng luôn khớp điểm trên màn hình.
- **Sinh tồn**: cứ 3-5 câu một lần, tác dụng trong đúng câu đó: thêm 60% giờ, bớt hai đáp án sai, giáp giữ mạng, bớt 30% giờ (không dưới 2 giây), sương mù (đáp án hiện từng câu).
- **Chữ rơi**: lần đầu sau 12 giây, rồi mỗi 11-16 giây: rơi chậm, kéo thùng lên, điền sẵn hai chữ, gió (nhanh 1,6 lần), thêm một thùng. Chỉ tung loại dùng được lúc đó.

## Thử thách ba mạng (`endless` trong `GAMES`)

Chơi đến khi hết mạng, cần ít nhất 8 từ. Đúng liền 10 từ được thêm một mạng, tối đa 3 (`hit` trong `survival.ts`). Kỷ lục là số từ vượt qua. Không ghi vào lịch ôn. "Luyện lại từ sai" chuyển sang Ghép cặp.

- **Sinh tồn** (`survival.ts`): chọn một trong bốn nghĩa. Câu đầu 8 giây, mỗi câu bớt 3%, không dưới 2,5 giây. Phím 1-4 hoặc A-D.
- **Chữ rơi** (`falling.ts`): tối đa 4 từ cùng rơi, cứ 5 từ thì rơi nhanh hơn. Gõ sai thì từ tụt xuống 8%, để không thử bừa từng chữ. Đang gõ dở mà lệch thì tự chuyển sang từ khác có cùng phần đầu nếu có. Máy cảm ứng hiện chữ rời để bấm, bật tắt được. Khi giảm chuyển động, từ nhảy từng nấc.

## Ghép cặp (`match.ts`)

12 từ, hai bảng 6 cặp. Từ đồng nghĩa hoặc trùng nghĩa không nằm cùng bảng (`conflicts`). Ghép sai tính lỗi cho từ tiếng Anh. Phím 1-6 và A-F. Bản nghe dùng giọng của máy, máy không có giọng tiếng Anh thì ẩn.

## Xếp chữ (`spell.ts`)

8 từ đơn dài 4-10 chữ cái. Đầy ô thì tự chấm; được sửa một lần, có hai gợi ý mỗi từ. Bấm chữ hoặc gõ bàn phím. `checkSpelling` dùng chung cho mọi bài gõ từ sau này.
