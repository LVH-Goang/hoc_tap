---
name: kiem-tra-chang
description: Kiểm tra một chặng đã đủ điều kiện xong chưa, bằng cách chạy mọi lệnh, đối chiếu từng bằng chứng và nhờ phan-bien xem. Dùng trước khi báo xong chặng 1, 1B, 2, 3, 4, 5, 6, hoặc khi được hỏi còn thiếu gì.
---

# Kiểm tra một chặng

Agent chính chạy skill này, sau khi đã ghép phần của các agent.

## Các bước

1. Mở lệnh `/goal` của chặng ở Phần A mục 4 và dòng của chặng ở C10 trong `TAI_LIEU_WEB_HOC_TAP.md`. Chép các điều kiện (1), (2)... thành bảng.
2. Kiểm tra không còn agent nào đang sửa file.
3. Chạy toàn bộ lệnh kiểm tra bên dưới từ đầu. Đọc kết quả, không chỉ nhìn mã thoát.
4. Đối chiếu bảng mã bài in ra với mã ở Phần B, không thiếu mã nào.
5. Chụp lại ảnh sau lần sửa cuối, mở ra xem, chấm bảng C8b.
6. Rà danh sách test bắt buộc C11 và phần tự xem lại C12.
7. Chạy lại các test của chặng trước để chắc không hỏng gì.
8. Giao `phan-bien` xem: đưa danh sách file, ảnh và kết quả test, không kèm nhận xét của mình.
9. Sửa hết lỗi Nặng, chạy lại từ bước 3. Lỗi Vừa và Nhẹ chưa sửa thì ghi vào báo cáo.
10. Cập nhật mục "Hiện trạng" trong `CLAUDE.md`.

## Lệnh kiểm tra

| Lệnh | Chặng |
|---|---|
| `npm run build` | Mọi chặng |
| `npm test` | Mọi chặng |
| `npm run kiem-tra-toan` | Mọi chặng |
| `npm run test:e2e` | Mọi chặng |
| `npx supabase db reset` rồi `npx supabase test db` | Từ 1B |
| `npm run kiem-tra-noi-dung` | Từ 2 |

Chạy lần lượt, không chạy song song: `build` và `test:e2e` cùng ghi vào `dist`.

## Lỗi cần tránh

- Dùng kết quả cũ hoặc lời báo của agent thay cho lần chạy cuối.
- Sửa, bỏ qua hay xoá test để cho qua.
- Coi "không có test nào" hay test bị bỏ qua là đạt.
- `build:phat-hanh` dừng vì nội dung chưa duyệt là đúng ý muốn. Không đổi trạng thái để nó chạy qua.
- Ghi "đúng chuẩn chương trình" khi giáo viên chưa duyệt.
- Làm lấn sang chặng sau.

## Báo cáo

In bảng: điều kiện, đạt hoặc chưa, bằng chứng (kết quả lệnh hoặc tên ảnh). Sau đó nêu phần còn thiếu, phần chưa kiểm tra được và việc người dùng phải tự làm. Chỉ ghi "xong" khi mọi điều kiện đều đạt.
