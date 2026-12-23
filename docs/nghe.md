# Nghe (Part 1-4, chép chính tả)

## Nội dung

`content/listening/`, schema ở `src/lib/content/schema.ts`, kiểm tra ở `src/lib/content/listening-checks.ts`.

| Tệp | Nội dung |
| --- | --- |
| `part1.json` | Ảnh (mã cảnh), 4 câu mô tả, đáp án, lời giải. Ảnh là SVG vẽ bằng code trong `src/components/listening/scenes.tsx`; mã và mô tả tiếng Việt ở `src/lib/listening/scenes.ts`. |
| `part2.json` | Câu hỏi, 3 lời đáp, giọng hỏi và giọng đáp (phải khác nhau), dạng câu hỏi (`who`, `yesno`, `choice`...). |
| `part3.json` | Hội thoại: `speakers` (tên → giọng), `turns`, 3 câu hỏi tiếng Anh có lời giải tiếng Việt và dạng (`chu-de`, `chi-tiet`, `suy-luan`, `tiep-theo`). |
| `part4.json` | Bài nói một giọng, chia đoạn, 3 câu hỏi. |

Đáp án trong tệp luôn ở vị trí 0, app xáo khi hiển thị. Mã câu (`p1-...`, `p2-...`, `p3-...`, `p4-...`) là khóa của câu trả lời đã lưu: không đổi mã. Câu Part 3/4 lưu với mã `<mã bài>-<số câu>`, nên bài mới đặt mã đuôi chữ (`p3-hr-b`) để không trùng mã câu của bài khác; câu chép chính tả lưu với mã `<mã nguồn>:<vị trí>`.

Câu chép chính tả không soạn riêng: lấy từ câu đúng của Part 1/2 và từng câu Part 3/4 (4-16 từ, không có chữ số), xem `DICTATION` trong `src/lib/listening/data.ts`.

## Âm thanh

- Mỗi câu nói là một tệp `public/audio/<mã>.mp3` (mono 24 kHz, 48 kbps). Mã là băm cyrb53 của `giọng Kokoro|chữ`, nên sửa chữ hoặc đổi giọng thì tệp đổi tên và phải dựng lại.
- Giọng trong nội dung là mã trung tính (`us-f1`, `uk-m2`...), nối với giọng Kokoro trong `src/lib/listening/voices.ts`.
- Dựng: `npm run audio:setup` (một lần, cài `kokoro-js` vào `tools/audio`, tải mô hình Kokoro-82M ONNX khoảng 330 MB từ Hugging Face), rồi `npm run audio`. Chỉ câu chưa có tệp mới được dựng; tệp không còn dùng bị xóa; `public/audio/index.json` được ghi lại. Khoảng 1 giây CPU mỗi câu (fp32).
- `validate-content` báo lỗi nếu có câu thiếu tệp, nên sửa nội dung mà quên dựng thì CI chặn.
- Kho từ cũng nằm trong gói: mỗi từ và câu ví dụ đầu một tệp (`src/lib/vocab/audio.ts`). Mô hình đọc sai một số từ khi đứng riêng, nên từ trong kho được dựng theo phiên âm của kho (`fix` trong `plan.json`); chỗ nào không sửa được thì công cụ in "chưa sửa được".
- Nhiều câu mới thì chia phần chạy song song: `SHARD=1/3 node tools/audio/render.mjs` (và 2/3, 3/3), rồi chạy `npm run audio` để dọn tệp thừa và ghi `index.json`.
- Tệp âm thanh được commit (khoảng 38 MB cho 3.842 câu, trong đó gần 3.000 là từ và câu ví dụ) để CI không phải chạy mô hình.

## Offline

- Tệp `.mp3` không nằm trong precache của service worker (lần cài đầu nhẹ); `audio/index.json` thì có.
- Câu đã nghe được lưu vào cache `d-toeic-audio-v1`; nút "Tải gói âm thanh" (trang Nghe, Cài đặt) tải hết. Cache này không bị xóa khi đổi phiên bản app.
- Trang tự đọc tệp từ cache thành blob rồi phát (không phụ thuộc yêu cầu Range của thẻ audio).
- Thiếu tệp (offline, chưa tải gói) thì đọc bằng Web Speech của thiết bị và hiện thông báo.
- "Nghe chậm" phát 0,75 lần trên cùng tệp (`playbackRate`, giữ cao độ), không dựng tệp riêng.

## Luật học (`src/lib/listening/`)

- `practice.ts`: chọn câu Part 1/2 và chép chính tả (chưa làm +2, thuộc chặng hiện tại +1; chép chính tả sai lần gần nhất +3; câu Part 1/2 đang ở sổ lỗi -4, xem docs/so-loi.md); Part 3/4 chọn bài nghe ít nhất.
- `dictation.ts`: chuẩn hóa (hoa thường, dấu câu, dấu tiếng Pháp, viết tắt, số 0-999 thành chữ, gạch nối), gióng hàng theo dãy con chung dài nhất; từ từ 5 chữ cái lệch một chữ tính là gõ nhầm (vẫn đúng). Câu đúng khi không thiếu, không thừa từ.
- `stats.ts`: số bài đã làm và tỉ lệ đúng 20 câu gần nhất theo part, tỉ lệ đúng theo dạng câu hỏi, gợi ý bài nghe cho trang Hôm nay (part đúng dưới 60% trước, chặng 1 chỉ gợi ý Part 1-2).

## Giới hạn hiện tại

- Kokoro chỉ có giọng Mỹ và Anh; chưa có giọng Úc, Canada chạy offline. Cài đặt "Giọng thiết bị ưu tiên" chỉ áp dụng cho Web Speech.
- Part 3 có hai hội thoại ba người (`p3-office-2`, `p3-commerce-b`), chưa có câu hỏi kèm biểu đồ. Nghe như đề thật (phát một lần, tự sang bài) có trong Thi thử.
