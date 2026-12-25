# Hướng dẫn dùng web "Khu vườn của em"

Bản này có khung web, Toán và Tiếng Việt lớp 1–5, Tiếng Anh lớp 1–5 (40 bài và 10 bài ôn, chờ duyệt), Tự nhiên và Xã hội (lớp 1–3), Khoa học (lớp 4–5), Tin học và Công nghệ (lớp 3–5), 10 trò chơi, Góc học, đề kiểm tra tự luyện, đồ trang trí vườn, góc phụ huynh, tài khoản và đồng bộ (mới chạy trên máy này, xem `HUONG_DAN_BACKEND.md`). Phần bán gói học đã làm nhưng đang tắt. Chưa có Lịch sử và Địa lí.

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
2. Trong vườn chọn môn (Tiếng Anh xem đoạn "Bài Tiếng Anh" bên dưới), bấm **Bắt đầu học**, xem bài giảng 3–6 bước. Bài viết văn (V2-06, V3-06, V4-06, V5-06) không chấm và không lưu bài viết: bé viết vào vở rồi cùng bố mẹ đánh dấu bảng tự kiểm tra; bài này vẫn có phần luyện câu.

   **Bài Tiếng Anh** có 5 bước: nghe và nhìn từ mới, chọn hình (luyện nhanh, không tính điểm), nghe mẫu câu, làm 10 câu, nói theo (bé tự chọn "Nói được" hoặc "Nghe lại"; web không ghi âm). Web đọc bằng giọng Tiếng Anh có sẵn trên máy. Máy không có giọng đó thì lượt làm không có câu nghe và Góc phụ huynh báo một dòng; bé nghe kém có thể bấm "Hiện chữ". Chưa có file thu giọng người; danh sách cần thu nằm ở `can-thu-am.csv` (tạo bằng `npm run kiem-tra-noi-dung`).
3. Làm 10 câu. Sai lần đầu có gợi ý và được làm lại. Sai lần hai thì xem cách làm rồi làm một câu tương tự.
4. Xem kết quả. Đúng từ 8 câu trở lên ở hai ngày khác nhau thì cây nở hoa.

Câu sai được hẹn hỏi lại sau 1, 3, 7 ngày, đúng đủ ba lần thì thôi: tới hẹn, mỗi lượt 10 câu có tối đa 2 câu ôn cùng môn. Đang làm dở mà mở bài khác thì lượt cũ vẫn được giữ, mở lại bài đó là làm tiếp.

Nhiều bé dùng chung một máy được: bấm vào con vật ở góc trên để mở Góc của em, rồi bấm Đổi bé.

**Dữ liệu học** khi chưa đăng nhập chỉ nằm trong trình duyệt của máy đang dùng. Xoá dữ liệu trình duyệt hoặc dùng cửa sổ ẩn danh là mất tiến độ. Trên iPhone, iPad, khi web đã lên mạng thì nên thêm vào màn hình chính (Chia sẻ > Thêm vào MH chính), vì Safari có thể tự xoá dữ liệu của web lâu ngày không mở.

**Góc của em:** bé bấm con vật của mình ở khu vườn để xem sao, số cây đã nở hoa, số câu làm hôm nay, huy hiệu, và đổi bé.

**Sửa hoặc xoá bé:** đổi lớp trong **Góc phụ huynh**. Sửa biệt danh, con vật ở bản nối tài khoản, trong **Phụ huynh > hồ sơ các bé**. Xoá bé hoặc xoá tiến độ của bé chưa thuộc tài khoản: **Phụ huynh > Sao lưu và xoá dữ liệu**. Đã xoá là mất hẳn.

**Góc phụ huynh:** bấm **Phụ huynh** ở màn chọn bé (máy chưa có bé thì nút nằm dưới màn tạo bé), gõ PIN 4 số. Lần đầu thì đặt PIN và ghi lại mã khôi phục. Quên PIN thì dùng mã; mất cả hai thì xin bỏ PIN và chờ 24 giờ. PIN chỉ để bé không vào nhầm; máy dùng chung thì nên đăng xuất sau khi dùng. Trong góc phụ huynh có nút **Quay lại** và **Trang chủ** ở trên cùng.

