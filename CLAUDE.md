# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo này.

## Dự án

d-toeic: app học TOEIC L&R từ 0 đến ~650, Next.js 16 (App Router, `output: "export"`) + React 19 + Tailwind 4 + Zod 4 + Dexie 4. Toàn bộ giao diện, thông báo, lời giải và comment code viết bằng **tiếng Việt**. Nội dung được chuyển và dọn từ dự án Quizzuy (`D:\Personally\Project\Quizzuy`, `src/lib/toeic/`, `docs/toeic.md`), không phụ thuộc ngược và không mang phần game MonQuiz.

Làm theo mốc (xem README). Mỗi mốc là một commit; không làm vượt mốc khi người dùng chưa duyệt.

## Lệnh

`npm run check` (tsc, vitest, validate-content), `npm run build` (next build rồi `scripts/build-sw.mjs`), `npm run serve`. Trong Git Bash, biến `NEXT_PUBLIC_BASE_PATH=/d-toeic` bị đổi thành đường dẫn Windows: chạy build có base path bằng PowerShell hoặc đặt `MSYS_NO_PATHCONV=1`.

## Kiến trúc

- **Luật học là hàm thuần** trong `src/lib/` có test Vitest (môi trường node). UI trong `src/components/` không chứa luật học. Lấy tên kỹ năng từ `lib/skills.ts` và nguồn nghe từ `lib/listening/sources.ts`; nhập từ `placement/bank` hay `listening/data` sẽ kéo cả ngân hàng câu vào trang.
- **Nội dung** nằm ở `content/` (JSON/TS), schema Zod ở `src/lib/content/schema.ts`, kiểm tra ở `src/lib/content/checks.ts`. Bộ nội dung mới phải đăng ký một bước trong `scripts/validate-content.ts`; CI chặn khi có lỗi.
- **Dữ liệu người học** ở IndexedDB (`src/db/`). `DB_VERSIONS` trong `schema.ts` là lịch sử phiên bản: không sửa phiên bản cũ, thêm phiên bản mới có `upgrade`, thêm bảng vào `BACKUP_TABLES`, thêm bước vào `BACKUP_MIGRATIONS` (`backup.ts`) nếu hình dạng dòng đổi, và viết test trong `db.test.ts` (dùng fake-indexeddb). Cài đặt (`lib/settings.ts`) đọc bằng `parseSettings`: trường mới luôn có mặc định. localStorage chỉ dùng cho bản sao nhỏ của chủ đề màu (tránh nháy màn hình).
- **Giữ dữ liệu** (`lib/backup-plan.ts`, `components/data-guard.tsx`): xin lưu lâu dài, nhắc sao lưu sau 7 ngày, tự ghi vào thư mục đã chọn (Chrome/Edge máy tính, bảy tệp xoay vòng, không ghi khi dữ liệu ít đi). Lần sao lưu gần nhất và quyền thư mục ở CSDL riêng `d-toeic-device` (`src/db/device.ts`), không nằm trong tệp sao lưu.
- **Offline**: `scripts/sw-template.js` là mẫu service worker; `scripts/build-sw.mjs` liệt kê `out/`, tính phiên bản theo nội dung và ghi `out/sw.js` (cache-first, cache `d-toeic-app-<phiên bản>`). Bản mới chờ đến khi người dùng bấm "Cập nhật" (`pwa-provider.tsx`). Cache `d-toeic-audio-*` dành cho gói âm thanh, không bị xóa khi đổi phiên bản. Script này cũng chép tệp RSC sang tên phẳng (`__next.x.__PAGE__.txt`) vì Next 16 xuất theo thư mục nhưng prefetch tên phẳng.
- **Đường dẫn**: Pages phục vụ ở `/d-toeic` (`NEXT_PUBLIC_BASE_PATH`), `trailingSlash: true`. `<Link>` tự gắn base; tài nguyên tĩnh khác dùng `withBase()`. Danh sách trang ở `src/lib/nav.ts`.
- Service worker không chạy ở `npm run dev` và không chạy trong trình duyệt tích hợp của Claude desktop; thử offline bằng Chrome với `npm run serve`.

## Giao diện

Chi tiết ở `docs/giao-dien.md`. Màu theo vai trò (`canvas`, `surface`, `track`, `line`, `ink`, `soft`, `muted`, bốn màu kỹ năng) khai báo ở `globals.css`, không viết cặp `slate-* dark:slate-*` mới. Icon lấy từ `src/lib/icons.ts` qua `<Icon>`, không dùng emoji. Thanh tiến độ, nhãn, khung chờ, phương án trắc nghiệm dùng `components/ui.tsx`; trang chính dùng `components/page-layout.tsx`, mỗi trang đúng một `HeroCard`. Màn học (`FOCUS_PATHS` trong `lib/nav.ts`) ẩn điều hướng và dùng `components/focus.tsx` (`FocusHeader`, `ActionBar`, `SessionSummary`). Phông đóng gói ở `src/app/fonts/`, dựng bằng `tools/fonts/`.

## Từ vựng

Chi tiết ở `docs/tu-vung.md`. Mã từ (`id` = slug) là khóa lưu tiến độ: không đổi mã khi sửa từ. Mọi câu trả lời đi qua `recordVocabAnswer` (`src/db/vocab-repo.ts`) để thẻ FSRS, nhật ký và ảnh chụp ngày luôn khớp nhau. Dùng `ts-fsrs` 5.x (bản 6 đòi Node 24).

## Trò chơi từ vựng

