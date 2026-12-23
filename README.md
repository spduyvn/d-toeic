# d-toeic

Ứng dụng học TOEIC Listening & Reading từ 0 đến khoảng 650 điểm. Chạy trên web (GitHub Pages) và cài được như app, học được khi không có mạng (PWA).

Mọi nội dung học là nguyên bản do dự án tự soạn, không chép đề thi thật hay tài liệu có bản quyền. Điểm ước lượng trong app chỉ là ước lượng, không phải điểm TOEIC chính thức.

## Lệnh

```bash
npm run dev               # máy chủ phát triển (không có service worker)
npm run check             # tsc + test + kiểm tra nội dung
npm run build             # xuất tĩnh ra out/ và sinh out/sw.js
npm run serve             # phục vụ out/ giống GitHub Pages để thử offline
npm run icons             # sinh lại icon PWA từ scripts/build-icons.mjs
npm run audio:setup       # cài công cụ dựng âm thanh (một lần)
npm run audio             # dựng âm thanh cho câu nghe mới hoặc đã sửa
```

Thử bản build giống trên Pages (đường dẫn /d-toeic), trong PowerShell:

```powershell
$env:NEXT_PUBLIC_BASE_PATH="/d-toeic"; npm run build; $env:BASE="/d-toeic"; npm run serve
```

## Dữ liệu người học

Không có tài khoản và máy chủ: mỗi trình duyệt trên mỗi máy giữ một bộ tiến độ riêng trong IndexedDB (`d-toeic`), lưu ngay sau mỗi câu trả lời. Địa chỉ khác nhau cũng tách nhau, nên bản chạy thử ở `localhost` và trang web không chung tiến độ. Chuyển máy bằng tệp sao lưu JSON (nhập là thay thế, không gộp). Hướng dẫn cho người học ở trang `/cai-dat/du-lieu/`; sửa cách lưu thì sửa cả trang đó (`src/components/data-guide-page.tsx`).

## Triển khai

Push lên `main` thì GitHub Actions chạy kiểm tra, build và triển khai lên GitHub Pages (Settings → Pages → Source: GitHub Actions).

## Lộ trình xây dựng

1. Khung: CI, deploy tĩnh, PWA offline, IndexedDB và sao lưu. ✅
2. Từ vựng: 600 từ gốc, ôn ngắt quãng FSRS, các kiểu câu hỏi, nhật ký ngày. ✅ (xem docs/tu-vung.md)
3. Ngữ pháp và Part 5/6: 15 chủ điểm, 153 bài tập, 160 câu Part 5 và 30 đoạn Part 6 gắn nhãn chủ điểm. ✅ (xem docs/ngu-phap.md)
4. Nghe: 12 ảnh Part 1, 30 câu Part 2, 13 hội thoại, 10 bài nói, chép chính tả; âm thanh dựng sẵn bằng Kokoro, nghe offline. ✅ (xem docs/nghe.md)
5. Đọc Part 7 (41 bộ: bài đơn, chuỗi tin nhắn, ghép đôi, ghép ba), đếm giờ theo chuẩn, đề thi thử 200 câu với điểm ước lượng và phân tích điểm yếu. ✅ (xem docs/doc-thi-thu.md)
6. Xếp lớp thích ứng 24 câu, lộ trình 4 chặng có mục tiêu và kiểm tra cuối chặng (giấy chứng nhận), kế hoạch học theo ngày, điểm dự đoán, cảnh báo bỏ bê kỹ năng, huy hiệu. ✅ (xem docs/lo-trinh.md)
7. Mở rộng nội dung theo chặng, hoàn thiện truy cập và hiệu năng. Chia 4 phần:
   - 7a: luyện phát âm (cặp âm, trọng âm, đọc to có chấm), nhập từ riêng CSV/JSON, kiểm tra chất lượng nội dung. ✅ (xem docs/phat-am-tu-rieng.md)
   - 7b: mở rộng từ vựng lên 1.491 từ (thêm nhóm Từ chung cho Part 5-7, cân lại chặng). ✅ (xem docs/tu-vung.md)
   - 7c: mở rộng ngữ pháp lên 43 chủ điểm (433 bài tập), Part 5 lên 286 câu, Part 6 lên 40 đoạn. ✅ (xem docs/ngu-phap.md)
   - Giao diện (4 bước, xem docs/giao-dien.md): bước 1 nền tảng ✅, bước 2 các trang chính ✅, bước 3 màn học và làm bài ✅, bước 4 tiến độ và trợ năng ✅.
   - 7d: thêm bài nghe và đọc (18 ảnh Part 1, 50 câu Part 2, 26 hội thoại, 20 bài nói, 51 bộ Part 7: đủ hai đề thi thử không trùng bài), viết lại lời giải Part 3/4/7, giảm phần tải thừa của từng trang. ✅ (xem docs/nghe.md, docs/doc-thi-thu.md)
8. Tối ưu việc học, chia 5 bước:
   - Bước 1: Sổ lỗi sai, hỏi lại câu sai sau 1, 3, 7, 21 ngày. ✅ (xem docs/so-loi.md)
   - Bước 2: nhớ chủ động (gõ từ, nhắc ôn chủ điểm lâu không luyện).
   - Bước 3: kế hoạch ngày một nút, ngày thi. ✅ (xem docs/lo-trinh.md)
   - Bước 4: tra và lưu từ ngay trong bài nghe, bài đọc.
   - Bước 5: tốc độ làm bài, đề rút gọn, báo cáo tuần.
9. Trò chơi từ vựng, làm theo bước (xem docs/tro-choi.md): bước 1 khung chung, Ghép cặp, Xếp chữ ✅; bước 2 đấu 60 giây với máy và với bóng của mình ✅; bước 3 Sinh tồn và Chữ rơi ✅.
