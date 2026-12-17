# Kế hoạch làm qua đêm (bắt đầu 16/12/2026)

Người dùng đã đi ngủ và yêu cầu: tạo agent làm việc xuyên đêm, theo chức năng và tài liệu đã có trong dự án.
File này là nguồn sự thật về tiến độ. Mỗi lần được gọi lại: đọc file này, làm việc dở hoặc việc kế tiếp, rồi cập nhật.

## Thứ tự việc

| # | Việc | Điều kiện xong | Trạng thái |
|---|---|---|---|
| 1 | Chặng 1 | Lệnh `/goal` chặng 1 ở mục 4 của tài liệu | đang làm |
| 2 | Làm đẹp chặng 1 (tối đa 2 vòng) | Lệnh làm đẹp ở mục 4 | chưa |
| 3 | Chặng 1B | Lệnh chặng 1B; cần Docker đang chạy | chưa |
| 4 | Chặng 2 | Lệnh chặng 2 | chưa |
| 5 | Chặng 3 | Lệnh chặng 3 | chưa |
| 6 | Chặng 4 | Lệnh chặng 4 | chưa |
| 7 | Chặng 5 | Lệnh chặng 5 | chưa |
| 8 | Chặng 6 | Lệnh chặng 6; chỉ làm khi 1B đã xong | chưa |

Docker lúc 21:15 ngày 16/12 đang tắt. Tới việc 3 thì kiểm tra lại `docker version`; vẫn tắt thì ghi "bỏ qua: Docker tắt", làm tiếp việc 4 và không làm việc 8.

## Cách làm mỗi việc

1. Agent chính chốt khung và kiểu dữ liệu, rồi giao tối đa 3 agent cùng lúc theo bảng ở `CLAUDE.md`. Hai agent không sửa cùng một file.
2. Ghép lại, tự chạy toàn bộ lệnh kiểm tra, gồm cả những gì chặng trước đã qua.
3. `phan-bien` xem. Sửa hết lỗi nặng, chạy lại.
4. Lưu bản chụp mã nguồn vào `ban-luu/<tên việc>/` (bỏ `node_modules`, `dist`, `anh-chup`).
5. Cập nhật bảng trên và mục "Nhật ký".

## Không được làm, kể cả khi bị chặn

- Không đưa web lên mạng, không nối Supabase hay cổng thanh toán thật, không hỏi hay tạo key thật.
- Không đổi nội dung sang `da-duyet`.
- Không sửa hay xoá test chỉ để cho qua. Không sửa file ngoài thư mục này. Không commit git.
- Không cài phần mềm vào máy. Gói npm trong dự án thì được.
- Không chép sách, truyện, thơ, đề, tranh, file nghe có sẵn.

## Khi bị kẹt

- Một lỗi sửa 3 lần chưa được, hoặc cần người quyết định: ghi vào "Cần bạn quyết", chọn cách an toàn dễ đảo ngược, rồi làm việc khác không phụ thuộc.
- Một chặng chưa đủ điều kiện thì ghi đúng là chưa đủ, nêu phần thiếu. Không ghi "xong".

## Nhật ký

- 21:15: chặng 1: `tsc` sạch, `npm test` 182/182, kiểm tra Toán 30 500 câu 0 lỗi. Còn chạy toàn bộ test trình duyệt, chụp ảnh, chấm C8b, in `HUONG_DAN.md`.

## Cần bạn quyết

- Giáo viên: giới hạn lượt nhớ lớp 3 (kể cả nhân có số 0 ở giữa); bài hai xe ở T5-12; lời gợi ý bài lời văn lớp 1–2; cách viết lượt chia và ước lượng thương ở T4-03.
- Bạn: cho vài bé dùng thử chặng 1. Tài liệu khuyên làm việc này trước khi sang chặng sau.
