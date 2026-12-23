# Xếp lớp, lộ trình và bảng điều khiển

## Bài xếp lớp (`src/lib/placement/adaptive.ts`)

- 24 câu xoay vòng Từ vựng → Ngữ pháp → Nghe → Đọc, lấy từ ngân hàng `src/lib/placement/bank.ts` (tham chiếu tới nội dung sẵn có, không soạn câu riêng).
- Mức câu (1-4): từ theo `stage` của từ; câu Part 5 theo chặng cao nhất trong các chủ điểm của câu (câu từ vựng tính 2); Part 1/2 theo `stage`; câu Part 3/4 bằng chặng của bài + 1; câu Part 7 (bài đơn, tin nhắn) theo chặng của bộ.
- Năng lực θ bắt đầu ở 2, đúng +bước, sai −bước (bước 0,6 → 0,4 → 0,25). Câu dễ hơn θ làm đúng, hay câu khó hơn θ làm sai, chỉ tính nửa bước. Câu tiếp theo có mức gần θ nhất; không hỏi hai câu của cùng một bài.
- θ → điểm ước lượng (0,5 → 50; 1,2 → 250; 2,2 → 400; 3,2 → 550; 4,5 → 680) → chặng (dưới 250, 400, 550). Người vững đến mức k dừng ở θ từ k + 0,25 đến k + 0,75, nên mốc chặng đặt ở k + 0,2; đặt mốc trong khoảng đó thì thêm bớt câu trong ngân hàng sẽ làm đổi kết quả xếp lớp. Người vững mức 2 nhưng sai mức 3 ra chặng 3 (chặng cần học tiếp).
- Kết quả lưu ở bảng `tests` (DB v4), câu trả lời ghi vào nhật ký với nguồn `test`. Người học bấm "Học ở chặng N" để đổi `settings.stage`.

## Lộ trình và mục tiêu chặng (`src/lib/plan/progress.ts`)

Bốn chặng ở `content/stages.json`. Mục tiêu của chặng đang học:

| Kỹ năng | Cách tính |
| --- | --- |
| Từ vựng | tỉ lệ từ của chặng ở mức Biết/Thuộc, cần 80% |
| Ngữ pháp | tỉ lệ chủ điểm của chặng ở trạng thái Vững (chặng 4 chưa có chủ điểm riêng thì xét chặng 3) |
| Nghe | 30 câu Part 1-4 gần nhất: cần ít nhất 20 câu và tỉ lệ đúng 60/65/70/75% theo chặng |
| Đọc | như Nghe với Part 5-7 |

Trung bình mục tiêu từ 70% thì app gợi ý làm bài kiểm tra cuối chặng.

## Kiểm tra cuối chặng (`src/lib/placement/stage-test.ts`)

30 câu (10 từ vựng, 8 ngữ pháp, 6 nghe, 6 đọc), mức không vượt chặng, ưu tiên câu đúng mức chặng. Đạt từ 70% (21 câu) thì được "Sang chặng N+1" và có giấy chứng nhận in được (`/tien-do/chung-nhan/?id=`, ghi rõ không phải chứng chỉ của ETS). Tên in trên giấy lưu ở `settings.learnerName`.

## Điểm dự đoán

Đề thi thử trong 30 ngày (60%) cộng độ chính xác 60 câu luyện Nghe/Đọc gần nhất (40%), quy đổi bằng bảng của đề thi thử và nhân hệ số theo chặng (0,7/0,8/0,9/1 vì câu luyện chặng thấp dễ hơn đề thật). Chưa đủ dữ liệu thì dùng điểm xếp lớp hoặc điểm giữa chặng. Luôn ghi "ước lượng".

## Bảng điều khiển (trang Hôm nay)

- Việc hôm nay theo `settings.dailyMinutes`: từ vựng (20 giây/thẻ ôn, 45 giây/từ mới, tối đa nửa quỹ giờ), ngữ pháp 10 phút, nghe 8, đọc 8. Thiếu giờ thì bỏ kỹ năng vừa luyện gần nhất. Danh sách tính từ tình trạng đầu ngày nên không dài thêm khi làm xong một việc. Xong khi hết thẻ (từ vựng) hoặc đủ 8 câu ngữ pháp, 6 câu nghe, 3 câu đọc trong ngày.
- Danh sách việc dựng một chỗ ở `components/plan/use-today.ts`.
- Cảnh báo bỏ bê: vẫn học trong 3 ngày qua nhưng một kỹ năng 3 ngày trở lên chưa luyện (hoặc chưa luyện bao giờ sau 3 ngày học).
- Điểm dự đoán, mục tiêu chặng, từ khó, chuỗi ngày và biểu đồ 14 ngày.

## Mạch "Học hôm nay" (`src/lib/plan/flow.ts`)

- Nút ở thẻ nổi bật mở việc đầu tiên chưa xong với dấu `hom-nay=1` trên đường dẫn. Màn có dấu này thoát về trang Hôm nay, và cuối lượt hiện "Tiếp: ..." thay cho các nút riêng (`components/plan/flow.tsx`: `useFlow`, `FlowActions`). Màn luyện mới muốn vào mạch thì bọc nút cuối lượt bằng `FlowActions` và trang phải có `Suspense`.
- Ngữ pháp, nghe, đọc chưa đủ câu thì làm thêm một lượt. Thẻ từ đến hạn lại sau vài phút không giữ chân, được hỏi lại một lần ở cuối.

## Ngày thi (`src/lib/plan/exam-date.ts`)

- `settings.examDate` rỗng là chưa đặt. Đã đặt thì số từ mới mỗi ngày = số từ chưa học của các chặng cần cho điểm mục tiêu, chia cho số ngày trước tuần cuối; trong khoảng 5-30 từ và tối đa 40% giờ học. Tuần cuối không học từ mới. Lấy số từ mới bằng `newWordLimit`, không đọc thẳng `settings.newPerDay`.
- Trang Hôm nay báo có kịp không, cần bao nhiêu phút, và nhắc thi thử mỗi tuần trong 4 tuần cuối.

## Huy hiệu

Tính lại từ dữ liệu mỗi lần mở (không lưu riêng): xếp lớp, chuỗi 3/7/30 ngày, biết 100/300/600 từ, vững 5 chủ điểm, làm xong đề thi thử, qua từng chặng, mốc điểm 300/450/550/650 ở đề thi thử.