- **Báo cáo học tập:** 7 hoặc 30 ngày: phút học, số câu, bài vững, bài cần luyện, lỗi hay gặp. Phút chỉ tính lúc bé làm câu hỏi.
- **Số phút học mỗi ngày:** chọn 15, 30, 45, 60 phút, Không giới hạn, hoặc Tuỳ chỉnh (1 đến 1440); bấm nút chọn là lưu ngay. Hết giờ, bé làm xong câu đang làm rồi được nhắc nghỉ.
- **In phiếu bài tập:** chọn lớp, bài, số câu, bấm tạo rồi **In phiếu**, khổ A4, đáp án ở trang riêng. Muốn lưu PDF thì chọn "Lưu dưới dạng PDF" trong hộp in. Bài biểu đồ quạt (T5-13) và câu phải nhìn màu không in được.
- **Sao lưu:** tải file dữ liệu về; ở máy khác chọn file đó để nhập, dữ liệu được gộp, không ghi đè. File tối đa 50 triệu kí tự (khoảng 50 MB), có biệt danh và việc học của bé nên cất cẩn thận. Máy chưa có bé nào vẫn vào được để nhập file.
- **Báo câu sai** (cần đăng nhập): thấy câu nào chưa đúng thì bấm "Ba mẹ thấy câu này sai?" ở phần xem cách làm hoặc trong Sổ câu sai. Người soạn xem lại rồi sửa ở bản web sau.
- Bài có nhãn **Bản thử** chưa được giáo viên duyệt.

**Tài khoản** (chỉ bản nối tài khoản, xem `HUONG_DAN_BACKEND.md`): trong góc phụ huynh bấm đăng nhập hoặc đăng ký bằng tên và mật khẩu, giữ mã khôi phục web đưa, đồng ý lưu dữ liệu, rồi tạo hồ sơ bé hoặc chuyển bé đang học thử vào tài khoản. Trong **Tài khoản** có đồng bộ, tải dữ liệu, đăng xuất (máy dùng chung nên chọn xoá dữ liệu trên máy) và xoá toàn bộ.

**Nút đọc to** chỉ hiện khi máy có sẵn giọng tiếng Việt. Web không dùng giọng trực tuyến, vì loại đó gửi chữ lên máy chủ của hãng khác. Nếu không thấy nút, thêm giọng tiếng Việt trong phần cài đặt ngôn ngữ hoặc giọng nói của máy rồi mở lại trình duyệt.

### Trò chơi

Bấm **Trò chơi** ở thanh chính. Mỗi bé chỉ thấy trò hợp với lớp mình.

| Trò | Lớp | Cách chơi |
|---|---|---|
| Siêu thị mini | 1–3 | Bán cho 5 lượt khách: lấy đúng hàng trên kệ, rồi đặt tiền vào khay để trả đủ tiền hàng hoặc thối tiền thừa. Lớp 1 dùng xu, lớp 2 và 3 dùng đồng |
| Đua bảng nhân | 2–5 | Gõ kết quả 20 phép nhân, đua với ván hay nhất trước đó của chính bé. Lớp 2 chỉ bảng 2 và 5, lớp 3 trở lên bảng 2 đến 9. Có nút **Chơi không tính giờ** |
| Ghép phân số | 3–5 | 3 vòng, mỗi vòng 4 hình: chạm một hình rồi chạm thẻ phân số (lớp 5 có cả hỗn số) của hình đó |
| Săn chính tả | 1–5 | 10 câu, chạm vào cách viết đúng |
| Hái quả | 1–3 | 10 phép tính, hái quả mang đáp án đúng bỏ vào giỏ |
| Lật thẻ | 1–5 | Lật một thẻ phép tính (lưng lá) và một thẻ kết quả (lưng hoa) để tìm thành cặp. Lớp 1 có 4 cặp, lớp 3 có 8 cặp, các lớp khác 6 cặp |
| Đoàn tàu số | 1–5 | 5 chuyến: nối các toa theo thứ tự từ bé đến lớn hoặc từ lớn đến bé, rồi bấm **Cho tàu chạy** |
| Ong tìm hoa | 1–5 | 8 lượt so sánh hai bên, chạm bông hoa mang dấu lớn hơn, bé hơn hoặc bằng |
| Xếp câu | 1–5 | Chạm từng tiếng theo đúng thứ tự thành câu rồi bấm **Xong rồi**; 6 đến 8 câu tuỳ lớp. Lớp 1, 2 có nút nghe cả câu |
| Bắt chữ tiếng Anh | 3–5 | 10 câu: xem hình, chạm con bướm mang đúng từ trong 3 từ. Nút nghe chỉ hiện khi máy có sẵn giọng tiếng Anh |

