# Từ vựng (mốc 2, mở rộng ở mốc 7b)

## Nội dung

- `content/vocab/groups.json`: 11 nhóm, mỗi nhóm 5 chủ đề (mã chủ đề giữ nguyên từ Quizzuy). Nhóm `general` (Từ chung cho Part 5-7, thêm ở mốc 7b) gom động từ, tính từ, trạng từ, từ nối và từ chỉ thời gian, số lượng gặp ở mọi chủ đề.
- `content/vocab/words/<nhóm>.json`: mỗi dòng một từ. Trường bắt buộc: `id` (= slug của từ, là khóa lưu tiến độ, không được đổi), `word`, `pos`, `ipa` (giọng Mỹ, dạng `/.../`), `vi`, `topic`, `stage` (1-4), `freq` (1-3), `example`. Tùy chọn: `example2`, `family` [{form, pos}], `syn`, `ant`, `coll`, `mnemonic`, `confusable`.
- 1.491 từ: 600 từ gốc chuyển từ Quizzuy, 891 từ soạn mới ở mốc 7b (233 từ chung lúc đầu, sau đó thêm vào cả 11 nhóm). Mỗi nhóm chủ đề có 100-127 từ, nhóm chung 328 từ.
- `stage` và `freq` là **ước lượng tay của người soạn**. Phân bố chặng: 1: 373, 2: 428, 3: 447, 4: 243 (mô tả chặng trong `stages.json` ghi số khớp). Ở mốc 7b, từ chặng 3 có `freq` 3 được hạ xuống chặng 2 và từ chặng 3 có `freq` 1 được nâng lên chặng 4 để các chặng cân hơn. Có từ cảnh báo dễ nhầm (`confusable`): đồng âm (fare/fair), dễ nhầm chính tả (recipe/receipt), nhiều nghĩa (minutes, party, interest, oversight).
- Viết từ mới: nghĩa tiếng Việt phải khác mọi từ khác trong kho (không phân biệt hoa thường). Khi hai từ gần nghĩa, ghi rõ sắc thái trong ngoặc, vd `phí phục vụ tính sẵn` (gratuity) và `tiền boa` (tip). Ví dụ phải chứa đúng dạng từ: động từ bất quy tắc ở quá khứ (chose, grew) không khớp, nên đặt câu ở hiện tại hoặc tương lai.
- Thêm nhóm mới: tạo tệp trong `words/`, thêm vào `WORD_FILES` (`src/lib/vocab/data.ts`); `validate-content` tự đọc mọi tệp trong thư mục.

## Kiểm tra chất lượng (`src/lib/content/vocab-checks.ts`, chạy trong CI và trong test)

Mã đúng slug và không trùng; chủ đề tồn tại và có ít nhất 6 từ; IPA đúng ký hiệu, từ nhiều âm tiết có dấu trọng âm, từ một âm tiết thì không (ngoại lệ đã duyệt: choir), IPA không thiếu âm tiết rõ ràng; nghĩa không phải tiếng Anh và **không hai từ trùng nghĩa** (câu "từ nào có nghĩa là" sẽ có hai đáp án đúng); ví dụ viết hoa, có dấu kết câu, 4-16 từ, không trùng nhau, chứa từ cần học và câu điền từ không lộ đáp án; cụm đi kèm chứa từ; đồng nghĩa và trái nghĩa không chứa chính từ, không trùng nhau.

Tìm từ trong câu (`findWordInSentence`) tìm đúng từ trước, không có mới lùi về gốc từ, luôn ở ranh giới từ (lỗi cũ: "car" của cargo khớp "carries").

## Câu hỏi (`src/lib/vocab/questions.ts`)

Bảy kiểu: nghĩa, ngược (nghĩa → từ), điền từ, nghe, họ từ, đồng/trái nghĩa, cụm đi kèm. Lời giải nêu nghĩa của cả các phương án nhiễu. Nhiễu của bốn kiểu cơ bản ưu tiên cùng chủ đề và cùng loại từ; của ba kiểu nâng cao thì cùng loại từ nhưng khác chủ đề và khác nhóm (từ cùng chủ đề dễ gần nghĩa). `availableKinds` báo kiểu nào sinh được; không có giọng tiếng Anh thì bỏ câu nghe.

