# Phong cách giao diện (từ 26/12/2026)

Chủ dự án chọn kiểu vui, nhiều màu cho **toàn bộ web** (lấy cảm giác từ tienganhvui.com), thay kiểu phẳng ngày 24/12/2026.
Chỉ học bố cục và cảm giác. Không dùng tên, logo, chữ hay tranh của trang mẫu; mọi hình là SVG tự vẽ.

## Cảm giác
Vui, nhiều màu nhưng thoáng và dễ dùng. Nền ngoài nhạt, gần phẳng, chỉ có đồi mờ ở đáy, không lẫn với khối trong. Nội dung nằm trên các khối trắng bo tròn. Ô chọn nhiều màu có biểu tượng, nút dày bấm "lún" được.

## Màu

| Biến | Giá trị | Dùng cho |
|---|---|---|
| `--nen` | `#FBF7EC` | Nền trang, màu phẳng |
| `--the` | `#FFFEFA` | Thẻ, khung |
| `--muc` | `#16211D` | Chữ chính, ô đang chọn |
| `--chu-phu` | `#56605A` | Chữ phụ |
| `--la` | `#125C45` | Tiêu đề, nút chính |
| `--la-nhat` | `#DDEFE6` | Đã làm, đã đạt |
| `--vien` | `#D9DACF` | Viền mảnh của thẻ (trang trí) |
| `--vien-dam` | `#7C877F` | Viền ô nhập, nút (phải thấy rõ, tối thiểu 3:1) |
| `--cam` | `#F97B4F` | Một nút mời bấm nổi nhất mỗi màn, chữ `--muc` |
| `--vang` | `#FCF0C4` | Sao, thưởng |
| `--do` | `#B3372A` | Sai, cảnh báo |

Màu môn (nền phẳng của dải tiêu đề, mục đang mở; chữ luôn `--muc`): Toán `#A8D8FA`, Tiếng Việt `#FFD0B0`, Tiếng Anh `#D9CCF7`, TN & XH `#C4E8B8`, Khoa học `#B3E6DE`, Tin học và Công nghệ `#FBDF93`.

## Nền và khối
- Nền trang: trời rất nhạt chuyển sang kem, đồi và cây mờ ở đáy. Không đặt mây, cầu vồng, khinh khí cầu sau nội dung.
- Khối lớn: nền trắng, bo 28px, viền trắng ngà hoặc xanh rất nhạt, bóng mềm rộng.
- Thẻ trong khối: bo 20px, viền 2px màu nhạt cùng tông, bóng khối 4–6px ở đáy.
- Ô chủ đề, môn, công cụ, trò chơi: lưới ô pastel, mỗi nhóm một màu, biểu tượng lớn ở giữa, tên đậm bên dưới.
- Thẻ bài: phần trên là hình trong nền màu có nhãn viên thuốc; dưới là tên, mô tả ngắn, vài nhãn số liệu, nút rộng hết thẻ.
- Nút: bo 14–16px, cao từ 48px, chữ đậm, bóng khối ở đáy, bấm thì lún xuống. Chính: xanh ngọc `#12805F` hoặc xanh dương `#2563EB`, chữ trắng. Phụ: trắng viền nhạt.
- Thanh đầu trang: khối trắng nổi, bo 20px, menu trong một dải nền nhạt; điện thoại có menu đáy.

## Chữ
Be Vietnam Pro. Tên màn 40–64px đậm 700; tiêu đề khối 26–40px màu `--la`; đề bài từ 22px; chữ thường 17–18px; chữ phụ từ 15px. Chữ nhỏ in hoa chỉ dùng cho nhãn ngắn.

## Bố cục
- Máy tính: khung rộng gần hết màn hình, tối đa 1760px. Màn làm việc có cột phụ hai bên (danh sách, tiến độ), cột chính rộng nhất.
- Máy tính bảng: hai cột. Điện thoại: một cột, menu dưới đáy, không tràn ngang ở 360px.
- Nhiều khoảng thở. Không rải hình trang trí lặp lại.

## Bắt buộc
Tương phản chữ 4,5:1, viền ô nhập 3:1; đúng sai không chỉ báo bằng màu; vòng focus rõ; tôn trọng `prefers-reduced-motion`; vùng chạm từ 44px.