Chi tiết ở `docs/tro-choi.md`. Luật ở `src/lib/games/` (hàm thuần), giao diện ở `src/components/games/`. Chỉ game Xếp chữ ghi vào lịch FSRS, và chỉ với từ đã đến hạn; kỷ lục ở bảng `kv` khóa `games`, hạng và bóng của chế độ đấu ở khóa `duel`. Nhân vật dựng bằng `node tools/characters/build.mjs` ra `public/game/`; buff/debuff ở `lib/games/boosts.ts`.

## Ngữ pháp và Part 5/6

Chi tiết ở `docs/ngu-phap.md`. Mã chủ điểm, mã bài tập, mã câu Part 5 và mã đoạn Part 6 là khóa của câu trả lời đã lưu: không đổi mã. Chủ điểm mới phải thêm vào danh sách nhập trong `src/lib/grammar/data.ts` (có test bắt thiếu). Câu trả lời ghi qua `recordPracticeAnswer` (`src/db/practice-repo.ts`). Trắc nghiệm dùng chung `components/choice-view.tsx`.

## Nghe

Chi tiết ở `docs/nghe.md`. Mã câu Part 1-4 là khóa câu trả lời: không đổi mã. Mỗi câu nói là một tệp `public/audio/<băm giọng+chữ>.mp3`; sửa chữ hay giọng thì chạy `npm run audio` (validate-content chặn khi thiếu tệp). Công cụ dựng ở `tools/audio/` có package riêng, không thêm `kokoro-js` vào dependencies của app. Bài Part 3/4 mới đặt mã dạng `p3-<chủ đề>-b`, không dùng đuôi số (đuôi số trùng với mã câu). Tệp mp3 không precache; gói âm thanh dùng cache `d-toeic-audio-v1` (`lib/audio-pack.ts`).

## Dịch và tra từ

Chi tiết ở `docs/dich-tra-tu.md`. Chữ tiếng Anh hiện cho người học dùng `TapText` / `EnglishLine` / `ChoiceOption` (`src/components/english/`), không viết `<span lang="en">` trần. Câu mới phải có bản dịch trong `content/translations/` và mọi từ tra được trong `content/dictionary.json` hoặc kho từ (CI chặn). `lib/dictionary/data.ts` chỉ nhập động. Nghĩa của đáp án trong bản dịch đặt trong ngoặc vuông (`[...]`, Part 6 là `[1:...]`) để che khi chưa trả lời. Từ mới trong kho cũng cần dịch ví dụ, cụm từ (`vocab.json`) và chạy `npm run audio`.

## Đọc và Thi thử

Chi tiết ở `docs/doc-thi-thu.md`. Mã bộ Part 7 (`p7-<chủ đề>-<n>`) và mã câu `<mã bộ>-<n>` là khóa câu trả lời: không đổi mã. Lượt thi lưu ở bảng `exams` (DB v3) bằng danh sách mã bài + hạt giống, dựng lại bằng `paperFromUnits`; xóa hay đổi mã một bài làm lượt cũ không dựng lại được (app báo và dùng kết quả đã lưu). Ngân hàng phải luôn đủ một đề (test `exam.test.ts` bắt). Bảng quy đổi điểm trong `lib/exam/score.ts` là ước lượng tự lập; giao diện luôn ghi rõ.

## Lộ trình

Chi tiết ở `docs/lo-trinh.md`. Xếp lớp và kiểm tra cuối chặng dùng ngân hàng `src/lib/placement/bank.ts` (mã `w:`, `p5:`, `p1:`, `p2:`, `t:<bài>:<n>`, `p7:<bộ>:<n>`), lưu ở bảng `tests` (DB v4). Mục tiêu chặng, điểm dự đoán, kế hoạch ngày, cảnh báo bỏ bê và huy hiệu là hàm thuần trong `src/lib/plan/progress.ts`; trang Hôm nay và Tiến độ lấy dữ liệu qua `components/plan/use-progress.ts`. Mạch "Học hôm nay" ở `lib/plan/flow.ts` và `components/plan/flow.tsx`; số từ mới theo ngày thi lấy bằng `newWordLimit` (`lib/plan/exam-date.ts`).

## Sổ lỗi sai

Chi tiết ở `docs/so-loi.md`. Bảng `mistakes` (DB v6) giữ câu sai của ngữ pháp và Part 1-7; luật ở `src/lib/mistakes/schedule.ts` (không nhập ngân hàng câu vì lớp dữ liệu dùng nó), nội dung câu tra ở `src/lib/mistakes/items.ts`. Nơi nào ghi câu trả lời vào `answers` thì gọi `trackMistakes` trong cùng giao dịch.

## Phát âm và từ riêng

Chi tiết ở `docs/phat-am-tu-rieng.md`. Cặp âm ở `content/pronunciation/pairs.json`, âm thanh nằm trong gói chung (`npm run audio` khi sửa). Câu trả lời phát âm ghi nguồn `pronunciation`. Từ riêng lưu ở bảng `customWords` (DB v5), mã `u-<slug>`; màn ôn từ lấy kho qua `useWordPool()` chứ không dùng thẳng `WORDS`. Bước "Chất lượng" trong `validate-content` chặn CI khi lời giải thiếu tiếng Việt hoặc đáp án đúng hay là câu dài nhất (trên 35%).

## Quyết định đã chốt

Host GitHub Pages; SRS dùng FSRS (`ts-fsrs`); âm thanh dựng sẵn bằng Piper/Kokoro offline, Web Speech chỉ là dự phòng; ảnh Part 1 là SVG vẽ bằng code; v1 chỉ PWA (chưa Tauri/Capacitor).
