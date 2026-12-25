---
name: lam-man-hinh
description: Làm màn hình mới, sửa bố cục hoặc làm đẹp giao diện theo phong cách trong PHONG_CACH.md, rồi chụp ảnh và tự chấm. Dùng khi được yêu cầu thêm hoặc sửa màn hình, thành phần giao diện, hình SVG, hay chấm bảng C8b.
---

# Làm màn hình

## Các bước

1. Đọc C8, C8b trong `TAI_LIEU_WEB_HOC_TAP.md`. Màn hình phụ huynh, tài khoản, thanh toán, quản trị đọc thêm C13b.
2. Viết ra một câu: người dùng là ai, vào màn hình này để làm **một** việc gì. Đó là nút chính.
3. Xem thứ đã có trước khi viết mới: biến màu và khoảng cách đầu `src/kieu-dang.css`, `Ve.tsx` (cây, con vật, biểu tượng), `Hinh.tsx` (hình học, đồng hồ, biểu đồ), `ChuToan.tsx` (phân số, đề bài), `TrangThai.tsx` (đang tải, lỗi, hết giờ).
4. Làm cho 360px trước, rồi tới màn hình rộng. Nút trả lời ở nửa dưới trên điện thoại; hình trái, trả lời phải trên máy tính.
5. Làm đủ trạng thái có thể xảy ra: đang tải, chưa có dữ liệu, mất mạng, lỗi, lần đầu mở, hết giờ học.
6. Chụp ảnh ở 360, 390, 768 và 1280px, **mở từng ảnh ra xem**. Chụp cả lúc lỗi và lúc chữ dài nhất.
7. Chấm bảng C8b theo ảnh. Mục chưa đạt thì sửa, chụp lại và chấm lại.
8. Đi hết màn hình chỉ bằng bàn phím, kiểm tra thấy rõ ô đang chọn.

## Lỗi cần tránh

- Hai nút nổi bật ngang nhau. Nút "sắp có" cho chức năng chưa làm.
- Phần phản hồi đúng/sai nằm khuất dưới nút hoặc dưới bàn phím số.
- Từ ghép bị tách dòng, như "Chu / vi". Thêm từ vào danh sách trong `ChuToan.tsx`.
- Thêm màu ngoài bảng, emoji, kính mờ, dải màu tím hồng, bóng đổ dày.
- Dùng màu đỏ để chê khi bé sai. Chỉ dùng màu để phân biệt đúng/sai.
- Nút thấp hơn 48px. Chữ dưới 22px ở lớp 1–2, dưới 18px ở lớp 3–5.
- Bắt buộc kéo thả. Hiệu ứng quá 600 ms, chặn bé bấm tiếp hoặc không tắt khi máy giảm chuyển động.
- Gọi thẳng IndexedDB hay Supabase từ màn hình.
- Ghi "đạt" khi chưa xem ảnh, hoặc xem ảnh chụp trước lần sửa cuối.

## Lệnh kiểm tra

```bash
npm run build
CHUP=1 node scripts/chay-playwright.mjs test chup
npm run test:e2e
```

Dòng thứ hai chạy trong Git Bash, chụp luồng học lớp 1, 3, 5 ở 390 và 1280px vào `anh-chup/`. PowerShell: `$env:CHUP=1; node scripts/chay-playwright.mjs test chup`. Màn hình hoặc cỡ chưa có trong `e2e/chup.spec.ts` thì nhờ `kiem-thu` thêm.

Đạt khi: build và test qua, không tràn ngang, mọi mục C8b "đạt" kèm tên ảnh.
