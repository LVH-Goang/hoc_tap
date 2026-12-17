---
name: them-bai-toan
description: Thêm hoặc sửa một bài Toán (mã T1-01 đến T5-14), gồm bộ sinh đề và bài giảng, đúng phạm vi lớp. Dùng khi được yêu cầu thêm bài Toán, sửa câu Toán sai hoặc khó hiểu, viết bài giảng Toán.
---

# Thêm hoặc sửa bài Toán

## Các bước

1. Đọc dòng của mã bài ở mục B1 và toàn bộ C5 trong `TAI_LIEU_WEB_HOC_TAP.md`. Ghi ra phạm vi số, phép tính được dùng, đơn vị.
2. Đọc `src/toan/cong-cu.ts` và một bài cùng lớp đã có. Dùng lại `chon`, `raSo`, `dien`, `dungSai`, `noi`, `sapXep`, `dienDau`.
3. Viết `src/toan/<mã viết thường>.ts`, ví dụ `t3-10.ts`:

   ```ts
   export default boSinh("T3-10", 400, { 1: { tenMau: (r) => ... }, 2: { ... }, 3: { ... } });
   ```

   Số thứ hai là số lớn nhất được xuất hiện trong lựa chọn. Mức 1 nhận biết, mức 2 hiểu, mức 3 vận dụng.
4. Mọi số ngẫu nhiên lấy từ `r`. Cần điều kiện thì dùng `r.lap(tạo, đạt)`.
5. Mỗi đáp án sai mô phỏng một lỗi bé hay mắc, kèm câu nhắc ngắn. Giải thích đi từng bước.
6. Thêm bài giảng 3–6 bước vào `src/noi-dung/toan-lop-<lớp>.json`, `"trangThai": "cho-duyet"`. Mỗi bước có tiêu đề, chữ ngắn và hình nếu giúp hiểu nhanh hơn.
7. Bài mới chưa có trong `src/toan/index.ts` thì báo agent chính thêm vào.
8. In câu hỏi ra và đọc ít nhất 10 câu mỗi bài như một học sinh. Sửa câu gượng hoặc số liệu vô lý.

## Lỗi cần tránh

- Vượt phạm vi: T1-05 có nhớ, T2-05 dùng bảng 3, T3-10 nhân hai số có hai chữ số.
- Dùng `Math.random()` hoặc ngày giờ, làm cùng hạt giống ra câu khác.
- Tính số thập phân bằng số thực. Phải tính bằng số nguyên rồi đổi bằng `tp(n, soChuSo)`.
- Gợi ý hoặc hình vẽ để lộ đáp án. Câu đúng/sai lúc nào cũng đúng.
- Đáp án sai trùng đáp án đúng khi gặp số đặc biệt, như hình vuông cạnh 4 có chu vi và diện tích cùng là 16.
- Toán lời văn dưới 6 bối cảnh, sai từ chỉ loại, giá tiền không có thật.
- Viết `3.5`, `x`, `/` thay cho `3,5`, `×`, `:`. Phân số viết `{3/4}`, hỗn số `2{3/4}`, số cần tìm là `?`.
- Chạy lại `anh-chup/tach.mjs`: lệnh này ghi đè file trong `src/toan/`.

## Lệnh kiểm tra

```bash
npx tsc --noEmit
npm run xem-cau -- T3-10 30
npm run kiem-tra-toan
```

Đạt khi: không lỗi kiểu, đã đọc câu in ra, mỗi bài 500 câu và 0 lỗi. Nếu `kiem-tra-toan` chưa có, báo là chưa kiểm tra.
