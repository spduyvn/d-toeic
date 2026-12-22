# Phát âm, từ riêng và kiểm tra chất lượng (Mốc 7a)

## Phát âm (`/phat-am/`)

- **Cặp âm** ở `content/pronunciation/pairs.json`: 15 nhóm, 44 cặp (/ɪ/–/iː/, /l/–/r/, /θ/–/s/, phụ âm cuối...). Mỗi từ có âm thanh dựng sẵn bằng hai giọng (`us-f1`, `us-m1`), nằm trong gói âm thanh chung (`allClips()` gồm `pairClips()`), nên nghe được khi offline. Sửa từ thì chạy `npm run audio`.
- **Bốn bài**: nghe chọn từ trong cặp; đọc từng từ của cặp (chấm bằng nhận dạng giọng nói, báo "nhầm sang từ kia" nếu máy nghe ra từ còn lại); đoán trọng âm của từ trong kho (IPA bỏ dấu, hiện lại sau khi trả lời); đọc to câu ví dụ có chấm từng từ (quy hoạch động xếp hàng từ cần đọc với từ nghe được).
- Luật là hàm thuần ở `src/lib/pronunciation/drills.ts` (có test). Câu trả lời ghi với nguồn `pronunciation`, mã `pair:<nhóm>:<n>`, `say:<nhóm>:<n>:<từ>`, `stress:<mã từ>`, `read:<mã từ>:<1|2>`. Nguồn này không tính vào mục tiêu kỹ năng của lộ trình.
- **Nhận dạng giọng nói** dùng Web Speech API của trình duyệt (`hooks/use-recognizer.ts`). Chrome gửi âm thanh lên máy chủ Google để nhận dạng: cần mạng, và trang ghi rõ điều này. App không lưu âm thanh. Trình duyệt không hỗ trợ (Firefox) thì hai bài nói hiện hướng dẫn và gợi ý bài nghe.

## Từ của tôi (`/tu-vung/tu-rieng/`)

- Nhập CSV (dấu phẩy hoặc dấu chấm phẩy của Excel, có BOM) hoặc JSON. Bắt buộc `word`, `vi`; tùy chọn `pos`, `ipa`, `example`, `example2`, `stage`, `topic`, `syn`, `ant`, `coll`. Hàm thuần `src/lib/vocab/import.ts` trả về từ hợp lệ, lỗi theo số dòng thật, dòng bỏ qua vì trùng kho, và cảnh báo (IPA sai bị bỏ, ví dụ không chứa từ).
- Mã từ riêng là `u-<slug>`: không bao giờ trùng mã kho có sẵn (mã từ là khóa của thẻ FSRS). Nhập lại cùng từ thì cập nhật nội dung, giữ thẻ ôn. Xóa thì xóa cả thẻ ôn, giữ nhật ký câu trả lời.
- Lưu ở bảng `customWords` (IndexedDB v5, có trong sao lưu; bản sao lưu v4 nâng cấp thêm bảng rỗng). Kho để ôn là `useWordPool()` (kho có sẵn + từ riêng); chủ đề mặc định `tu-rieng` là nhóm ảo `CUSTOM_GROUP`. Từ riêng không tính vào mục tiêu chặng và không vào bài xếp lớp.

## Kiểm tra chất lượng (`src/lib/content/quality.ts`)

Bước "Chất lượng câu trắc nghiệm" trong `validate-content` xét mọi câu ngữ pháp, Part 3-7:

- lời giải phải có tiếng Việt (không chỉ trích câu tiếng Anh);
- đáp án đúng không được là phương án dài nhất hẳn ở quá 35% câu của một bộ (từ 20 câu trở lên);
- không trùng câu hỏi giữa các bộ; không có ký tự lỗi mã hóa.

Lỗi mặc định chặn CI. Bộ nào đã biết còn lỗi và có kế hoạch sửa thì nằm trong danh sách `lenient` của script (chỉ cảnh báo). Hiện còn Part 3, 4, 7 (130 lời giải chỉ trích dẫn, đáp án dài nhất 37-46%), sẽ sửa ở Mốc 7d rồi bỏ khỏi danh sách.
