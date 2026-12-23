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

## Thử thách ba mạng (`endless` trong `GAMES`)

Chơi đến khi hết mạng, cần ít nhất 8 từ. Đúng liền 10 từ được thêm một mạng, tối đa 3 (`hit` trong `survival.ts`). Kỷ lục là số từ vượt qua. Không ghi vào lịch ôn. "Luyện lại từ sai" chuyển sang Ghép cặp.

- **Sinh tồn** (`survival.ts`): chọn một trong bốn nghĩa. Câu đầu 8 giây, mỗi câu bớt 3%, không dưới 2,5 giây. Phím 1-4 hoặc A-D.
- **Chữ rơi** (`falling.ts`): tối đa 4 từ cùng rơi, cứ 5 từ thì rơi nhanh hơn. Gõ sai thì từ tụt xuống 8%, để không thử bừa từng chữ. Đang gõ dở mà lệch thì tự chuyển sang từ khác có cùng phần đầu nếu có. Máy cảm ứng hiện chữ rời để bấm, bật tắt được. Khi giảm chuyển động, từ nhảy từng nấc.

## Ghép cặp (`match.ts`)

12 từ, hai bảng 6 cặp. Từ đồng nghĩa hoặc trùng nghĩa không nằm cùng bảng (`conflicts`). Ghép sai tính lỗi cho từ tiếng Anh. Phím 1-6 và A-F. Bản nghe dùng giọng của máy, máy không có giọng tiếng Anh thì ẩn.

## Xếp chữ (`spell.ts`)

8 từ đơn dài 4-10 chữ cái. Đầy ô thì tự chấm; được sửa một lần, có hai gợi ý mỗi từ. Bấm chữ hoặc gõ bàn phím. `checkSpelling` dùng chung cho mọi bài gõ từ sau này.
