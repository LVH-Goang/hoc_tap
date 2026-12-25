# Phong cách giao diện (từ 24/12/2026)

Chủ dự án chọn kiểu này cho **toàn bộ web**, thay kiểu khu vườn cũ (nền xanh trời chuyển màu, viền mực đậm, nút có bóng dày bên dưới).
Chỉ học bố cục và cảm giác từ ảnh mẫu. Không dùng tên, logo, chữ hay tranh của trang mẫu; mọi hình là SVG tự vẽ.

Ý "khu vườn" vẫn còn trong nội dung (cây lớn theo bài học, con vật, sao). Cái đổi là cách trình bày.

## Cảm giác
Sáng, ấm, thoáng, gọn như một cuốn sách bài tập đẹp. Màu phẳng, viền mảnh, chữ to rõ. Vui nhờ màu môn học và hình minh hoạ, không nhờ viền dày hay bóng đổ.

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

## Khối
- Thẻ: bo góc 24–28px, viền 1px `--vien`, không bóng hoặc bóng rất nhẹ. Đệm trong 24–40px trên máy tính, 16–20px trên điện thoại.
- Dải tiêu đề mỗi màn chính: rộng hết khung, bo 28px, màu môn; chữ nhỏ in hoa giãn cách, tên màn rất to, dòng phụ, hình SVG bên phải.
- Nút: hình viên thuốc, cao từ 48px. Chính: nền `--la`, chữ trắng. Phụ: nền thẻ, viền mảnh. Không viền mực dày, không bóng khối bên dưới.
- Chọn một trong nhiều: hàng nút viên thuốc, cái đang chọn nền `--muc` chữ trắng (hoặc `--la` trong thanh đầu trang).
- Ô số câu: tròn, viền mảnh; đang mở nền `--muc`; đã làm nền `--la-nhat` kèm dấu.
- Nhãn nhỏ: viên thuốc nền nhạt.
- Thanh đầu trang: dải trắng hết bề ngang, viền dưới 1px, dính khi cuộn; menu dạng viên thuốc.

## Chữ
Be Vietnam Pro. Tên màn 40–64px đậm 700; tiêu đề khối 26–40px màu `--la`; đề bài từ 22px; chữ thường 17–18px; chữ phụ từ 15px. Chữ nhỏ in hoa chỉ dùng cho nhãn ngắn.

## Bố cục
- Máy tính: khung rộng gần hết màn hình, tối đa 1760px. Màn làm việc có cột phụ hai bên (danh sách, tiến độ), cột chính rộng nhất.
- Máy tính bảng: hai cột. Điện thoại: một cột, menu dưới đáy, không tràn ngang ở 360px.
- Nhiều khoảng thở. Không rải hình trang trí lặp lại.

## Bắt buộc
Tương phản chữ 4,5:1, viền ô nhập 3:1; đúng sai không chỉ báo bằng màu; vòng focus rõ; tôn trọng `prefers-reduced-motion`; vùng chạm từ 44px.
