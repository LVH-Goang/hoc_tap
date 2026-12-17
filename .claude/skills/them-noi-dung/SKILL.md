---
name: them-noi-dung
description: Soạn bài giảng, câu hỏi và bài đọc dạng JSON cho Tiếng Việt, Tiếng Anh và môn khác. Dùng khi được yêu cầu thêm bài có mã V, A, X, K, C hoặc sửa câu hỏi soạn sẵn. Bài Toán thì dùng them-bai-toan.
---

# Thêm nội dung soạn sẵn

## Các bước

1. Đọc trong `TAI_LIEU_WEB_HOC_TAP.md`: C4, C6, dòng của mã bài ở B2, B3 hoặc B4. Tiếng Anh đọc thêm C9c.
2. Xem số câu tối thiểu của chặng ở C10 và Phần A mục 4: chặng 2 và 5 là 12 câu, bài mẫu chặng 3 là 10 câu.
3. Xem kiểu dữ liệu thật trong `src/kieu.ts` và một file cùng loại trong `src/noi-dung/`. Đặt tên file mới theo mẫu `<môn>-lop-<lớp>.json`, ví dụ `tieng-viet-lop-2.json`.
4. Viết bài giảng 3–6 bước, rồi câu hỏi đủ ba mức độ. Mỗi câu có đáp án, giải thích từng bước và `"trangThai": "cho-duyet"`.
5. Đọc lại từng câu với vai bé, rồi với vai giáo viên cố tìm đáp án đúng thứ hai. Ghi lại câu đã sửa và câu còn nghi ngờ.
6. File mới chưa có trong `src/noi-dung/index.ts` thì báo agent chính thêm vào.
7. Chạy lệnh kiểm tra và xem `duyet-noi-dung.csv` có đủ câu mới.

## Lỗi cần tránh

- Hai đáp án cùng đúng, nhất là câu về từ đồng nghĩa, kiểu câu, ý chính.
- Đáp án đúng luôn dài nhất hoặc luôn ở cùng một vị trí.
- Câu hỏi đọc hiểu trả lời được mà không cần đọc bài.
- Chép hoặc phỏng theo sách, truyện, thơ, nhân vật có sẵn.
- Chính tả phụ thuộc giọng vùng miền mà không có ngữ cảnh để phân biệt.
- Bài đọc quá dài: lớp 1 khoảng 30–60 tiếng, lớp 5 không quá 250 tiếng.
- Chấm tự động bài viết văn V2-06, V3-06, V4-06, V5-06.
- Tiếng Anh: trộn kiểu Anh và Mỹ trong câu mẫu, bắt lớp 1–2 gõ chữ, dùng giọng Việt để đọc, hỏi địa chỉ thật, khuyên dùng thuốc.
- Tự đổi trạng thái sang `da-duyet`.

## Lệnh kiểm tra

```bash
npx tsc --noEmit
npm run kiem-tra-noi-dung
npm test
```

Đạt khi: đủ mã bài, đủ số câu, 0 lỗi cấu trúc, 0 câu trùng. Lệnh `kiem-tra-noi-dung` có từ chặng 2; chưa có thì báo là chưa kiểm tra. Máy chỉ kiểm tra cấu trúc, đúng kiến thức vẫn cần giáo viên duyệt.
