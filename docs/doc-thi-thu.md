# Đọc Part 7 và Thi thử

## Nội dung Part 7

`content/reading/part7.json`, schema `Part7Schema`, kiểm tra ở `src/lib/content/reading-checks.ts` (bước "Đọc Part 7" trong `validate-content`).

| Dạng (`format`) | Số bài đọc | Số câu | Ghi chú |
| --- | --- | --- | --- |
| `don` bài đơn | 1 | 2-4 | email, memo, thông báo, quảng cáo, hóa đơn, bảng, công thức... |
| `chuoi` chuỗi tin nhắn | 1 | 2 | dòng đầu mỗi tin dạng `Tên [9:12 A.M.]`, các tin cách nhau một dòng trống; có câu "what does ... mean" (`y-dinh`) |
| `kep` ghép đôi | 2 | 5 | ít nhất một câu `lien-ket` (nối thông tin hai bài) |
| `ba` ghép ba | 3 | 5 | như trên |

Hiện có 51 bộ (34 bài đơn, 6 chuỗi tin nhắn, 5 ghép đôi, 6 ghép ba), 173 câu. 30 bài đơn chuyển từ Quizzuy, câu hỏi viết lại bằng tiếng Anh như đề thật, lời giải tiếng Việt. Tất cả là nội dung tự viết.

- Đáp án ghi ở `answer`; app xáo phương án khi hiện, trừ câu `ordered: true` (câu chèn câu, phương án luôn là `[1]`-`[4]`; trong bài đọc đánh dấu `[1]`...`[4]`).
- Dạng câu (`skill`): `chu-de`, `chi-tiet`, `suy-luan`, `khong-dung`, `tu-dong-nghia`, `chen-cau`, `lien-ket`, `y-dinh`, `tiep-theo`. Nhãn tiếng Việt ở `P7_SKILL_LABELS`.
- Câu trả lời khi luyện ghi với nguồn `part7`, mã câu `<mã bộ>-<n>`.

## Đếm giờ

`src/lib/reading/timing.ts`: Part 5 khoảng 20 giây/câu, Part 6 30 giây/chỗ trống, Part 7 60 giây/câu (bài ghép 70 giây), chia từ chuẩn 75 phút cho 100 câu. Bật "Đếm giờ theo chuẩn" ở trang Đọc thì đường dẫn có `&gio=1`; hết giờ app chỉ nhắc, không khóa bài. Mẹo làm bài từng part ở `TIPS`.

## Đề thi thử

- Cấu trúc (`PART_QUESTIONS`): Part 1 6 câu, Part 2 25, Part 3 39 (13 hội thoại), Part 4 30 (10 bài nói), Part 5 30, Part 6 16 (4 đoạn 4 chỗ trống), Part 7 54 (bài đơn 29 câu, 2 bộ ghép đôi, 3 bộ ghép ba). 120 phút.
- `buildExamUnits(seed, seen)` chọn bài, ưu tiên bài gặp ít nhất (đếm từ mọi câu trả lời, cả khi luyện lẫn đề trước). Bài đơn Part 7 được chọn sao cho tổng đúng 29 câu (`pickExactQuestions`), thử chỉ với bài ít gặp nhất trước. Ngân hàng đủ hai đề liên tiếp không trùng bài nào (có test).
- Lượt thi (bảng `exams`, DB v3): `units` (mã bài theo thứ tự), `seed` (thứ tự phương án), `answers` (số câu → phương án), `played` (bài nghe đã phát), `deadline`. Đồng hồ chạy theo giờ thật, đóng app vẫn tính; mở lại khi đã hết giờ thì tự nộp.
- Nghe: mỗi bài phát một lần ở tốc độ thường, rồi có 5 giây (Part 1-2) hoặc 8 giây mỗi câu (Part 3-4) để chọn, sau đó tự sang bài sau. Có thể bỏ qua phần Nghe còn lại (câu chưa làm tính sai). Đọc: đi lại tự do, có bảng câu 101-200.
- Nộp bài: lưu kết quả và ghi 200 dòng vào nhật ký câu trả lời với nguồn `exam` (tính vào mục tiêu ngày, không lẫn vào thống kê luyện từng part).

## Quy đổi điểm (ƯỚC LƯỢNG)

`src/lib/exam/score.ts` nội suy tuyến tính giữa các mốc tự lập, làm tròn đến 5:

| Đúng /100 | 0 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 | 96-97 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nghe | 5 | 35 | 85 | 135 | 185 | 235 | 290 | 345 | 400 | 455 | 495 |
| Đọc | 5 | 20 | 60 | 105 | 155 | 205 | 260 | 315 | 375 | 435 | 495 |

Đây không phải bảng của ETS; đề thật còn tính độ khó từng đề. Giao diện luôn ghi "ước lượng" và dấu "~" trước điểm.

## Phân tích

Kết quả có: tỉ lệ đúng theo part, chủ điểm ngữ pháp sai nhiều (Part 5/6, liên kết về bài học), chủ đề từ vựng yếu nhất (theo nhóm của bài, liên kết về trang chủ đề), dạng câu hỏi yếu nhất (Nghe và Part 7), và xem lại từng câu kèm lời giải. Trang Thi thử có biểu đồ điểm Nghe/Đọc qua các lượt và part yếu nhất trong 3 lượt gần nhất.