## Ôn ngắt quãng (`src/lib/srs/`)

- **FSRS** qua `ts-fsrs` 5.4.2 (bản 6 đòi Node 24 và đổi API sang bất đồng bộ). Mỗi từ một thẻ (`StoredCard`): trường FSRS (ngày lưu bằng ms) cộng số lần đúng/sai theo từng kiểu câu.
- Câu trả lời → mức FSRS: sai = Again, đúng sau hơn 15 giây = Hard, đúng = Good.
- **Tỉ lệ nhớ mục tiêu** chỉnh trong Cài đặt (80-95%, mặc định 90%). Khoảng ôn tối đa 365 ngày, không làm nhiễu ngẫu nhiên (để test tái lập được).
- **Mức thuộc** theo độ ổn định trí nhớ: Đang học (đang học/học lại hoặc dưới 3 ngày), Biết (3-21 ngày), Thuộc (từ 21 ngày).
- **Chọn kiểu câu** (`kinds.ts`): từ mới hỏi nghĩa, nghe, ngược; từ Biết hỏi thêm điền từ, họ từ, cụm, đồng nghĩa; từ Thuộc chủ yếu hỏi vận dụng. Kiểu chưa từng đúng được hỏi trước; sau đó bốc ngẫu nhiên, kiểu hay sai có trọng số cao hơn.
- **Kế hoạch ngày** (`plan.ts`): thẻ đến hạn xếp theo ưu tiên (quá hạn so với khoảng ôn, tỉ lệ sai, số lần quên, đang học lại); từ mới trong giới hạn mỗi ngày (mặc định 10), chặng hiện tại trước, từ hay gặp trước.
- **Phiên học** (`session.ts`): xen 2 thẻ ôn với 1 từ mới; từ mới có thẻ giới thiệu trước câu hỏi; trả lời sai thì hỏi lại sau 3 câu bằng câu nghĩa, tối đa 2 lần mỗi phiên. Mọi câu trả lời đều cập nhật FSRS.
- **Sổ từ khó**: sai ít nhất 2 lần, tỉ lệ sai từ 35%, chưa Thuộc.

## Dữ liệu người học (IndexedDB phiên bản 2)

Bảng mới: `cards` (khóa `wordId`), `answers` (mọi câu trả lời, có `source` và `kind` để sau này phân tích điểm yếu theo part và chủ điểm), `snapshots` (mức thuộc cuối mỗi ngày). Bản sao lưu v1 được nâng lên v2 bằng `BACKUP_MIGRATIONS[1]` (thêm bảng rỗng). Cài đặt mới: `dailyGoal`, `newPerDay`, `retention`, `stage`, `autoSpeak`, đều có mặc định.

## Nhật ký ngày

Chuỗi ngày (ngày có hoạt động hoặc có câu trả lời), mục tiêu số câu mỗi ngày, biểu đồ 14 ngày (cột chồng Thuộc và Biết, có chú giải, chú thích khi rê chuột hoặc focus, bảng số liệu), từ của ngày (cố định theo ngày, chưa Thuộc, ưu tiên chặng hiện tại).

## Phát âm

`src/lib/pronunciation/ipa.ts` chuyển nguyên từ Quizzuy: đếm âm tiết, trọng âm, tô âm tiết nhấn, mẹo cho người Việt, chấm bản đọc lại. Mỗi từ và câu ví dụ đầu có âm thanh dựng sẵn (xem docs/nghe.md); câu ví dụ thứ hai và cụm từ do giọng của thiết bị đọc. Từ mới hoặc sửa từ, phiên âm, ví dụ thì chạy `npm run audio`.

## Chưa làm ở mốc này

Nhập từ riêng từ CSV/JSON (dự kiến làm cùng mốc 7, khi kho từ mở rộng); phòng luyện phát âm (cặp âm, trọng âm, đọc câu) chuyển sang cùng mốc 4.
