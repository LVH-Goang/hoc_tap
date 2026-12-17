# Hướng dẫn dùng web "Khu vườn của em"

Bản này là **chặng 1**: khung web và Toán lớp 1–5. Chưa có tài khoản, góc phụ huynh, Tiếng Việt, trò chơi hay thanh toán.

Mọi bài đang ở trạng thái **chờ duyệt**. Máy đã tính lại đáp án, nhưng chưa có giáo viên nào đọc. Nhờ giáo viên tiểu học xem trước khi cho nhiều bé dùng.

## 1. Mở web trên máy

Cần Node.js bản LTS. Mở thư mục này bằng VS Code, chọn **Terminal > New Terminal**, gõ lần lượt:

```bash
npm install
npm run dev
```

Giữ phím Ctrl và bấm vào địa chỉ hiện ra, thường là `http://localhost:5173`. Muốn tắt web, bấm Ctrl + C trong Terminal.

**Xem trên điện thoại** cùng Wi-Fi: gõ `npm run dev -- --host`, rồi mở địa chỉ ghi ở dòng `Network` trên điện thoại. Cách này chỉ để xem thử, chưa học được khi mất mạng.

## 2. Bé dùng thế nào

1. Chọn con vật và lớp. Biệt danh để trống cũng được, không cần tên thật.
2. Bấm **Bắt đầu học** trong vườn, xem bài giảng 3–6 bước.
3. Làm 10 câu. Sai lần đầu có gợi ý và được làm lại. Sai lần hai thì xem cách làm rồi làm một câu tương tự.
4. Xem kết quả. Đúng từ 8 câu trở lên ở hai ngày khác nhau thì cây nở hoa.

Câu sai được hẹn hỏi lại sau 1, 3, 7, 14 ngày: tới hẹn, mỗi lượt 10 câu có tối đa 2 câu ôn. Đang làm dở mà mở bài khác thì lượt cũ vẫn được giữ, mở lại bài đó là làm tiếp.

Nhiều bé dùng chung một máy được: bấm vào con vật ở góc trên để đổi bé.

**Dữ liệu học** chỉ nằm trong trình duyệt của máy đang dùng. Xoá dữ liệu trình duyệt hoặc dùng cửa sổ ẩn danh là mất tiến độ. Chặng 1 chưa có nút sao lưu. Trên iPhone, iPad, khi web đã lên mạng thì nên thêm vào màn hình chính (Chia sẻ > Thêm vào MH chính), vì Safari có thể tự xoá dữ liệu của web lâu ngày không mở.

**Lớp và biệt danh** chưa sửa được sau khi tạo, và chưa xoá được bé. Chọn nhầm lớp hoặc lên lớp mới thì bấm **Thêm bé**.

**Nút đọc to** chỉ hiện khi máy có sẵn giọng tiếng Việt. Web không dùng giọng trực tuyến, vì loại đó gửi chữ lên máy chủ của hãng khác. Nếu không thấy nút, thêm giọng tiếng Việt trong phần cài đặt ngôn ngữ hoặc giọng nói của máy rồi mở lại trình duyệt.

## 3. Sửa nội dung

| Muốn sửa | Mở file |
|---|---|
| Chữ, hình trong bài giảng | `src/noi-dung/toan-lop-1.json` đến `toan-lop-5.json` |
| Cách ra đề của một bài | `src/toan/`, mỗi mã bài một file, ví dụ `t3-10.ts` |
| Tên người trong đề | Danh sách `TEN` trong `src/toan/cong-cu.ts` |
| Màu, cỡ chữ | Đầu file `src/kieu-dang.css` |

Trong bài giảng, phân số viết `{3/4}`, hỗn số viết `2{3/4}`, xuống dòng viết `\n`.

Sửa xong, chạy:

```bash
npm run xem-cau -- T3-10 20
npm run kiem-tra-toan
npm test
npm run build
```