Câu làm trong trò chơi cũng được tính vào sao, số câu trong ngày và lịch ôn. Hết số phút học trong ngày thì ván dừng sau câu đang làm.

### Góc học

Bấm **Góc học** ở thanh chính. Có 5 công cụ để bé tự nghịch và lối tắt xem **Huy hiệu**.

- **Đồng hồ:** xoay kim xem giờ; bấm **Đố em** để xoay kim đến giờ được hỏi. Lớp 1 chỉ giờ đúng, lớp 2 kim phút dừng ở số 12, 3, 6, lớp 3 trở lên từng phút.
- **Tia số:** chọn bước nhảy rồi nhảy tới, lùi lại trên tia số. Số lớn dần theo lớp, lớp 5 có số thập phân.
- **Bảng nhân:** xem bảng nhân, bảng chia bằng các hàng hoa; bấm **Che kết quả** để bé tự nhẩm. Lớp 1 không có công cụ này, lớp 2 chỉ bảng 2 và 5.
- **Bảng hình:** lớp 1, 2 nhận hình. Lớp 3 trở lên thêm xem góc (lớp 4, 5 đo bằng thước đo góc) và tính chu vi, diện tích trên giấy kẻ ô (lớp 5 thêm tam giác, hình thang, hình tròn).
- **Sổ tay:** tra công thức và từ ngữ theo lớp, gõ không dấu vẫn tìm được.

### Đề kiểm tra tự luyện

Bấm **Bài học** ở thanh chính, rồi bấm **Đề kiểm tra** ở đầu danh sách bài. Đây là đề máy ghép để bé luyện, **không phải đề chính thức** của trường.

1. Chọn môn Toán hoặc Tiếng Việt. Công tắc **Tính giờ** bật sẵn từ lớp 3, lớp 1 và 2 tắt sẵn.
2. Chọn đề: **giữa kì** (nửa đầu chương trình), **cuối kì** (cả năm) hoặc **theo chủ đề**. Đề tổng hợp 15 câu (lớp 1, 2) hoặc 20 câu (lớp 3–5); đề chủ đề 10 hoặc 15 câu. Thời gian khoảng một phút rưỡi mỗi câu.
3. Lúc làm không báo đúng sai, bé được quay lại sửa. Hết giờ có thể nộp hoặc làm tiếp không tính giờ.
4. Nộp bài rồi mới chữa từng câu, có đáp án và cách làm.

Câu đã trả lời được tính sao và lịch ôn; câu bỏ trống không ghi. Đề làm dở giữ được khi tải lại trang, nhưng **đóng tab là mất**. Mỗi lúc chỉ giữ một đề.

### Đổi sao lấy đồ trang trí vườn

Ở màn Vườn bấm **Đồ trang trí**. Bấm một món, rồi bấm **Đổi nhé?** lần nữa để đổi và bày ra.

| Loại | Món (số sao) | Bày cùng lúc |
|---|---|---|
| Chậu cây | Chậu gốm (20), Chậu chấm bi (30), Chậu ngôi sao (45) | 1 |
| Hàng rào | Rào gỗ (40), Rào trắng (60) | 1 |
| Bạn nhỏ | Bướm (15), Ốc sên (25), Bọ rùa (35), Nhím (50) | 3 |

Món đã đổi thì cất đi, bày lại thoải mái, không tốn thêm. Không có quà ngẫu nhiên, không dùng tiền thật. Số sao ở đầu trang là **số còn đổi được**; Góc của em ghi **tổng số sao bé đã kiếm**, đổi đồ không làm giảm số này.

## 3. Sửa nội dung

