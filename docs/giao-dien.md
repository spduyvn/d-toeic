# Giao diện

Hướng thiết kế: gọn, tập trung, dễ đọc lâu. Không phông trẻ em, không thư viện hiệu ứng, không tài nguyên từ mạng.

## Các bước nâng cấp

1. Nền tảng: màu, phông, icon, thành phần dùng chung, điều hướng. ✅
2. Trang Hôm nay và các trang chính (một việc nổi bật, chủ đề lên trên, hai cột ở máy tính). ✅
3. Màn học và làm bài (chế độ tập trung, nút chính cố định, tổng kết cuối lượt).
4. Tiến độ và hoàn thiện (lộ trình, biểu đồ, huy hiệu, trạng thái trống, rà truy cập).

## Màu

Khai báo trong `src/app/globals.css` theo vai trò, tự đổi theo nền sáng/tối: `canvas` (nền trang), `surface` (thẻ), `track` (nền chìm), `line` (viền), `ink` / `soft` / `muted` (chữ từ đậm tới nhạt). Dùng `text-muted`, `bg-surface`... thay cho cặp `slate-* dark:slate-*`.

- `brand-*`: hành động chính và trang đang mở.
- `vocab`, `grammar`, `listening`, `reading`: màu nhận diện kỹ năng, chỉ cho icon và điểm nhấn.
- Xanh lá và đỏ chỉ dùng cho đúng/đạt và sai/yếu; luôn kèm icon hoặc chữ.

`src/app/theme.test.ts` bắt mọi cặp chữ/nền đạt tương phản 4,5:1 ở cả hai chế độ.

Không ghép hai lớp cùng thuộc tính (vd `bg-surface bg-emerald-50`): lớp nào thắng do thứ tự trong CSS, không do thứ tự viết. Chọn một lớp theo trạng thái, như `choiceClass()`.

## Phông

Be Vietnam Pro (400, 600, 700; nét 500 dùng tệp 600) và Noto Sans cắt còn ký hiệu phiên âm (`font-ipa`), giấy phép OFL, nằm ở `src/app/fonts/` và được precache. Dựng lại bằng `npm install && npm run build` trong `tools/fonts/`; thêm ký hiệu IPA mới thì sửa danh sách `IPA` trong `build.mjs`.

## Icon và thành phần

- `components/icon.tsx`: `<Icon name="..."/>`, đường dẫn ở `src/lib/icons.ts`. Không dùng emoji. Icon không có chữ bên cạnh phải có `label`. `groups.json` và huy hiệu cũng dùng tên icon này (schema kiểm tra).
- `components/ui.tsx`: `ProgressBar`, `Loading`, `Tag`, `SkillIcon`, `choiceClass` / `gradedState` cho phương án trắc nghiệm.
- Lớp CSS dùng chung: `card`, `btn-primary`, `btn-ghost`, `btn-danger`, `field`.
- Chữ nhỏ nhất 12px (riêng chữ trong biểu đồ sẽ sửa ở bước 4); vùng bấm chính tối thiểu 44px.

## Bố cục trang chính

Hôm nay, Từ vựng, Ngữ pháp, Nghe, Đọc dùng `components/page-layout.tsx`:

- `PageLayout`: tiêu đề, cột chính và cột phụ (`aside`). Từ 1280px là hai cột, hẹp hơn thì cột phụ xuống dưới. Trang có lớp `page-wide` được `<main>` nới rộng; các trang còn lại giữ 768px cho dễ đọc.
- `HeroCard`: mỗi trang đúng một thẻ nền thương hiệu, chứa việc nên bấm trước. Không thêm nút xanh khác cạnh nó.
- `LinkCard`, `SectionTitle`: thẻ dẫn và tiêu đề phần. Danh sách dài (chủ đề, bài học) là hàng trong một khung, thu gọn bằng `<details>` với `summary.plain`.

Việc nổi bật do hàm thuần chọn: `todayFocus` (`lib/plan/progress.ts`), `nextTopic`, `nextListening`, `nextReading` (`lib/reading/stats.ts`).

## Màn học và làm bài

Các đường dẫn trong `FOCUS_PATHS` (`src/lib/nav.ts`) là màn học: `AppShell` ẩn mọi điều hướng, kể cả thông báo bản mới (cập nhật sẽ tải lại trang giữa lượt). Trang học mới phải thêm vào danh sách này. Thành phần dùng chung ở `src/components/focus.tsx`:

- `FocusHeader`: nút thoát, tên lượt (thẻ `h1` duy nhất), thanh tiến độ, số câu hoặc đồng hồ. Truyền `confirm` khi thoát làm mất bài hoặc đồng hồ vẫn chạy (xếp lớp, kiểm tra chặng, thi thử).
- `ActionBar`: nút đi tiếp, dính đáy màn hình. Mỗi lúc chỉ có một thanh. `<main>` đã chừa chỗ bên dưới ở điện thoại.
- `SessionSummary`: màn cuối lượt; phần riêng của từng màn đặt trong `children`. Tiêu điểm vào tiêu đề chứ không vào nút, để bấm Enter liên tục không mở nhầm lượt mới.
- `useScrollTop`: câu mới luôn bắt đầu từ đầu trang.
- `FocusLoading`: khung chờ vẫn có nút thoát.

Trả lời xong thì lời giải tự cuộn vào tầm nhìn và chữ "Đúng" hoặc "Sai" hiện cạnh nút Tiếp. Thẻ từ trong phiên học dùng `brief`: họ từ, đồng nghĩa và cụm đi kèm thu gọn.

## Biểu đồ và trang Tiến độ

- Biểu đồ dùng `useWidth` và `useCursor` (`src/components/chart.tsx`): vẽ theo pixel thật nên chữ luôn 12px, không co giãn bằng `viewBox`. Con trỏ nhận rê, chạm và mũi tên trái phải; cả biểu đồ là một điểm dừng Tab, trình đọc màn hình nghe số liệu của mốc đang chọn. Màu chuỗi lấy từ `.viz-root`.
- Lộ trình là đường dọc bốn nút; chỉ chặng đang học mở mục tiêu. Lịch học, huy hiệu và mục tiêu còn xa nhất tính bằng hàm thuần (`studyCalendar`, `splitBadges`, `weakestGoal` trong `lib/plan/progress.ts`).
- Chỗ chưa có dữ liệu dùng `EmptyState` (`ui.tsx`): nói khi nào sẽ có gì, kèm nút nếu có việc nên làm.

## Trợ năng

- Chữ đạt 4,5:1, viền ô nhập và phương án (`edge`) đạt 3:1, ở cả hai nền (`theme.test.ts`). Đừng làm mờ chữ bằng `opacity`.
- Sang câu mới thì tiêu điểm vào câu hỏi; `scroll-padding` giữ mục đang có tiêu điểm khỏi bị thanh trên và thanh nút dưới che.
- Liên kết đứng riêng cao ít nhất 36px, nút 44px. Tiêu đề không nhảy cấp (`WordCard` có `heading`).
