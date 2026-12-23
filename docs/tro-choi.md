# Trò chơi từ vựng

Ván ngắn 1-3 phút ở `/tu-vung/tro-choi/`, màn chơi `/tu-vung/tro-choi/choi/?game=<mã>`. Làm mới cho d-toeic, không lấy từ phần game MonQuiz.

## Các bước

1. Khung chung, Ghép cặp (và bản nghe), Xếp chữ. ✅
2. Nối cụm và Xếp câu.
3. Đúng hay sai 60 giây, gợi ý một ván ở trang Hôm nay khi xong việc chính.

## Luật chung (`src/lib/games/games.ts`)

- Chỉ dùng từ đã học (thẻ khác New). Thứ tự ưu tiên: đến hạn, từ khó, học trong hai tuần gần đây, còn lại; cùng mức thì ngẫu nhiên.
- Kỷ lục: đúng nhiều hơn thắng, bằng nhau thì nhanh hơn thắng. Chỉ ván đủ từ (`size`) mới tính; ván "Luyện lại từ sai" không tính. Lưu ở bảng `kv`, khóa `games`, có trong sao lưu.
- Đồng hồ tắt được (`settings.gameTimer`) và không chạy lúc đọc lời giải.
- Mỗi ván ghi một dòng `activity` loại `game` để giữ chuỗi ngày; không cộng vào mục tiêu số câu.

## Tính vào lịch ôn

- **Xếp chữ**: từ đã đến hạn thì ghi qua `recordVocabAnswer` với kiểu `spell` (`recordSpelling` trong `src/db/game-repo.ts`). Đúng ngay = Good, phải gợi ý hoặc sửa = Hard, sai hoặc bỏ qua = Again. Từ chưa đến hạn thì không ghi. `spell` thuộc `CardKind`, không thuộc `QUESTION_KINDS`, nên phiên học không tự bốc kiểu này.
- **Ghép cặp**: không ghi, vì đoán mò và loại trừ được.

## Ghép cặp (`match.ts`)

12 từ, hai bảng 6 cặp. Từ đồng nghĩa hoặc trùng nghĩa không nằm cùng bảng (`conflicts`). Ghép sai tính lỗi cho từ tiếng Anh. Phím 1-6 và A-F. Bản nghe dùng giọng của máy, máy không có giọng tiếng Anh thì ẩn.

## Xếp chữ (`spell.ts`)

8 từ đơn dài 4-10 chữ cái. Đầy ô thì tự chấm; được sửa một lần, có hai gợi ý mỗi từ. Bấm chữ hoặc gõ bàn phím. `checkSpelling` dùng chung cho mọi bài gõ từ sau này.