| Muốn sửa | Mở file |
|---|---|
| Chữ, hình trong bài giảng | `src/noi-dung/toan-lop-1.json` đến `toan-lop-5.json` |
| Cách ra đề của một bài | `src/toan/`, mỗi mã bài một file, ví dụ `t3-10.ts` |
| Bài giảng, bài đọc, câu hỏi Tiếng Việt | `src/noi-dung/tieng-viet-lop-1.json` đến `tieng-viet-lop-5.json` |
| Bài mẫu môn khác | `src/noi-dung/tieng-anh-lop-*.json`, `tu-nhien-xa-hoi-lop-*.json`, `khoa-hoc-lop-*.json`, `tin-hoc-lop-*.json` |
| Từ trong trò Săn chính tả, câu trong trò Xếp câu | `src/tro-choi/chinh-ta.json`, `src/tro-choi/xep-cau.json` |
| Từ trong trò Bắt chữ tiếng Anh | Danh sách `TU_BAT` trong `src/tro-choi/bat-chu-logic.ts` |
| Mục trong Sổ tay | `src/cong-cu/so-tay.json` |
| Tên người trong đề | Danh sách `TEN` trong `src/toan/cong-cu.ts` |
| Màu, cỡ chữ | Đầu file `src/kieu-dang.css` |

Trong bài giảng, phân số viết `{3/4}`, hỗn số viết `2{3/4}`, xuống dòng viết `\n`.

Sửa **Toán** xong, chạy:

```bash
npm run xem-cau -- T3-10 20
npm run kiem-tra-toan
npm test
npm run build
```

- Lệnh đầu in 20 câu của bài T3-10 để bạn đọc.
- Lệnh thứ hai ra 500 câu cho mỗi bài và tính lại đáp án bằng cách khác. Cột lỗi phải bằng 0.

Sửa Tiếng Việt hoặc môn khác thì chạy `npm run kiem-tra-noi-dung`, `npm test`, `npm run build`. Trong mỗi câu, dòng đầu của `giaiThich` là gợi ý hiện sau lần sai thứ nhất (không được lộ đáp án), dòng sau là lời giải.

**File thu giọng còn thiếu.** Bài V1-01 (chữ cái, dấu thanh) và V1-02 (ghép vần) không cho máy đọc, vì giọng máy dễ đọc sai âm và vần. Hiện chưa có file thu nào và web cũng chưa có phần phát file. Cần một người thu đúng các chữ cái, thanh, vần và tiếng xuất hiện trong hai bài này, rồi nhờ Claude Code thêm vào `public/am-thanh/V1-01/` và `public/am-thanh/V1-02/`.

Không rành code thì nói với Claude Code, ví dụ: "Bài T2-09, giá bút chì chưa hợp lý, sửa thành 3 000 đến 8 000 đồng".

## 4. Gửi giáo viên duyệt

**Toán:**

1. In câu mẫu ra file: `npm run xem-cau -- T3-10 30 cau-T3-10.txt`. Ghi `T3` thay cho `T3-10` thì in cả lớp 3.
2. Cho giáo viên mở web để xem bài giảng, gửi kèm file câu mẫu.
3. Nhờ giáo viên xem: đúng kiến thức, đúng phạm vi lớp, câu chữ tự nhiên, số liệu hợp lý.
4. Bài giảng nào được duyệt thì đổi `"trangThai": "cho-duyet"` thành `"da-duyet"` trong file JSON. Câu hỏi **Toán** của bài nào được duyệt thì thêm mã bài vào danh sách `DA_DUYET` trong `src/toan/cong-cu.ts`. Chỉ đổi khi giáo viên đã đồng ý.

Lệnh `npm run build:phat-hanh` liệt kê nội dung chưa duyệt và **dừng lại** nếu còn. Hiện lệnh này dừng là đúng.

**Tiếng Việt và môn khác:** `npm run kiem-tra-noi-dung` xuất file `duyet-noi-dung.csv` (mở bằng Excel), có cột ghi chú cho giáo viên. Mỗi lần chạy lại là ghi đè, nên chép file đã ghi chú ra chỗ khác trước. Câu nào được duyệt thì đổi `"trangThai"` của **đúng câu đó** thành `"da-duyet"` trong file JSON; bài giảng đổi riêng ở mục `bai`. Câu Tiếng Việt xem trong file CSV, không dùng `xem-cau`.

**Sổ tay và trò chơi:** nội dung tự viết ở Sổ tay, Săn chính tả, Xếp câu và Bắt chữ tiếng Anh cũng phải được duyệt (file nằm trong bảng ở mục 3); lệnh `npm run build:phat-hanh` liệt kê cả những mục này.

