# Dịch, nghe và tra từ

Mục tiêu: chỗ nào có tiếng Anh thì xem được bản dịch, nghe được và chạm được vào từng từ. Làm theo bước: phần Nghe ✅; câu ví dụ, cụm từ, Part 5-7 và ngữ pháp là bước sau.

## Nội dung

- `content/translations/<bộ>.json`: câu tiếng Anh → bản dịch. Khóa là chính câu tiếng Anh nên sửa câu thì phải dịch lại. Câu dùng chung nhiều bài ("Thank you.") chỉ có một bản dịch, viết trung tính, không xưng hô. Part 3/4 dịch theo từng câu đã tách bằng `splitSentences`.
- `content/dictionary.json`:
  - `entries`: từ và cụm từ ngoài kho, cộng những từ trong kho cần thêm nghĩa hay gặp (vd `minutes`: phút; biên bản họp). Mục ở đây thắng nghĩa trong kho; bỏ `ipa` thì lấy phiên âm của kho. `pos` là `x` với từ chức năng.
  - `forms`: dạng bất quy tắc → dạng gốc. Dạng có quy tắc (-s, -ed, -ing) app tự đưa về gốc.
  - `names`: tên riêng viết thường. Từ sau Mr., Ms., Dr. tự được coi là tên.
- `validate-content` chặn khi có câu chưa dịch, bản dịch thừa, hoặc từ không tra được.

## Luật (`src/lib/dictionary/`, `src/lib/translate/`)

- `lookup.ts` (hàm thuần): tách từ, đưa về dạng gốc, tìm cụm từ chứa từ đang chạm. Không nhập dữ liệu.
- `data.ts` kéo theo cả kho từ: chỉ nhập động từ bảng tra (`word-sheet.tsx`).
- Lưu từ dùng `entryToWord`, vào bảng `customWords` với câu đang đọc làm ví dụ. Từ có sẵn trong kho không lưu lại.
- `lib/playback.ts`: giọng thiết bị đọc thì trình phát bài nghe dừng, không chồng tiếng.

## Giao diện (`src/components/english/`)

- `TapText`: câu chạm được từng từ. Cả câu là một điểm dừng Tab, mũi tên đi từng từ, Enter mở bảng tra, Esc đóng.
- `EnglishLine`: một câu có nút nghe và nút dịch. `ClipLine` (phần Nghe) là bản dùng âm thanh dựng sẵn.
- `QuestionHead`, `ChoiceOption`: câu hỏi và phương án. Trước khi trả lời, chạm phương án là chọn; trả lời xong thì chạm từ để tra.
- `ChoiceView` nhận `english` để có các công cụ này; `locked` thì chỉ mở sau khi trả lời.
- Cài đặt `translation`: `tap` (bấm mới hiện, mặc định), `always`, `off`.

## Khi nào khóa bản dịch

Bản dịch bị giấu khi nó làm lộ đáp án: lời thoại Nghe và câu mô tả Part 1, lời đáp Part 2 chỉ hiện sau khi trả lời; bài xếp lớp và kiểm tra chặng mở sau từng câu; thi thử mở sau khi nộp bài.
