# Sổ lỗi sai

Câu làm sai ở mọi phần được hỏi lại đúng lúc sắp quên, cho tới khi làm đúng nhiều lần vào các ngày khác nhau.

## Câu nào vào sổ (`src/lib/mistakes/schedule.ts`)

- Bài tập ngữ pháp và Part 1-7, từ mọi nơi: luyện tập, thi thử, xếp lớp, kiểm tra cuối chặng.
- Không vào sổ: từ vựng (thẻ FSRS đã có lịch riêng), chép chính tả và phát âm (luyện theo lượt riêng), câu bỏ trống trong đề thi.

## Lịch hỏi lại

- Sai → hỏi lại sau 1 ngày; đúng thì chờ tiếp 3, 7 rồi 21 ngày (`INTERVALS`). Đúng cả bốn lần thì ra khỏi sổ (`status: "done"`). Sai lại ở bất kỳ đâu thì về mốc đầu, kể cả câu đã ra khỏi sổ.
- Hạn tính theo đầu ngày địa phương. Đúng trước hạn (gặp lại khi luyện tự do) không tính là một lần ôn.
- Mỗi ngày kế hoạch lấy tối đa 15 câu (`REVIEWS_PER_DAY`), quá hạn lâu trước; câu cùng một bài nghe hoặc bài đọc đi liền nhau. Muốn ôn thêm thì vào trang Sổ lỗi sai.
- Luyện tự do Part 1, 2, 5 để dành câu đang ở sổ (`waiting` trong `pickPart5`, `pickItems`): gặp lại quá sớm thì nhớ đáp án chứ không nhớ bài.

## Lý do sai

Người học tự chọn, không bắt buộc: thiếu từ vựng, chưa nắm ngữ pháp (câu đọc), nghe không kịp (câu nghe), đọc ẩu. Chọn được ngay sau khi trả lời sai hoặc trong sổ. `ReasonPicker` có hai cách dùng: `PendingReason` khi câu chỉ ghi lúc bấm Tiếp, `SavedReason` khi câu đã ở trong sổ.

## Dữ liệu

- Bảng `mistakes` (DB v6), khóa là mã câu. Ghi bằng `trackMistakes` (`src/db/mistake-repo.ts`) trong cùng giao dịch với nhật ký câu trả lời; nơi nào ghi câu trả lời mới cũng phải gọi hàm này.
- Nâng cấp từ v5 và nhập bản sao lưu cũ đều dựng sổ từ nhật ký bằng `rebuildMistakes`. Nhật ký đề thi không ghi câu bỏ trống, nên hàm đối chiếu với bảng `exams`; lượt thi đã xóa thì mọi câu không đúng đều được coi là sai.
- Câu bị gỡ khỏi nội dung thì ẩn khỏi sổ (`mistakeItem` trả về `undefined`), dòng dữ liệu vẫn giữ.

## Giao diện

`/so-loi/` là sổ, `/so-loi/on/` là màn ôn (dùng lại `BankQuestion`). Trang Hôm nay đặt việc này trước mọi việc khác và trừ giờ ôn vào quỹ phút trong ngày. Ở màn hẹp, thanh trên không còn chỗ cho icon nên vào sổ từ trang Hôm nay (`header: false` trong `lib/nav.ts`).