- Lệnh đầu in 20 câu của bài T3-10 để bạn đọc.
- Lệnh thứ hai ra 500 câu cho mỗi bài và tính lại đáp án bằng cách khác. Cột lỗi phải bằng 0.

Không rành code thì nói với Claude Code, ví dụ: "Bài T2-09, giá bút chì chưa hợp lý, sửa thành 3 000 đến 8 000 đồng".

## 4. Gửi giáo viên duyệt

1. In câu mẫu ra file: `npm run xem-cau -- T3-10 30 cau-T3-10.txt`. Ghi `T3` thay cho `T3-10` thì in cả lớp 3.
2. Cho giáo viên mở web để xem bài giảng, gửi kèm file câu mẫu.
3. Nhờ giáo viên xem: đúng kiến thức, đúng phạm vi lớp, câu chữ tự nhiên, số liệu hợp lý.
4. Bài giảng nào được duyệt thì đổi `"trangThai": "cho-duyet"` thành `"da-duyet"` trong file JSON. Câu hỏi của bài nào được duyệt thì thêm mã bài vào danh sách `DA_DUYET` trong `src/toan/cong-cu.ts`. Chỉ đổi khi giáo viên đã đồng ý.

Lệnh `npm run build:phat-hanh` liệt kê nội dung chưa duyệt và **dừng lại** nếu còn. Hiện lệnh này dừng là đúng.

Xuất file Excel cho giáo viên ghi chú sẽ có ở chặng 2.

## 5. Đưa lên mạng

Chưa làm ở chặng 1. Khi nội dung đã duyệt:

1. Chạy `npm run build:phat-hanh`. Web nằm trong thư mục `dist`.
2. Làm theo mục C16 của `TAI_LIEU_WEB_HOC_TAP.md`: đưa code lên GitHub dạng riêng tư, nối với Cloudflare, thư mục `dist`. Ô lệnh build ghi `npm run build:phat-hanh`, không ghi `npm run build`: nhờ vậy nội dung chưa duyệt không lên mạng được.
3. Mở link thử trên điện thoại, học một bài, bật chế độ máy bay rồi mở lại để thử học khi mất mạng.

Bạn tự tạo tài khoản và bấm đưa lên mạng. Học khi mất mạng chỉ chạy với địa chỉ `https://`.

## 6. Kiểm tra toàn bộ

| Lệnh | Kiểm tra gì |
|---|---|
| `npm run build` | Code không lỗi, đóng gói được |
| `npm test` | Chấm điểm, lịch ôn, lưu dữ liệu, máy kiểm tra Toán |
| `npm run kiem-tra-toan` | Đáp án và phạm vi của mọi bài, phép tính trong bài giảng |
| `npm run test:e2e` | Tự bấm thử trên trình duyệt. Lần đầu chạy `npm run cai-trinh-duyet` trước |

## 7. Khi gặp trục trặc

| Hiện tượng | Cách xử lý |
|---|---|
| `npm` không nhận ra | Cài Node.js bản LTS, mở lại VS Code |
| Sửa rồi mà web vẫn cũ | Đóng hết tab của web rồi mở lại. Bản đóng gói lưu sẵn để học khi mất mạng |
| Báo "Máy này chưa lưu được tiến độ" | Trình duyệt chặn lưu, hoặc máy hết bộ nhớ. Cửa sổ ẩn danh có thể không báo, nhưng đóng lại là mất |
| Không có nút đọc to | Máy chưa có giọng tiếng Việt, xem mục 2 |

## 8. Phần chưa kiểm tra được

- **Giáo viên chưa duyệt** câu hỏi và bài giảng.
- **Chưa có bé nào dùng thử.**
- Mới chạy thử bằng Chromium trên máy tính. Chưa thử trên iPhone, máy Android hay máy tính bảng thật.
- Chưa nghe thử giọng đọc tiếng Việt, và chưa thử với phần mềm đọc màn hình thật.