Sửa câu hay bài đã duyệt thì đổi lại `cho-duyet` (Toán: bỏ mã khỏi `DA_DUYET`) và gửi duyệt lại, không lệnh nào tự làm việc này. Đừng đổi `id` của câu Tiếng Việt, đổi thì lượt học cũ không trỏ đúng câu.

## 5. Đưa lên mạng

Chưa đưa lên mạng. Khi nội dung đã duyệt (cách dưới đây là bản không nối tài khoản; muốn có tài khoản thì xem `HUONG_DAN_BACKEND.md` mục 9).

Trước đó bảo đảm **không còn file `.env`** trỏ tới máy chủ trên máy này (đổi tên thành `.env.thu`), nếu không bản đóng gói sẽ nối về máy bạn và không dùng được trên mạng.

1. Chạy `npm run build:phat-hanh`. Web nằm trong thư mục `dist`.
2. Làm theo mục C16 của `TAI_LIEU_WEB_HOC_TAP.md`: đưa code lên GitHub dạng riêng tư, nối với Cloudflare, thư mục `dist`. Ô lệnh build ghi `npm run build:phat-hanh`, không ghi `npm run build`: nhờ vậy nội dung chưa duyệt không lên mạng được.
3. Mở link thử trên điện thoại, học một bài, bật chế độ máy bay rồi mở lại để thử học khi mất mạng.

Địa chỉ web không có dấu `#` (ví dụ `/vuon`), nên nơi đặt web phải trả về `index.html` cho mọi đường dẫn không phải file. Cloudflare Pages tự làm việc này; Workers Static Assets thì đặt `not_found_handling = "single-page-application"`. Web phải nằm ở gốc tên miền, không đặt trong thư mục con. Thử bằng cách mở thẳng `/vuon` và bấm tải lại.

Bạn tự tạo tài khoản và bấm đưa lên mạng. Học khi mất mạng chỉ chạy với địa chỉ `https://`.

## 6. Kiểm tra toàn bộ

| Lệnh | Kiểm tra gì |
|---|---|
| `npm run build` | Code không lỗi, đóng gói được |
| `npm test` | Chấm điểm, lịch ôn, lưu dữ liệu, đồng bộ, đăng nhập, máy kiểm tra Toán và Tiếng Việt |
| `npm run test:e2e-1b` | Tài khoản và đồng bộ trên trình duyệt (cần Docker) |
| `npx supabase test db` | Quyền và hàm trong cơ sở dữ liệu (cần Docker) |
| `npm run kiem-tra-khoa` | Không lọt khoá bí mật |
| `npm run kiem-tra-toan` | Đáp án và phạm vi của mọi bài, phép tính trong bài giảng |
| `npm run kiem-tra-noi-dung` | Cấu trúc câu Tiếng Việt và bài mẫu môn khác, đủ mã bài, trùng câu; xuất file cho giáo viên |
| `npm run test:e2e` | Tự bấm thử trên trình duyệt. Lần đầu chạy `npm run cai-trinh-duyet` trước |

## 7. Khi gặp trục trặc

| Hiện tượng | Cách xử lý |
|---|---|
| `npm` không nhận ra | Cài Node.js bản LTS, mở lại VS Code |
| Sửa rồi mà web vẫn cũ | Đóng hết tab của web rồi mở lại. Bản đóng gói lưu sẵn để học khi mất mạng |
| Báo "Máy này chưa lưu được tiến độ" | Trình duyệt chặn lưu, hoặc máy hết bộ nhớ. Cửa sổ ẩn danh có thể không báo, nhưng đóng lại là mất |
| Không có nút đọc to | Máy chưa có giọng tiếng Việt, xem mục 2. Bài V1-01, V1-02 cố ý không có nút này |

## 8. Phần chưa kiểm tra được

- **Giáo viên chưa duyệt** câu hỏi và bài giảng.
- **Chưa có bé nào dùng thử.**
- Phiếu bài tập mới xuất PDF trên Chromium, chưa in ra giấy, chưa thử in từ điện thoại.
- Tài khoản và đồng bộ mới thử trên máy này, chưa nối Supabase thật (xem `HUONG_DAN_BACKEND.md` mục 10).
- Mới chạy thử bằng Chromium trên máy tính. Chưa thử trên iPhone, máy Android hay máy tính bảng thật.
- Chưa nghe thử giọng đọc tiếng Việt và tiếng Anh, và chưa thử với phần mềm đọc màn hình thật.
