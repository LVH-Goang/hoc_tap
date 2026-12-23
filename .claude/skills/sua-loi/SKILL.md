---
name: sua-loi
description: Sửa một lỗi theo ba bước tách người - tái hiện bằng test, sửa, kiểm chứng. Dùng khi phan-bien hay người dùng báo lỗi, khi test hỏng, nhất là lỗi về dữ liệu của bé, đăng nhập, đồng bộ, phân quyền hoặc đáp án sai.
---

# Sửa lỗi

## Các bước

1. **Tái hiện.** Giao `kiem-thu` viết test cho đúng kịch bản lỗi. Test phải hỏng trên code hiện tại. Không tái hiện được thì ghi là chưa tái hiện, chưa sửa mò.
2. **Sửa.** Giao đúng agent giữ file (xem skill `chia-viec`). Đưa cho họ test đang hỏng. Họ không được sửa test.
3. **Kiểm chứng.** Test đó qua, rồi giao `chay-kiem-tra` chạy trọn bộ.
4. **Xem cùng họ.** Tìm chỗ khác có cùng kiểu sai (cùng hàm gọi, cùng sự kiện, tab khác, mất mạng, tải lại trang). Có thì quay lại bước 1.
5. Lỗi Nặng: giao `phan-bien` xem riêng phần đã sửa.

## Khi nào dừng

- Cùng một chỗ sửa 3 lần vẫn lòi lỗi mới: ngừng vá. Viết ra mọi trạng thái và sự kiện của phần đó thành bảng, rồi thiết kế lại hoặc hỏi người dùng.
- Cần người quyết định (sư phạm, quyền riêng tư, hành vi sản phẩm): ghi vào "Cần bạn quyết" trong `KE_HOACH_DEM.md`, chọn cách dễ đảo ngược.

## Test hỏng chập chờn

Đọc thông báo và ảnh trước khi kết luận "do máy chậm". Không tăng thời gian chờ, không thêm thử lại, không `skip`. Test sai thì nêu lý do rồi mới sửa.
