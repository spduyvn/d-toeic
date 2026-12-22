# Ngữ pháp và Part 5/6 (mốc 3)

## Nội dung

- `content/grammar/<mã>.json`: mỗi tệp một chủ điểm. Trường: `id` (khóa lưu tiến độ và nhãn của câu đề, **không đổi**), `order`, `stage` (1-4), `title`, `summary`, `explain` (đoạn văn, cho phép `**in đậm**`), `patterns` (dạng, dùng, ví dụ), `examples` (en, vi), `mistakes` (câu sai, câu đúng, vì sao), `tips` (mẹo nhận dạng câu Part 5/6), `exercises` (8-15 câu, mã `<chủ điểm>-NN`).
- 15 chủ điểm đầu, nội dung mới soạn: chặng 1 (từ loại, tính từ/trạng từ, động từ nguyên mẫu, ba thì đơn, hòa hợp chủ-vị, giới từ thời gian và nơi chốn), chặng 2 (bị động, hiện tại hoàn thành, V-ing/to V, so sánh, liên từ hay giới từ, lượng từ), chặng 3 (mệnh đề quan hệ, phân từ, liên từ). 153 bài tập. Brief cần khoảng 40-50 chủ điểm đến 650: phần còn lại thuộc mốc 7.
- `content/reading/part5.json` (160 câu) và `part6.json` (30 đoạn, 120 chỗ trống) chuyển từ Quizzuy, mỗi câu/chỗ trống có `topics` là nhãn chủ điểm (gắn tay). `topics` rỗng = câu chọn từ theo nghĩa (từ vựng): 19 câu Part 5 và 8 chỗ trống Part 6. Đã sửa một đáp án sai của Quizzuy (so ... that bị ghi là too).
- Trong nội dung đáp án đúng có thể luôn đứng đầu; app luôn xáo phương án khi hiển thị.

## Kiểm tra (`src/lib/content/grammar-checks.ts`)

Mỗi câu đúng một chỗ trống `_____`, viết hoa, có dấu kết câu; bốn phương án không trùng; chỗ trống đầu câu thì phương án viết hoa; lời giải không rỗng; mã bài tập có tiền tố chủ điểm; đoạn Part 6 có đủ `[1]..[n]` đúng thứ tự; nhãn trỏ tới chủ điểm có thật; **mỗi chủ điểm có ít nhất 3 câu Part 5/6 gắn nhãn** (để luyện đề theo chủ điểm và để câu sai có chỗ trỏ về). Test kiểm tra app nạp đủ mọi tệp trong `content/grammar` (danh sách nhập ở `src/lib/grammar/data.ts`).

## Liên kết hai chiều

- **Đề → bài học**: sau mỗi câu, lời giải kèm liên kết tới chủ điểm của câu ("Nên xem lại" khi sai). Cuối lượt, mục "Nên học lại" xếp chủ điểm theo số câu sai (`reviewSuggestions`). Trang bài học liệt kê câu Part 5/6 của chủ điểm mà lần gần nhất làm sai, kèm đáp án.
- **Bài học → đề**: trang bài học có nút luyện câu Part 5 và đoạn Part 6 gắn chủ điểm đó.

## Luyện tập và thống kê (`src/lib/grammar/`)

- Câu trả lời lưu vào bảng `answers` đã có (nguồn `grammar`, `part5`, `part6`, mã mục = mã bài tập, mã câu, hoặc `<mã đoạn>-<số chỗ trống>`). **Không đổi phiên bản IndexedDB**: chủ điểm được tra theo mã mục lúc tính (`topicsOfItem`), nên sửa nhãn trong nội dung áp dụng cả cho câu đã làm. Các câu này tính vào chuỗi ngày và mục tiêu câu mỗi ngày.
- Trạng thái chủ điểm theo 10 câu gần nhất: Chưa học, Cần ôn (≥3 câu và đúng <60%), Vững (≥8 câu và đúng ≥85%), còn lại Đang luyện.
- Part 5 (10 câu): ưu tiên câu sai lần gần nhất, rồi câu thuộc chủ điểm yếu, rồi câu chưa làm. Part 6: đoạn ít làm nhất. Ôn chủ điểm yếu: tối đa 3 chủ điểm, mỗi chủ điểm 2 bài tập + 3 câu Part 5.
- Bài nên học tiếp (trang Ngữ pháp và trang Hôm nay): chủ điểm yếu nhất; nếu không có, chủ điểm chưa học đầu tiên của chặng hiện tại; nếu đã học hết, chủ điểm lâu chưa luyện.

## Chưa làm ở mốc này

Đếm giờ Part 5/6 và chế độ có/không giới hạn thời gian thuộc mốc 5 (Đọc). 25-35 chủ điểm còn lại và thêm câu Part 5/6 thuộc mốc 7.
