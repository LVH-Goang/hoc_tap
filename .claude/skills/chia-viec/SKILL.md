---
name: chia-viec
description: Chia một việc lớn cho nhiều agent làm song song, rồi ghép, kiểm tra và phản biện. Dùng khi việc đụng từ hai phần trở lên (giao diện, backend, test, Toán, nội dung), khi bắt đầu một chặng, hoặc khi được yêu cầu chia agent.
---

# Chia việc cho agent

Agent chính **điều phối**: chốt khung, giao, ghép, kết luận. Không tự sửa code thuộc phần của agent khác, trừ khi chỉ vài dòng và đã rõ nguyên nhân.

## Ai làm gì

| Việc | Agent |
|---|---|
| Màn hình, CSS, hình | `giao-dien` |
| Supabase, đồng bộ, đăng nhập (`src/luu-tru/dong-bo.ts`, `tai-khoan-supabase.ts`) | `backend` |
| Test, máy kiểm tra | `kiem-thu` |
| Toán | `toan` |
| Tiếng Việt, Tiếng Anh, môn khác | `noi-dung` |
| Chạy trọn bộ lệnh | `chay-kiem-tra` |
| Đọc và tìm lỗi | `phan-bien` |

## Các bước

1. Liệt kê việc nhỏ. Mỗi việc ghi: agent, file được sửa, việc nào phải xong trước.
2. Chốt phần dùng chung trước (`src/kieu.ts`, giao diện `src/luu-tru`, quy ước tên), `npx tsc --noEmit` sạch rồi mới giao.
3. Giao đợt đầu, **tối đa 6 agent**, trong cùng một tin nhắn để chúng chạy song song. Hai agent không sửa cùng file.
4. Trong lúc chờ: không làm lại việc đã giao, không sửa file đang giao.
5. Agent nào xong thì giao việc kế tiếp không phụ thuộc agent còn đang chạy.
6. Ghép xong, giao `chay-kiem-tra`. Chỉ một agent được chạy `build` hoặc e2e tại một lúc.
7. Giao `phan-bien`: đưa danh sách file và kết quả test, không đưa nhận xét của mình.
8. Có lỗi Nặng thì làm theo skill `sua-loi`, rồi quay lại bước 6.

## Mẫu lời giao

```
Dự án d:\hoc_tap (đọc CLAUDE.md).
Việc: <một câu, kèm mã bài hoặc tên màn hình>
Vì sao: <điều đang sai hoặc còn thiếu>
Được sửa: <danh sách file>
Đọc: <mục trong TAI_LIEU_WEB_HOC_TAP.md, file mẫu>
Đã biết, khỏi tìm lại: <...>
Xong khi: <lệnh phải chạy và kết quả đúng>
Đang có agent khác chạy: <không chạy build/e2e, nếu vậy>
```

## Tiết kiệm

- Việc vài file, một phần: tự làm, không giao. Mỗi agent tốn khoảng 100 000 token.
- Cần agent cũ làm tiếp thì nhắn `SendMessage`, không mở agent mới.
- Máy ít RAM: không chạy hai bộ e2e cùng lúc.
