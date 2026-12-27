# WEB HỌC TẬP CHO HỌC SINH TIỂU HỌC (LỚP 1–5)

**Bắt đầu nhanh:** đọc mục 3 để cài đặt, rồi dán lệnh Chặng 1 ở mục 4.

Tài liệu gồm 3 phần:

- **Phần A:** dành cho bạn. Cách làm từng bước và cách kiếm tiền.
- **Phần B:** kiến thức từng khối lớp.
- **Phần C:** mô tả kỹ thuật để Claude Code tự làm web.

---

# PHẦN A: DÀNH CHO BẠN

## 1. Web này làm gì

Bé chọn lớp, học một bài ngắn, làm 10 câu, được chấm và giải thích ngay. Câu nào sai sẽ được ôn lại những ngày sau.

**Hai yêu cầu bắt buộc:** giao diện đẹp, hiện đại và có nhiều chức năng. Đẹp được kiểm tra ở mọi chặng. Chức năng đủ sau chặng 4, Tiếng Anh đủ sau chặng 5.

**Lời hứa với phụ huynh:** mỗi ngày 10 phút, biết con yếu phần nào và luyện đúng phần đó.

| Nhóm | Chức năng |
|---|---|
| Học bài | Bài giảng ngắn có hình, ví dụ từng bước, nút đọc to |
| Làm bài | Trắc nghiệm, điền số, đúng/sai, nối cặp, sắp xếp, chọn giờ trên đồng hồ |
| Chữa bài | Giải thích từng bước khi sai, cho làm lại câu tương tự |
| Ôn tập | Tự nhắc lại phần hay sai, kiểm tra cuối chủ đề |
| Động viên | Sao, huy hiệu, mục tiêu mỗi ngày. Không trừ điểm, không xếp hạng các bé |
| Phụ huynh | Xem thời gian học, phần mạnh, phần yếu, đặt giới hạn thời gian |
| In bài | Tạo phiếu bài tập để in ra giấy, có trang đáp án riêng |
| Trò chơi | Siêu thị mini, đua bảng nhân, ghép phân số, săn chính tả |
| Công cụ | Đồng hồ xoay, tia số, bảng nhân, thước hình học, sổ tay từ và công thức |
| Kiểm tra | Đề tổng hợp theo chủ đề, giữa kì, cuối kì để tự luyện |
| Khu vườn | Học vững một bài thì một cây nở hoa, đổi sao lấy đồ trang trí |

## 2. Làm theo 7 chặng

Đừng làm tất cả trong một lần. Mỗi chặng dùng một lệnh `/goal` riêng, xong và dùng thử rồi mới sang chặng sau.

| Chặng | Có gì | Vì sao |
|---|---|---|
| **1** | Khung web + **Toán lớp 1–5** | Máy tự ra đề và tự chấm chính xác được |
| **1B** | **Backend:** tài khoản phụ huynh, cơ sở dữ liệu, đồng bộ nhiều máy | Làm sớm để sau này lớn không phải đập đi |
| **2** | **Tiếng Việt lớp 1–5** | Phải soạn câu hỏi và có người duyệt |
| **3** | Góc phụ huynh, in phiếu, Tiếng Anh và môn khác bản mẫu | Thêm khi đã có bé dùng thật |
| **4** | Trò chơi, công cụ học, đề kiểm tra, trang trí khu vườn | Giữ bé quay lại khi phần học đã chắc |
| **5** | **Tiếng Anh đầy đủ lớp 1–5**, có nghe và nói theo | Môn phụ huynh quan tâm, cần giáo viên duyệt |
| **6** | Thanh toán, gói học, trang quản trị | Khi có ít nhất 5 phụ huynh đồng ý trả tiền |

Chặng 6 có thể làm trước chặng 5 nếu đã có người muốn trả tiền. Bé vẫn học thử được khi chưa có tài khoản.

Tự nhiên và Xã hội, Khoa học, Tin học và Công nghệ mới có bài mẫu. Lịch sử và Địa lí chưa làm. Chỉ soạn đủ khi có giáo viên cùng làm.

Giao diện đẹp được làm **ngay từ chặng 1**, không để cuối mới sửa.

## 3. Cài đặt

1. Cài **VS Code**: https://code.visualstudio.com
2. Cài **Node.js** bản LTS: https://nodejs.org
3. Cài **Claude Code**: https://code.claude.com/docs (cần bản 2.1.139 trở lên để có `/goal`)
4. Tạo thư mục trống `web-hoc-tap`, bỏ file này vào, mở thư mục bằng VS Code.
5. Mở **Terminal > New Terminal**, gõ `claude`, Enter.
6. Trước chặng 1B, cài **Docker Desktop**: https://www.docker.com/products/docker-desktop rồi mở lên. Docker giúp chạy thử backend trên máy bạn, chưa cần tài khoản hay trả phí.

## 4. Các lệnh để dán

### Chặng 1: khung web và Toán

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 1 theo Phần C, dùng kiến thức Toán ở Phần B. Không làm các chặng sau. Chỉ coi là xong khi trong cuộc trò chuyện có đủ bằng chứng: (1) "npm run build" chạy thành công; (2) "npm test" in ra không có test lỗi; (3) "npm run kiem-tra-toan" in bảng đủ mọi mã bài Toán ở Phần B, mỗi bài 500 câu, 0 lỗi; (4) "npm run test:e2e" qua hết, gồm luồng chọn lớp, học bài, làm 10 câu, xem kết quả; (5) đã chụp và xem màn hình lớp 1, lớp 3, lớp 5 ở cỡ 390px và 1280px, không tràn hay che chữ, và đã tự chấm giao diện theo bảng ở mục C8b, sửa mọi mục chưa đạt; (6) đã in HUONG_DAN.md. Không sửa hoặc xoá test chỉ để cho qua. Không sửa file ngoài thư mục này. Không đưa web lên mạng. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Chặng 1B: backend

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 1B theo mục C13, C13b và C15, giữ nguyên những gì chặng 1 đã chạy được. Chỉ dùng Supabase chạy trên máy này, không kết nối dự án thật trên mạng, không hỏi tôi key. Chỉ coi là xong khi có đủ bằng chứng: (1) "npm run build", "npm test" và "npm run test:e2e" đều qua; (2) "npx supabase db reset" tạo lại cơ sở dữ liệu từ đầu không lỗi; (3) "npx supabase test db" qua hết, gồm test phụ huynh A không đọc, sửa, xoá được dữ liệu nhà B ở mọi bảng; (4) test hai máy học lúc mất mạng rồi đồng bộ, không mất và không nhân đôi kết quả; (5) test chuyển tiến độ học thử vào tài khoản mới; (6) test xuất và xoá toàn bộ dữ liệu của một gia đình; (7) đã tìm trong thư mục dist và không có khoá bí mật nào; (8) đã chụp và xem đủ 10 màn hình 1B ở C13b, mỗi màn hình cả lúc bình thường và lúc lỗi; (9) đã in HUONG_DAN_BACKEND.md. Không sửa hoặc xoá test chỉ để cho qua. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Chặng 2: Tiếng Việt

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 2 theo Phần C, dùng kiến thức Tiếng Việt ở Phần B, giữ nguyên những gì chặng 1 đã chạy được. Chỉ coi là xong khi có đủ bằng chứng: (1) "npm run build", "npm test" và "npm run test:e2e" đều qua; (2) "npm run kiem-tra-noi-dung" in bảng đủ mọi mã bài Tiếng Việt ở Phần B, mỗi bài ít nhất 12 câu, 0 lỗi cấu trúc, 0 câu trùng; (3) đã đọc lại toàn bộ câu hỏi một lượt, liệt kê các câu đã sửa và các câu còn nghi ngờ; (4) đã xuất duyet-noi-dung.csv để giáo viên kiểm tra; (5) mọi câu mới có trạng thái "cho-duyet". Không chép sách giáo khoa, truyện hay thơ có sẵn. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Chặng 3: phụ huynh và môn khác

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 3 theo Phần C, giữ nguyên những gì đã chạy được. Chỉ coi là xong khi có đủ bằng chứng: (1) "npm run build", "npm test" và "npm run test:e2e" đều qua; (2) góc phụ huynh hiện đúng số liệu từ dữ liệu thử, có test chứng minh; (3) đã tạo một phiếu bài tập và trang đáp án khổ A4, chụp và xem bản in; (4) "npm run kiem-tra-noi-dung" có đủ các bài mẫu môn khác, 0 lỗi; (5) xuất, nhập và xoá dữ liệu học đều có test qua; (6) đã in HUONG_DAN.md mới. Không thêm thanh toán, quảng cáo hay công cụ theo dõi. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Chặng 4: trò chơi, công cụ, đề kiểm tra

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 4 theo mục C9b, giữ nguyên những gì đã chạy được. Chỉ coi là xong khi có đủ bằng chứng: (1) "npm run build", "npm test" và "npm run test:e2e" đều qua; (2) cả 4 trò chơi chơi được từ đầu đến hết bằng cảm ứng và bằng bàn phím, có test; (3) 5 công cụ học đều mở và dùng được; (4) tạo được đề kiểm tra cho cả 5 lớp, chấm đúng trong test; (5) đã chụp và xem từng trò chơi, công cụ, khu vườn ở 390px và 1280px, tự chấm theo bảng C8b và sửa mục chưa đạt; (6) đã in HUONG_DAN.md mới. Không thêm mua bán bằng tiền thật, quảng cáo hay xếp hạng. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Chặng 5: Tiếng Anh đầy đủ

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 5 theo mục B4 và C9c, giữ nguyên những gì đã chạy được. Chỉ coi là xong khi có đủ bằng chứng: (1) "npm run build", "npm test" và "npm run test:e2e" đều qua; (2) "npm run kiem-tra-noi-dung" in bảng đủ 40 bài và 10 bài ôn Tiếng Anh, mỗi bài ít nhất 12 câu, 0 lỗi, 0 câu trùng; (3) đã đọc lại toàn bộ câu Tiếng Anh, liệt kê câu đã sửa và câu còn nghi ngờ; (4) có test cho trường hợp máy không có giọng Tiếng Anh; (5) đã chụp và xem một bài của mỗi lớp ở 390px và 1280px, đạt bảng C8b; (6) đã xuất duyet-noi-dung.csv và mọi câu mới ở trạng thái "cho-duyet". Không chép sách, tranh hay file nghe có sẵn. Không ghi âm bé. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Chặng 6: thanh toán và quản trị

```text
/goal Đọc TAI_LIEU_WEB_HOC_TAP.md và làm xong CHẶNG 6 theo mục C13b, C14 và C15, giữ nguyên những gì đã chạy được. Chỉ dùng cổng thanh toán giả lập trên máy này, không kết nối cổng thật, không hỏi tôi key. Chỉ coi là xong khi có đủ bằng chứng: (1) "npm run build", "npm test", "npm run test:e2e" và "npx supabase test db" đều qua; (2) có test cho thông báo thanh toán sai chữ ký, sai số tiền, gửi lặp và đến trễ, không trường hợp nào mở gói sai; (3) có test người dùng không tự mở gói hay tự thành quản trị viên được; (4) có test hết hạn gói thì khoá nội dung trả phí nhưng giữ nguyên tiến độ của bé; (5) đã chụp và xem trang giá, trang thanh toán, trang quản trị; (6) đã in HUONG_DAN_BACKEND.md mới. Nút mua chỉ nằm trong góc phụ huynh. Dừng sau 50 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

### Lệnh làm đẹp: dán sau MỖI chặng

Trước khi dán, mở web xem và thay dòng trong ngoặc vuông bằng điều bạn chưa thích.

```text
/goal Làm đẹp giao diện theo mục C8b của TAI_LIEU_WEB_HOC_TAP.md, không đổi chức năng. Điều tôi chưa thích: [ví dụ: cây nhìn đơn điệu, nút nhỏ quá, trang chính trống]. Chỉ coi là xong khi có đủ bằng chứng: (1) đã chụp mọi màn hình hiện có ở 390px và 1280px, lưu vào anh-chup/truoc và mở ra xem; (2) đã liệt kê 10 điểm xấu nhất hoặc giống mẫu web có sẵn, gồm cả điều tôi nêu; (3) đã sửa hết, chụp lại vào anh-chup/sau và mở ra xem; (4) từng mục trong bảng tự chấm C8b đều ghi "đạt" kèm tên ảnh chứng minh; (5) "npm run build", "npm test" và "npm run test:e2e" đều qua. Dừng sau 20 lượt nếu chưa xong và báo rõ phần còn thiếu.
```

Nên làm 2–3 vòng. Nói cụ thể như "chữ đề bài nhỏ, hai nút sát nhau" hiệu quả hơn "làm đẹp hơn".

### Thứ tự chạy

1. Chặng 1 → làm đẹp → **cho vài bé dùng thử** → sửa
2. Chặng 1B → làm đẹp màn hình đăng nhập → chạy thử trên máy, chưa mở cho người ngoài
3. Chặng 2 → làm đẹp → gửi giáo viên duyệt
4. Chặng 3 → làm đẹp → cho phụ huynh dùng thử
5. Chặng 4 → làm đẹp → kiểm tra lại toàn bộ
6. Chặng 5 → làm đẹp → gửi giáo viên Tiếng Anh duyệt
7. Chặng 6 → làm đẹp → nhờ người rành bảo mật xem lại → mới thu tiền thật

Gõ `/goal` để xem tiến độ, `/goal clear` để dừng. Nếu hết lượt mà chưa xong, dán lại lệnh của chặng đó.

## 5. Việc chỉ người làm được

- [ ] **Nhờ giáo viên tiểu học duyệt nội dung**, nhất là Tiếng Việt. AI có thể ra câu có hai đáp án đúng hoặc giải thích sai.
- [ ] **Cho 3–5 bé dùng thử**, có phụ huynh ngồi cạnh. Xem bé kẹt ở đâu, đừng chỉ bài.
- [ ] **Tự soạn bài.** Không chụp, chép sách giáo khoa, sách bài tập, đề của nơi khác. Không ghi web là "chính thức" hay "được Bộ duyệt".
- [ ] **Hỏi người có chuyên môn pháp lý** trước khi mở tài khoản hoặc thu tiền. Tài liệu này không thay cho tư vấn pháp lý.

## 6. Dữ liệu của trẻ em

Luật Bảo vệ dữ liệu cá nhân (số 91/2025/QH15) có hiệu lực từ 01/01/2026 và có quy định riêng cho trẻ em. Nguyên tắc là **chỉ lưu thứ thật sự cần**:

- Học thử không cần tài khoản, tiến độ chỉ lưu trên máy của gia đình.
- Chỉ phụ huynh có tài khoản. Máy chủ lưu email phụ huynh, biệt danh, lớp và kết quả học của bé.
- Bé chỉ chọn biệt danh và hình con vật. Không hỏi tên thật, ngày sinh, trường, ảnh, số điện thoại.
- Không quảng cáo, không chat giữa người dùng, không công cụ theo dõi.
- Phụ huynh đồng ý rõ ràng trước khi đồng bộ, xem, tải về và xoá được dữ liệu.
- Máy chủ có thể đặt ở nước ngoài. Trước khi mở tài khoản cho người ngoài, hỏi người có chuyên môn về sự đồng ý của phụ huynh, hồ sơ đánh giá và chuyển dữ liệu ra nước ngoài.

## 7. Kiếm tiền

Người trả tiền là **phụ huynh**. Nút mua chỉ nằm trong góc phụ huynh, không mời bé mua. Không bán quảng cáo hay dữ liệu của bé.

### Các nguồn tiền, theo thứ tự nên làm

| Thứ tự | Nguồn | Giá thử (ước lượng) | Khi nào làm |
|---|---|---|---|
| 1 | Bộ phiếu bài tập in sẵn theo lớp | 29–49 nghìn/bộ | Sau chặng 3 và khi giáo viên đã duyệt |
| 2 | Gói gia đình theo tháng | 49–79 nghìn/tháng | Khi có ít nhất 5 phụ huynh đồng ý trả |
| 3 | Gói gia đình theo năm | 399–499 nghìn/năm | Sau khi gói tháng ổn định |
| 4 | Gói gia sư, lớp học thêm | Thoả thuận | Khi có người hỏi, cần thêm phần quản lý lớp |

### Miễn phí và trả phí

| | Miễn phí | Gói gia đình |
|---|---|---|
| Bài học | 3 bài mỗi môn ở từng lớp | Tất cả |
| Luyện tập | 1 lượt mỗi ngày | Không giới hạn, theo giờ phụ huynh đặt |
| Giải thích khi sai | Có | Có |
| Ôn phần yếu, báo cáo | Xem thử | Đầy đủ |
| Trò chơi, công cụ | Một phần | Tất cả |
| Phiếu in, đề kiểm tra | 1 bộ mẫu | Tất cả |

Trong thời gian dùng thử, mở hết miễn phí và **chưa khoá gì trong code**.

### Ước tính doanh thu với gói 59 nghìn/tháng

| Số gia đình trả tiền | Mỗi tháng |
|---|---|
| 20 | khoảng 1,2 triệu |
| 100 | 5,9 triệu |
| 500 | 29,5 triệu |

Chưa trừ thuế, phí thanh toán và quảng cáo. Giả sử cứ 100 nhà dùng thử có 3 nhà trả tiền, muốn có 100 nhà trả thì cần hơn 3.300 nhà dùng thử. Tỉ lệ thật phải đo, đây không phải cam kết.

### Lộ trình

| Giai đoạn | Việc chính |
|---|---|
| Sau chặng 1 | 20 bé dùng miễn phí, ghi lại chỗ bé kẹt |
| Trong chặng 2–3 | Sửa theo góp ý, giáo viên duyệt nội dung |
| Trong chặng 4 | Bán thử phiếu in đã duyệt, hỏi phụ huynh có trả tiền không và trả bao nhiêu |
| Khi có 5 phụ huynh đồng ý trả | Làm chặng 6: gói học và thanh toán |

**Mốc để quyết định:**

- Trong 20 bé, từ 8 bé trở lên quay lại ở tuần thứ hai: làm tiếp.
- Dưới 8 bé: hỏi phụ huynh và sửa, chưa thêm môn.
- Ít nhất 5 phụ huynh đồng ý trả tiền: làm thanh toán.

**Tìm người dùng:** nhóm phụ huynh theo lớp, gia sư, phiếu miễn phí có mã QR, video ngắn "con hay sai bài này".

---

# PHẦN B: KIẾN THỨC TỪNG KHỐI

**Căn cứ:** Chương trình giáo dục phổ thông 2018 (Thông tư 32/2018/TT-BGDĐT). Phần này tóm tắt và chia bài lại cho web, không phải văn bản chính thức.

**Cần theo dõi:**

- Từ năm học 2026–2027, tiểu học dùng thống nhất bộ sách "Kết nối tri thức với cuộc sống". Chỉ dùng để xếp thứ tự bài cho khớp trường, không chép nội dung.
- Thông tư 101/2026/TT-BGDĐT có hiệu lực từ 15/01/2027, đưa Tiếng Anh thành bắt buộc từ lớp 1 với trường chọn Tiếng Anh là Ngoại ngữ 1, có lộ trình cho trường chưa đủ điều kiện.
- Chương trình còn có thể sửa. Giáo viên cần đối chiếu bản mới trước khi phát hành.

## B1. Toán

### Lớp 1

| Mã | Bài | Phạm vi |
|---|---|---|
| T1-01 | Đếm, đọc, viết số | Đến 10, rồi đến 100 |
| T1-02 | Chục và đơn vị | Số có hai chữ số |
| T1-03 | So sánh, xếp thứ tự | Đến 100, nhóm không quá 4 số |
| T1-04 | Cộng, trừ trong phạm vi 10 | Có hình minh hoạ |
| T1-05 | Cộng, trừ trong phạm vi 100 | **Không nhớ** |
| T1-06 | Hình phẳng và khối | Vuông, tròn, tam giác, chữ nhật, khối lập phương, khối hộp chữ nhật |
| T1-07 | Độ dài | Xăng-ti-mét |
| T1-08 | Giờ và lịch | Giờ đúng, ngày trong tuần |
| T1-09 | Toán có lời văn | Một phép cộng hoặc trừ |

### Lớp 2

| Mã | Bài | Phạm vi |
|---|---|---|
| T2-01 | Số đến 1000 | Trăm, chục, đơn vị, tia số |
| T2-02 | So sánh, xếp thứ tự | Đến 1000 |
| T2-03 | Cộng, trừ có nhớ trong phạm vi 100 | Nhớ một lượt |
| T2-04 | Cộng, trừ trong phạm vi 1000 | Nhớ không quá một lượt |
| T2-05 | Bảng nhân 2 và 5 | Chỉ hai bảng này |
| T2-06 | Bảng chia 2 và 5 | Chia hết |
| T2-07 | Hình học | Điểm, đoạn thẳng, đường gấp khúc, tứ giác, khối trụ, khối cầu |
| T2-08 | Đơn vị đo | dm, m, km, kg, lít |
| T2-09 | Giờ, ngày và tiền | Kim phút chỉ số 3, số 6; tiền Việt Nam |
| T2-10 | Biểu đồ tranh và khả năng | Có thể, chắc chắn, không thể |
| T2-11 | Toán có lời văn | Một bước tính |

### Lớp 3

| Mã | Bài | Phạm vi |
|---|---|---|
| T3-01 | Số đến 100 000 | Đọc, viết, so sánh, làm tròn |
| T3-02 | Số La Mã | Đến 20 |
| T3-03 | Cộng, trừ | Đến 5 chữ số |
| T3-04 | Bảng nhân, bảng chia | Từ 2 đến 9 |
| T3-05 | Nhân với số có một chữ số | Kết quả không quá 100 000 |
| T3-06 | Chia cho số có một chữ số | Chia hết và có dư |
| T3-07 | Biểu thức | Không quá hai phép tính, có dấu ngoặc |
| T3-08 | Làm quen phân số | Một phần mấy, qua hình |
| T3-09 | Hình học | Góc vuông, trung điểm, tâm, bán kính, đường kính |
| T3-10 | Chu vi và diện tích | Hình chữ nhật, hình vuông; cm² |
| T3-11 | Đơn vị đo | mm, g, ml, độ C, phút, tháng và năm |
| T3-12 | Bảng số liệu và khả năng | Đọc bảng, tung đồng xu |
| T3-13 | Toán có lời văn | Không quá hai bước tính |

### Lớp 4

| Mã | Bài | Phạm vi |
|---|---|---|
| T4-01 | Số đến lớp triệu | Đọc, viết, so sánh, làm tròn, chẵn lẻ |
| T4-02 | Cộng, trừ số nhiều chữ số | Nhớ không quá ba lượt, không liên tiếp |
| T4-03 | Nhân, chia | Nhân, chia với số không quá hai chữ số |
| T4-04 | Tính chất phép tính, biểu thức chữ | Giao hoán, kết hợp, phân phối |
| T4-05 | Trung bình cộng | Của hai số trở lên |
| T4-06 | Tổng và hiệu | Tìm hai số |
| T4-07 | Phân số | Khái niệm, rút gọn, quy đồng, so sánh |
| T4-08 | Cộng, trừ phân số | Cùng mẫu, hoặc một mẫu chia hết cho mẫu kia |
| T4-09 | Nhân, chia phân số | Trường hợp đơn giản |
| T4-10 | Góc và đường thẳng | Nhọn, tù, bẹt; vuông góc, song song |
| T4-11 | Hình bình hành, hình thoi | Nhận biết đặc điểm |
| T4-12 | Đơn vị đo | Yến, tạ, tấn; mm², dm², m²; giây, thế kỉ |
| T4-13 | Biểu đồ cột | Đọc, nhận xét |
| T4-14 | Toán có lời văn | Hai đến ba bước tính |

### Lớp 5

| Mã | Bài | Phạm vi |
|---|---|---|
| T5-01 | Ôn phân số, hỗn số | Cộng, trừ bằng mẫu chung là tích hai mẫu |
| T5-02 | Số thập phân | Đọc, viết, so sánh, làm tròn |
| T5-03 | Cộng, trừ số thập phân | Đặt thẳng dấu phẩy |
| T5-04 | Nhân, chia số thập phân | Gồm nhân, chia với 10, 100, 1000 |
| T5-05 | Tỉ số, tổng–tỉ, hiệu–tỉ | Tìm hai số |
| T5-06 | Tỉ số phần trăm | Tìm tỉ số phần trăm, tìm giá trị phần trăm của một số |
| T5-07 | Tỉ lệ bản đồ | Trường hợp đơn giản |
| T5-08 | Diện tích | Tam giác, hình thang, hình tròn |
| T5-09 | Chu vi hình tròn | Dùng 3,14 |
| T5-10 | Hình hộp chữ nhật, hình lập phương | Diện tích xung quanh, toàn phần, thể tích |
| T5-11 | Đơn vị đo | km², ha; cm³, dm³, m³ |
| T5-12 | Vận tốc, quãng đường, thời gian | Chuyển động đều |
| T5-13 | Biểu đồ hình quạt | Đọc, nhận xét |
| T5-14 | Toán có lời văn | Không quá bốn bước tính |

## B2. Tiếng Việt

| Lớp | Tốc độ đọc tham khảo |
|---|---|
| 1 | 40–60 tiếng/phút, vào cuối năm |
| 2 | 60–70 tiếng/phút |
| 3 | 70–80 tiếng/phút |
| 4 | 80–90 tiếng/phút |
| 5 | 90–100 tiếng/phút |

Web chỉ dùng số này để chọn độ dài bài đọc. Không chấm tốc độ đọc của bé.

| Mã | Bài |
|---|---|
| **Lớp 1** | |
| V1-01 | Âm, chữ cái, thanh điệu |
| V1-02 | Ghép vần, đọc tiếng và từ |
| V1-03 | Chính tả c/k, g/gh, ng/ngh |
| V1-04 | Viết hoa đầu câu và tên riêng, dấu chấm, dấu chấm hỏi |
| V1-05 | Đọc hiểu đoạn rất ngắn |
| V1-06 | Chào hỏi, cảm ơn, xin lỗi |
| **Lớp 2** | |
| V2-01 | Bảng chữ cái, xếp thứ tự |
| V2-02 | Từ chỉ sự vật, hoạt động, đặc điểm |
| V2-03 | Dấu phẩy, dấu chấm than |
| V2-04 | Chính tả dễ lẫn |
| V2-05 | Đọc hiểu câu chuyện ngắn |
| V2-06 | Viết 4–5 câu: kể việc, tả đồ vật |
| **Lớp 3** | |
| V3-01 | Từ có nghĩa giống nhau, trái ngược nhau |
| V3-02 | Câu kể, câu hỏi, câu khiến, câu cảm |
| V3-03 | Dấu gạch ngang, ngoặc kép, hai chấm |
| V3-04 | Biện pháp so sánh |
| V3-05 | Đọc hiểu, tìm ý chính |
| V3-06 | Viết đoạn văn, thư, thông báo |
| **Lớp 4** | |
| V4-01 | Danh từ, động từ, tính từ |
| V4-02 | Chủ ngữ, vị ngữ, trạng ngữ |
| V4-03 | Biện pháp nhân hoá |
| V4-04 | Viết hoa tên cơ quan, tổ chức |
| V4-05 | Câu chủ đề, đọc hiểu |
| V4-06 | Bài văn 3 phần: kể, tả con vật, tả cây cối |
| **Lớp 5** | |
| V5-01 | Từ đồng nghĩa, từ đa nghĩa |
| V5-02 | Đại từ, kết từ |
| V5-03 | Câu đơn, câu ghép |
| V5-04 | Liên kết câu, điệp từ, điệp ngữ |
| V5-05 | Đọc hiểu, suy luận |
| V5-06 | Bài văn tả người, tả phong cảnh, nêu ý kiến |

Các bài viết văn (V2-06, V3-06, V4-06, V5-06) **không chấm tự động**. Web cho dàn ý, câu gợi ý và bảng tự kiểm tra để bé xem cùng phụ huynh.

## B2b. Phần mở rộng của Toán và Tiếng Việt (chủ dự án duyệt ngày 24/12/2026)

Đợt 26/12/2026 (chủ dự án yêu cầu thêm nhiều bài): thêm bài vào bảng dưới, nối sau bài cũ nên 3 bài học thử giữ nguyên. Tên bài và phạm vi do AI đề xuất, **giáo viên phải đối chiếu**.

Bù phần chương trình mà B1, B2 chưa có. Tên bài và phạm vi do AI đề xuất, **giáo viên phải đối chiếu lại với chương trình**. Mỗi bài Tiếng Việt ít nhất 20 câu.

| Mã | Bài | Phạm vi |
|---|---|---|
| T2-12 | Thu thập, kiểm đếm số liệu | Phân loại, đếm, ghi vào bảng; không quá 4 nhóm |
| T3-14 | Khối lập phương, khối hộp chữ nhật | Đếm đỉnh, cạnh, mặt; hình dạng của mặt |
| T4-15 | Tìm phân số của một số | Một phép nhân và một phép chia hết |
| T4-16 | Bài toán rút về đơn vị | Hai bước, chia hết |
| T4-17 | Số lần xuất hiện của một sự kiện | Đọc và lập bảng kết quả tung xúc xắc, đồng xu, bốc bóng |
| T5-15 | Hình khai triển, hình trụ | Lập phương, hộp chữ nhật, hình trụ; chỉ nhận biết |
| T5-16 | Máy tính cầm tay | Chọn đúng thứ tự phím, ước lượng để kiểm tra kết quả |
| T5-17 | Cộng, trừ, nhân, chia số đo thời gian | Hai đơn vị liền nhau; nhân, chia với số có một chữ số |
| T5-18 | Tỉ số mô tả số lần lặp lại của một sự kiện | Viết phân số so với tổng số lần thử |
| V1-07 | Vần có âm cuối | an, at, ang, ac, am, ap và vần tương tự |
| V1-08 | Vần có iê, uô, ươ | ia/iê, ua/uô, ưa/ươ |
| V1-09 | Từ về gia đình, trường học, con vật | Nhóm từ, chọn từ hợp hình ảnh trong câu |
| V1-10 | Xếp tiếng thành câu | Câu 3–7 tiếng |
| V1-11 | Hỏi và đáp: ai, gì, ở đâu | Câu hỏi về câu vừa đọc |
| V1-12 | Đọc bài thơ ngắn, truyện ngắn | 30–60 tiếng |
| V2-07 | Câu giới thiệu, nêu hoạt động, nêu đặc điểm | Nhận biết và đặt câu |
| V2-08 | Hỏi ai, làm gì, khi nào, ở đâu, thế nào | Đặt câu hỏi cho bộ phận in đậm |
| V2-09 | Từ về gia đình, trường học, nghề nghiệp | Mở rộng vốn từ |
| V2-10 | Viết hoa tên người, tên địa lí Việt Nam | |
| V2-11 | Đọc mục lục, thời khoá biểu, danh sách | |
| V2-12 | Viết tin nhắn, lời cảm ơn, lời xin lỗi | |
| V3-07 | Từ chỉ sự vật, hoạt động, đặc điểm | Trong câu và đoạn |
| V3-08 | Câu hỏi để làm gì, bằng gì, khi nào, ở đâu | |
| V3-09 | Viết tên riêng Việt Nam và nước ngoài | |
| V3-10 | Chính tả dễ lẫn | Có ngữ cảnh để phân biệt |
| V3-11 | Đọc thơ | Vần, hình ảnh, ý bài thơ |
| V3-12 | Từ về quê hương, thiên nhiên, nghề nghiệp | |
| V4-07 | Danh từ chung, danh từ riêng | |
| V4-08 | Dấu gạch ngang, ngoặc kép, ngoặc đơn | Công dụng |
| V4-09 | Các loại trạng ngữ | Thời gian, nơi chốn, nguyên nhân, mục đích, phương tiện |
| V4-10 | Nghĩa của từ, từ điển, thành ngữ | |
| V4-11 | Đọc hướng dẫn, thông báo, quảng cáo | |
| V4-12 | Viết thư, báo cáo, hướng dẫn | |
| V5-07 | Nghĩa gốc, nghĩa chuyển | |
| V5-08 | Cách nối các vế câu ghép | |
| V5-09 | Dấu gạch ngang, viết hoa thể hiện sự tôn trọng, tên nước ngoài | |
| V5-10 | Từ điển, thành ngữ, tục ngữ | |
| V5-11 | Đọc văn bản có số liệu, sơ đồ | |
| V5-12 | Viết báo cáo, chương trình hoạt động, giới thiệu | |
| T1-10 | Tách và gộp số | Trong phạm vi 10 |
| T1-11 | Cộng, trừ số tròn chục | Đến 90, tính nhẩm |
| T1-12 | Số liền trước, số liền sau, dãy số | Đến 100 |
| T2-13 | Số hạng, tổng, số bị trừ, số trừ, hiệu | Gọi tên thành phần và tính, phạm vi 100 |
| T2-14 | Tính nhẩm số tròn chục, tròn trăm | Phạm vi 1000 |
| T2-15 | Đếm thêm 2, 5, 10 | Tìm số còn thiếu trong dãy, không quá 1000 |
| T3-15 | Tìm thành phần chưa biết | Số hạng, số bị trừ, số trừ, thừa số, số bị chia, số chia; một bước, bảng nhân chia hoặc phạm vi 1000 |
| T3-16 | Gấp lên, giảm đi một số lần | Gồm số lớn gấp mấy lần số bé |
| T3-17 | Xem đồng hồ và tiền Việt Nam | Giờ đến từng phút; cộng, trừ tiền trong phạm vi 100 000 đồng |
| T4-18 | Nhân, chia nhẩm với 10, 100, 1000 | Số tự nhiên, chia hết |
| T4-19 | Làm tròn và ước lượng kết quả | Làm tròn đến hàng trăm nghìn rồi ước lượng tổng, hiệu |
| T4-20 | Phân số và phép chia số tự nhiên | Viết thương thành phân số, so sánh phân số với 1 |
| T5-19 | Nhân nhẩm, chia nhẩm với 0,1; 0,01; 0,001 | Số thập phân |
| T5-20 | Viết số đo dưới dạng số thập phân | Độ dài, khối lượng |
| T5-21 | Tìm thành phần chưa biết với số thập phân | Một bước tính |
| V1-13 | Vần có âm đệm | oa, oe, uy và vần tương tự |
| V1-14 | Chính tả s/x, ch/tr | Từ quen thuộc có ngữ cảnh |
| V1-15 | Từ chỉ hoạt động | Việc bé làm hằng ngày |
| V1-16 | Dấu kết thúc câu | Dấu chấm, chấm hỏi, chấm than ở câu rất ngắn |
| V1-17 | Đọc truyện ngắn và trả lời | 30–60 tiếng |
| V1-18 | Lời chào, lời xin phép, tự giới thiệu | Chọn lời hợp tình huống |
| V2-13 | Từ trái nghĩa | Cặp từ quen thuộc |
| V2-14 | Đặt câu và dấu cuối câu | Câu kể, câu hỏi |
| V2-15 | Chính tả l/n, s/x, r/d/gi | Có ngữ cảnh để phân biệt |
| V2-16 | Đọc thơ | Tiếng cùng vần, ý thơ |
| V2-17 | Đọc văn bản thông tin ngắn | Con vật, cây cối, đồ vật |
| V2-18 | Lời đề nghị, chúc mừng, an ủi | Chọn lời hợp tình huống |
| V3-13 | Dấu chấm và dấu phẩy | Ngắt câu, ngăn cách các bộ phận |
| V3-14 | Chính tả r/d/gi, s/x, ch/tr | Có ngữ cảnh |
| V3-15 | Từ về nhà trường, cộng đồng | Mở rộng vốn từ |
| V3-16 | Đọc văn bản thông tin | Tìm chi tiết, ý chính |
| V3-17 | Trình tự sự việc trong câu chuyện | Sắp xếp, kể lại |
| V3-18 | Câu khiến và lời đề nghị lịch sự | Đặt và chuyển câu |
| V4-13 | Động từ chỉ hoạt động, trạng thái | Trong câu và đoạn |
| V4-14 | Tính từ và mức độ của đặc điểm | rất, hơi, quá, từ láy |
| V4-15 | Từ về trung thực, nhân hậu, ước mơ | Mở rộng vốn từ, thành ngữ quen thuộc |
| V4-16 | Đọc thơ, cảm nhận hình ảnh | Biện pháp so sánh, nhân hoá trong thơ |
| V4-17 | Đọc truyện: nhân vật và chi tiết | Tính cách qua lời nói, việc làm |
| V4-18 | Câu và thành phần câu nâng cao | Mở rộng chủ ngữ, vị ngữ |
| V5-13 | So sánh và nhân hoá trong câu văn | Tác dụng |
| V5-14 | Từ về hoà bình, hữu nghị, môi trường | Mở rộng vốn từ |
| V5-15 | Ôn tập dấu câu | Công dụng các dấu đã học |
| V5-16 | Đọc thơ, cảm thụ | Hình ảnh, cảm xúc |
| V5-17 | Đọc truyện, rút ra ý nghĩa | Chủ đề, suy luận |
| V5-18 | Ôn quy tắc viết hoa | Tên người, địa lí, cơ quan, giải thưởng |

## B3. Môn khác (chặng 3, chỉ làm bài mẫu)

| Môn | Lớp | Chủ đề gợi ý |
|---|---|---|
| Tiếng Anh | 1–5 | Hai bài đầu của mỗi lớp ở mục B4 |
| Tự nhiên và Xã hội | 1–3 | Gia đình, trường học, thực vật, động vật, cơ thể, Trái Đất |
| Khoa học | 4–5 | Chất, năng lượng, thực vật và động vật, con người và sức khoẻ, môi trường |
| Lịch sử và Địa lí | 4–5 | Chỉ làm khi có giáo viên soạn và duyệt |
| Tin học và Công nghệ | 3–5 | Bộ phận máy tính, gõ phím, an toàn trên mạng |

Mỗi môn, trừ Lịch sử và Địa lí, làm **2 bài mẫu cho mỗi lớp có học**. Tiếng Anh dùng mã ở B4; môn khác theo dạng `X2-01`, `K4-01`, `C5-01`.

---

## B3b. Phần mở rộng của môn khác (chủ dự án duyệt ngày 24/12/2026)

Đợt 26/12/2026 (chủ dự án yêu cầu thêm nhiều bài): thêm bài vào bảng dưới, nối sau bài cũ nên 3 bài học thử giữ nguyên. Tên bài và phạm vi do AI đề xuất, **giáo viên phải đối chiếu**.

Bù cho hai bài mẫu của B3. Tên bài và phạm vi do AI đề xuất, **giáo viên phải đối chiếu lại với chương trình**. Mỗi bài ít nhất 16 câu. Chỉ dùng kiến thức chắc chắn đúng, không số liệu dễ đổi theo năm. Bài về an toàn không được dạy bé tự làm việc nguy hiểm.

| Mã | Bài | Phạm vi |
|---|---|---|
| X1-03 | Trường học và lớp học | Người trong trường, đồ dùng học tập, giữ lớp sạch |
| X1-04 | Nơi em sống và đi bộ an toàn | Nơi công cộng quen thuộc, đèn tín hiệu, đi bộ bên phải, sang đường cùng người lớn |
| X1-05 | Cây xung quanh em | Rễ, thân, lá, hoa, quả; cây ăn quả, rau, cây bóng mát |
| X1-06 | Con vật xung quanh em | Đầu, mình, cơ quan di chuyển; vật nuôi; an toàn khi gặp con vật |
| X1-07 | Ăn uống, vệ sinh và vận động | Ăn đủ bữa, rửa tay, đánh răng, nghỉ ngơi |
| X1-08 | Bầu trời và thời tiết | Ban ngày, ban đêm; nắng, mưa, nóng, lạnh; mặc hợp thời tiết |
| X2-03 | Các thế hệ và nghề nghiệp trong gia đình | Hai, ba thế hệ; việc của một số nghề |
| X2-04 | Phòng ngộ độc ở nhà | Thức ăn ôi thiu, thuốc, hoá chất; báo người lớn |
| X2-05 | Mua bán hàng hoá và giao thông | Chọn hàng, bốn loại đường giao thông, một số biển báo |
| X2-06 | Cơ quan vận động | Xương, khớp, cơ; tư thế đúng |
| X2-07 | Cơ quan hô hấp và cơ quan bài tiết nước tiểu | Tên bộ phận chính, cách giữ gìn |
| X2-08 | Các mùa và thiên tai | Bốn mùa, mùa mưa, mùa khô; bão, lũ, hạn hán; giữ an toàn |
| X3-03 | Họ nội, họ ngoại | Cách xưng hô, ngày kỉ niệm của gia đình |
| X3-04 | Phòng cháy khi ở nhà | Nguyên nhân, thoát ra ngoài, gọi 114 |
| X3-05 | Hoạt động sản xuất | Nông nghiệp, công nghiệp, thủ công; tiêu dùng tiết kiệm |
| X3-06 | Động vật: các bộ phận và lợi ích | Lông vũ, vảy, vỏ cứng; dùng động vật hợp lí |
| X3-07 | Cơ quan tiêu hoá | Đường đi của thức ăn, cách giữ gìn |
| X3-08 | Cơ quan tuần hoàn và cơ quan thần kinh | Tim, mạch máu; não, tuỷ sống; ngủ đủ, tránh chất có hại |
| X3-09 | Bề mặt Trái Đất | Lục địa, đại dương, đới khí hậu; núi, đồi, đồng bằng, cao nguyên |
| K4-03 | Không khí và gió | Tính chất, thành phần chính, sự cháy cần ô-xi, gió, bão |
| K4-04 | Ánh sáng và bóng của vật | Vật phát sáng, vật cho ánh sáng truyền qua, bảo vệ mắt |
| K4-05 | Âm thanh | Vật rung phát ra âm thanh, âm truyền qua chất rắn, lỏng, khí; chống ồn |
| K4-06 | Nhiệt độ và truyền nhiệt | Nhiệt kế, vật dẫn nhiệt tốt và kém |
| K4-07 | Động vật cần gì để sống | Thức ăn, nước, không khí, ánh sáng; chăm sóc vật nuôi |
| K4-08 | Nấm | Nấm ăn, nấm men, nấm mốc, nấm độc; không tự hái nấm |
| K4-09 | Dinh dưỡng và phòng đuối nước | Bốn nhóm chất, ăn cân bằng, an toàn thực phẩm, đuối nước |
| K4-10 | Chuỗi thức ăn | Chuỗi ngắn, vai trò của thực vật, giữ cân bằng |
| K5-03 | Đất và bảo vệ đất | Thành phần của đất, xói mòn, ô nhiễm |
| K5-04 | Sự biến đổi của chất | Ba trạng thái; biến đổi có hoặc không tạo ra chất mới |
| K5-05 | Năng lượng quanh em | Chất đốt, mặt trời, gió, nước chảy; tiết kiệm |
| K5-06 | Sinh sản của thực vật có hoa | Nhị, nhuỵ, thụ phấn, hạt; cây con từ thân, lá, rễ |
| K5-07 | Sinh sản và lớn lên của động vật | Đẻ trứng, đẻ con; vòng đời bướm, ếch |
| K5-08 | Vi khuẩn | Có ích, có hại, phòng bệnh tả và sâu răng |
| K5-09 | Các giai đoạn phát triển của con người | Tên các giai đoạn, chăm sóc sức khoẻ, quyền được an toàn |
| K5-10 | Con người và môi trường | Vai trò của môi trường, việc bảo vệ |
| C3-03 | Thông tin và quyết định | Ba dạng thông tin; thông tin giúp quyết định |
| C3-04 | Sắp xếp tệp và thư mục | Phân loại, sơ đồ hình cây, tìm nhanh |
| C3-05 | Xem tin và giải trí trên Internet | Nội dung phù hợp, có người lớn, thời gian hợp lí |
| C3-06 | Làm việc theo từng bước | Chia việc thành bước, "nếu... thì..." |
| C3-07 | Đèn học và quạt điện | Bộ phận chính, dùng an toàn |
| C3-08 | Máy thu thanh và máy thu hình | Đài phát và máy thu, chọn kênh, ngồi xem đúng cách |
| C4-03 | Phần cứng và phần mềm | Phân biệt, thao tác không đúng gây hại |
| C4-04 | Tìm thông tin trên Internet | Từ khoá, chọn kết quả phù hợp |
| C4-05 | Làm việc với tệp và thư mục | Tạo, đổi tên, sao chép, di chuyển, xoá |
| C4-06 | Soạn thảo và trình chiếu | Gõ, chèn ảnh, lưu; bố trí trang trình chiếu |
| C4-07 | Bản quyền phần mềm | Phần mềm miễn phí và không miễn phí, chỉ dùng khi được phép |
| C4-08 | Lập trình trực quan | Nhân vật, lệnh, chạy theo thứ tự, sự kiện |
| C4-09 | Hoa và cây cảnh | Lợi ích, chậu, đất, gieo hạt, chăm sóc |
| C5-03 | Tìm và chọn thông tin để giải quyết vấn đề | So sánh nguồn, chọn thông tin cần |
| C5-04 | Trình bày văn bản và sản phẩm số | Định dạng chữ, chèn hình, chỉnh vị trí |
| C5-05 | Ba cấu trúc điều khiển | Tuần tự, lặp, rẽ nhánh |
| C5-06 | Biến và chương trình đơn giản | Biến giữ giá trị, đọc chương trình ngắn bằng lời |
| C5-07 | Công nghệ và sáng chế | Vai trò, mặt trái, nhà sáng chế chỉ nêu việc chắc chắn đúng |
| C5-08 | Điện thoại và tủ lạnh | Biểu tượng thường gặp, số khẩn cấp 113, 114, 115, sắp xếp thực phẩm |
| X1-09 | Ngôi nhà của em | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X1-10 | Đồ dùng trong nhà và cách dùng an toàn | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X1-11 | Ngày Tết và hoạt động ở nơi em sống | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X1-12 | Chăm sóc cây và vật nuôi | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X1-13 | Giữ an toàn cho cơ thể | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X1-14 | Hoạt động ở trường và giữ an toàn khi chơi | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X2-09 | Giữ sạch nhà ở | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X2-10 | Hoạt động và sự kiện ở trường | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X2-11 | Bảo vệ môi trường sống của cây, con vật | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X2-12 | An toàn khi đi trên các phương tiện | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X2-13 | Nghỉ ngơi, vui chơi có lợi cho sức khoẻ | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X2-14 | Đồ dùng và tiêu dùng tiết kiệm trong gia đình | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X3-10 | Truyền thống trường em | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X3-11 | Di tích, cảnh đẹp quê hương | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X3-12 | Sử dụng hợp lí thực vật | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X3-13 | Phòng tránh một số bệnh thường gặp | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X3-14 | Mặt Trời, Trái Đất, Mặt Trăng | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| X3-15 | An toàn khi đến nơi công cộng | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K4-11 | Vai trò của nước và làm sạch nước | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K4-12 | Ô nhiễm và bảo vệ không khí | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K4-13 | Vai trò của ánh sáng và bảo vệ mắt khi học | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K4-14 | Vai trò của chất dinh dưỡng và một số bệnh do ăn uống | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K4-15 | Thực phẩm an toàn | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K4-16 | Chăm sóc cây trồng và vật nuôi | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K5-11 | Tách muối, tách cát khỏi hỗn hợp | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K5-12 | Sử dụng điện an toàn và tiết kiệm | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K5-13 | Chăm sóc sức khoẻ tuổi dậy thì | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K5-14 | Phòng tránh bị xâm hại | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K5-15 | Tài nguyên thiên nhiên | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| K5-16 | Sinh vật và môi trường sống | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C3-09 | Sử dụng chuột máy tính | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C3-10 | Bảo vệ thông tin cá nhân | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C3-11 | Trang trình chiếu đầu tiên | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C3-12 | Giữ gìn máy tính và phòng máy | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C3-13 | Làm đồ dùng học tập: dụng cụ và an toàn | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C3-14 | Nhiệm vụ lớn chia thành việc nhỏ | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C4-10 | Sắp xếp thông tin để dễ tìm | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C4-11 | Luyện gõ mười ngón | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C4-12 | Vẽ và ghép hình trên máy | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C4-13 | Trình chiếu có ảnh và chuyển trang | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C4-14 | Lặp lại và sự kiện trong chương trình | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C4-15 | Đồ chơi dân gian và lắp ghép mô hình | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C5-09 | Cây thư mục và tìm tệp | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C5-10 | Hợp tác và trao đổi qua mạng | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C5-11 | Tôn trọng bản quyền nội dung số | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C5-12 | Chương trình có lặp và rẽ nhánh | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C5-13 | Nhà sáng chế và quy trình thiết kế | Đúng chương trình của lớp, kiến thức chắc chắn đúng |
| C5-14 | Mô hình dùng năng lượng gió, mặt trời | Đúng chương trình của lớp, kiến thức chắc chắn đúng |

---

## B4. Tiếng Anh (chặng 5)

Đợt 26/12/2026 (chủ dự án yêu cầu thêm nhiều bài): thêm bài vào bảng dưới, nối sau bài cũ nên 3 bài học thử giữ nguyên. Tên bài và phạm vi do AI đề xuất, **giáo viên phải đối chiếu**.

Chủ đề và mẫu câu tự sắp xếp cho web, để giáo viên đối chiếu với chương trình và sách hiện hành. Không chép bài, tranh, nhân vật hay file nghe của sách Global Success.

### Lớp 1

| Mã | Chủ đề | Nội dung | Mẫu câu |
|---|---|---|---|
| A1-01 | Hello | Chào, tạm biệt, nói tên | Hello. I'm ... |
| A1-02 | Colours | 6 màu cơ bản | It's red. |
| A1-03 | Numbers 1–10 | Đếm đồ vật | Three apples. |
| A1-04 | My family | Bố, mẹ, anh chị em | This is my mum. |
| A1-05 | Animals | Con vật quen thuộc | It's a cat. |
| A1-06 | School things | Đồ dùng học tập | a book, a pen |
| A1-07 | Toys | Đồ chơi | I have a ball. |
| A1-08 | Food | Món ăn, đồ uống | I like milk. |
| A1-09 | My body | Bộ phận cơ thể | This is my nose. |
| A1-10 | Actions | Hành động | I can run. |
| A1-11 | Weather | Thời tiết | It's sunny. |
| A1-12 | Fruit | Trái cây | It's a banana. |

### Lớp 2

| Mã | Chủ đề | Nội dung | Mẫu câu |
|---|---|---|---|
| A2-01 | My body | Bộ phận cơ thể | This is my nose. |
| A2-02 | Clothes | Quần áo | a blue hat |
| A2-03 | Numbers 1–20 | Đếm, nói tuổi | I'm seven. |
| A2-04 | At home | Phòng và đồ vật | a bed, a door |
| A2-05 | On the farm | Con vật nông trại | I can see a cow. |
| A2-06 | Fruit | Trái cây | Do you like bananas? |
| A2-07 | Actions | Hành động | I can run. |
| A2-08 | Weather | Nắng, mưa, nóng, lạnh | It's sunny. |
| A2-09 | My family | Người thân | This is my grandma. |
| A2-10 | Toys and school things | Đồ chơi, đồ dùng | I have a kite. |
| A2-11 | Food and drinks | Món ăn, đồ uống | I like rice. |
| A2-12 | Animals | Con vật | I can see a monkey. |

### Lớp 3

| Mã | Chủ đề | Nội dung | Mẫu câu |
|---|---|---|---|
| A3-01 | Greetings and names | Hỏi tên, hỏi thăm | What's your name? How are you? |
| A3-02 | My friends | Giới thiệu bạn | This is Nam. He's my friend. |
| A3-03 | My school | Phòng học, đồ dùng | Is this your pen? |
| A3-04 | Break time | Trò chơi giờ ra chơi | I play chess at break time. |
| A3-05 | Family and age | Người thân, tuổi | How old is she? She's nine. |
| A3-06 | My house | Phòng, vị trí in, on | Where's the lamp? It's on the desk. |
| A3-07 | Food and drinks | Mời, trả lời | Would you like some juice? |
| A3-08 | Pets and toys | Số lượng, sở hữu | I have two dogs. |
| A3-09 | Colours and clothes | Màu và quần áo | My hat is red. |
| A3-10 | Body and actions | Cơ thể, hành động | I can swim. |
| A3-11 | Weather today | Thời tiết, hoạt động | It's rainy today. |
| A3-12 | Counting things | Đếm đồ vật | How many books are there? |

### Lớp 4

| Mã | Chủ đề | Nội dung | Mẫu câu |
|---|---|---|---|
| A4-01 | Where I'm from | Quốc gia, quê quán | Where are you from? I'm from Viet Nam. |
| A4-02 | Time and routines | Giờ, việc hằng ngày | I get up at six o'clock. |
| A4-03 | Days and subjects | Thứ, môn học | We have English on Monday. |
| A4-04 | Abilities | Can, can't | Can you swim? Yes, I can. |
| A4-05 | Birthdays | Tháng | My birthday is in May. |
| A4-06 | Jobs and appearance | Nghề, ngoại hình | What does he do? He's a farmer. |
| A4-07 | Places and directions | Nơi chốn, chỉ đường | Turn left. Go straight. |
| A4-08 | What are you doing? | Hiện tại tiếp diễn | I'm reading a book. |
| A4-09 | Shopping | Mua đồ, giá tiền | How much is it? |
| A4-10 | Helping at home | Việc nhà | I often wash the dishes. |
| A4-11 | Sports and hobbies | Thể thao, sở thích | I like playing football. |
| A4-12 | Holidays | Ngày nghỉ, hoạt động | Where do you go on holiday? |

### Lớp 5

| Mã | Chủ đề | Nội dung | Mẫu câu |
|---|---|---|---|
| A5-01 | All about me | Sở thích, địa chỉ | What do you do in your free time? |
| A5-02 | Future jobs | Ước mơ nghề nghiệp | I'd like to be a teacher. |
| A5-03 | Daily habits | Trạng từ tần suất | She always gets up early. |
| A5-04 | Last weekend | Quá khứ đơn cơ bản | We visited our grandparents. |
| A5-05 | Health | Triệu chứng thường gặp, lời khuyên | You should have a rest. |
| A5-06 | Travel and transport | Phương tiện | How can we get there? By bus. |
| A5-07 | Seasons and weather | Bốn mùa | What's the weather like in winter? |
| A5-08 | Plans | Dự định | I'm going to visit Ha Noi. |
| A5-09 | School activities | Hoạt động ở trường | What did you do at school? |
| A5-10 | My hometown | Quê hương | There is a river near my house. |
| A5-11 | Books and stories | Đọc sách | What are you reading? |
| A5-12 | Then and now | Trước và nay | He was small. Now he is tall. |

**Mức độ theo lớp:**

- **Lớp 1–2:** nghe, nhìn hình, nói theo. Mỗi bài 5–6 từ. Không bắt gõ chữ, không giải thích ngữ pháp
- **Lớp 3:** 6–8 từ mỗi bài, đọc và ghép câu ngắn, bắt đầu điền từ
- **Lớp 4–5:** 8–10 từ mỗi bài, đọc đoạn 30–80 từ, viết câu theo mẫu

Bài sau dùng lại từ của bài trước. Mỗi lớp có thêm một bài ôn sau 4 chủ đề, mã `A1-O1`, `A1-O2`, tương tự cho các lớp khác.

---

# PHẦN C: DÀNH CHO AI (CLAUDE CODE)

## C1. Nguyên tắc

1. Đúng kiến thức quan trọng hơn nhiều tính năng.
2. Bé lớp 1 chưa đọc thạo phải tự dùng được.
3. Chỉ lưu dữ liệu tối thiểu. Không gửi dữ liệu học cho bên thứ ba. Chưa đăng nhập thì mọi thứ ở lại trên máy.
4. Không gọi AI khi bé đang dùng. Nội dung phải có sẵn và kiểm tra được.
5. Toàn bộ giao diện bằng tiếng Việt. Câu thông báo ngắn, khích lệ, không chê.

**Không làm:** tài khoản trước chặng 1B, thanh toán trước chặng 6, quảng cáo, chat, bảng xếp hạng, phân tích người dùng.

## C2. Công nghệ

- React, TypeScript, Vite, React Router. Giao diện là web tĩnh đặt trên CDN
- Backend từ chặng 1B: Supabase gồm PostgreSQL, đăng nhập, phân quyền theo dòng (RLS) và Edge Functions
- Ngay chặng 1, mọi lần đọc ghi phải đi qua giao diện `KhoDuLieu` trong `src/luu-tru`. Màn hình không gọi thẳng IndexedDB, để chặng 1B thêm đồng bộ mà không sửa màn hình. Mỗi câu trả lời có mã UUID và giờ UTC
- Lưu tiến độ bằng IndexedDB, có số phiên bản để nâng cấp. Nếu trình duyệt chặn lưu thì vẫn học được và báo phụ huynh
- Zod kiểm tra dữ liệu, Vitest cho test, Playwright cho test giao diện
- PWA để học được khi mất mạng sau lần mở đầu
- Font **Be Vietnam Pro** lưu trong dự án kèm giấy phép, không tải từ ngoài khi chạy
- Hình vẽ bằng SVG tự làm. Không dùng nhân vật hoạt hình có sẵn

## C3. Cấu trúc

```text
web-hoc-tap/
  src/
    trang/             các màn hình
    thanh-phan/        nút, đồng hồ, tia số, hình học, biểu đồ
    cau-hoi/           mỗi dạng câu hỏi một thành phần
    toan/              bộ sinh đề, mỗi mã bài một file
    noi-dung/          bài giảng và câu hỏi dạng JSON
    luyen-tap/         chọn câu, chấm điểm, lịch ôn
    luu-tru/           đọc ghi dữ liệu trên máy
  scripts/
    kiem-tra-toan.ts
    kiem-tra-noi-dung.ts
  supabase/            từ chặng 1B
    migrations/        cấu trúc bảng và phân quyền
    functions/         Edge Functions
    tests/             test phân quyền
  tests/  e2e/
  HUONG_DAN.md
  HUONG_DAN_BACKEND.md
```

## C4. Dữ liệu

```ts
type TrangThaiDuyet = "cho-duyet" | "da-duyet";

interface BaiHoc {
  ma: string;              // "T2-05"
  lop: 1 | 2 | 3 | 4 | 5;
  mon: string;
  ten: string;
  mucTieu: string[];
  baiTruoc: string[];      // mã bài nên học trước
  baiGiang: BuocGiang[];   // 3–6 bước, mỗi bước có chữ và có thể có hình
  trangThai: TrangThaiDuyet;
}

interface CauHoi {
  id: string;
  maBai: string;
  mucDo: 1 | 2 | 3;        // nhận biết, hiểu, vận dụng
  dang: "chon" | "dien-so" | "dung-sai" | "noi" | "sap-xep" | "dong-ho";
  de: string;
  hinh?: DuLieuHinh;
  luaChon?: string[];
  dapAn: unknown;          // kiểu chặt theo từng dạng
  giaiThich: string[];     // từng bước
  loiHayGap?: Record<string, string>;
  trangThai: TrangThaiDuyet;
}
```

Bài `cho-duyet` có nhãn nhỏ "Bản thử" trong góc phụ huynh. Bản phát hành `npm run build:phat-hanh` phải **dừng và liệt kê** nếu còn nội dung chưa duyệt. Không tự đổi trạng thái thành `da-duyet`.

## C5. Bộ sinh đề Toán

Mỗi mã bài có một hàm `sinhDe(hatGiong, mucDo)`. Cùng hạt giống ra cùng một câu.

- Giữ đúng phạm vi ở Phần B. Ví dụ T1-05 không được có nhớ, T2-05 chỉ có bảng 2 và 5
- Không có kết quả âm. Chia phải hết, trừ bài có dư. Số thập phân tính bằng số nguyên đã nhân, không dùng số thực để so đáp án
- Phân số: mẫu khác 0, chấp nhận đáp án bằng nhau nếu đề không yêu cầu tối giản
- Đáp án sai phải giống lỗi bé hay mắc, như quên nhớ, nhầm hàng, nhầm chu vi với diện tích. Không trùng nhau, không trùng đáp án đúng
- Toán lời văn: ít nhất 6 bối cảnh mỗi bài, số liệu hợp lý ngoài đời, đúng đơn vị và từ chỉ loại
- Hình vẽ phải khớp số liệu trong đề
- Hiển thị theo kiểu Việt Nam: dấu phẩy cho số thập phân, khoảng cách ngăn hàng nghìn, `×` và `:`
- Ô nhập số nhận cả `3,5` và `3.5`

`npm run kiem-tra-toan` sinh 500 câu cho **mỗi** bài, tính lại đáp án bằng cách độc lập với hàm sinh đề, kiểm tra phạm vi và lựa chọn trùng, rồi in bảng mã bài, số câu, số lỗi. Có lỗi thì trả mã thoát khác 0.

## C6. Nội dung soạn sẵn

- Tự viết toàn bộ. Không chép sách, truyện, thơ, đề thi có sẵn
- Mỗi câu chỉ có một đáp án đúng. Chính tả theo quy tắc hiện hành, tránh câu phụ thuộc giọng vùng miền
- Không định kiến giới, vùng miền, hoàn cảnh gia đình. Tên người trong bài đa dạng
- Bài đọc lớp 1 khoảng 30–60 tiếng, lớp 5 không quá 250 tiếng

`npm run kiem-tra-noi-dung` kiểm tra cấu trúc, số câu, câu trùng, đáp án nằm trong lựa chọn, có giải thích. Lệnh cũng xuất `duyet-noi-dung.csv` mã UTF-8 có BOM để mở bằng Excel, gồm cột ghi chú cho giáo viên.

## C7. Luyện tập và ôn

- Một lượt có 10 câu: khoảng 6 câu bài hiện tại, 2 câu ôn phần yếu, 2 câu thử thách. Chưa đủ dữ liệu thì lấy hết từ bài hiện tại
- Sai lần đầu: gợi ý và cho thử lại. Sai lần hai: giải thích từng bước, sau đó cho một câu tương tự
- Ghi nhận điểm theo lần trả lời đầu
- Ôn lại sau 1, 3, 7 ngày, đúng đủ ba lần thì thôi (chủ dự án đổi ngày 22/12/2026). Sai thì quay về 1 ngày
- Trạng thái bài: **Mới**, **Đang luyện**, **Vững**. Vững khi đúng ít nhất 8/10 ở hai lượt thuộc hai ngày khác nhau
- Bé được chọn bài tự do, chỉ gợi ý bài nên học trước, không khoá
- Bấm nhanh liên tục không được thêm sao

## C8. Màn hình

1. **Chọn bé:** biệt danh, hình con vật, lớp. Hỗ trợ nhiều bé trên một máy
2. **Trang chính:** một nút lớn "Học tiếp", mục tiêu hôm nay, các môn
3. **Danh sách bài** theo chủ đề và trạng thái
4. **Bài giảng:** mỗi lần một bước, có nút đọc to
5. **Làm bài:** một câu mỗi màn hình, thanh tiến độ
6. **Kết quả:** số câu đúng, phần làm tốt, một việc nên làm tiếp
7. **Góc phụ huynh:** bản tối giản ở chặng 1B để đăng nhập và quản lý bé, đầy đủ ở chặng 3

Danh sách đủ các màn hình đăng nhập, tài khoản, thanh toán và quản trị ở mục C13b.

**Thiết kế:** vui, rõ, ít chữ, mỗi màn hình một việc chính. Không dùng hiệu ứng nhấp nháy.

- Lớp 1–2: chữ từ 22px, hình lớn. Lớp 3–5: chữ từ 18px
- Nút bấm cao tối thiểu 48px, dùng được bằng bàn phím và trình đọc màn hình
- Đúng/sai thể hiện bằng cả chữ, hình và màu. Độ tương phản đạt WCAG AA
- Nối và sắp xếp phải làm được bằng cách chạm, không bắt buộc kéo thả
- Tôn trọng cài đặt giảm chuyển động. Âm thanh tắt được

**Đọc to:** dùng giọng `vi-VN` có sẵn của trình duyệt. Máy không có giọng Việt thì ẩn nút và hiện hướng dẫn trong góc phụ huynh, không đọc bằng giọng Anh. Dạy âm, vần ở V1-01 và V1-02 cần file thu giọng người: để sẵn chỗ và liệt kê file còn thiếu, không thay bằng giọng máy.

### Sắp xếp nhiều chức năng cho gọn

Thanh chính của bé chỉ có 4 mục. Ẩn mục chưa làm, không để nút "sắp có".

| Mục | Chứa gì |
|---|---|
| **Vườn** | Học tiếp, mục tiêu hôm nay, khu vườn |
| **Bài học** | Các môn, chủ đề, đề kiểm tra |
| **Trò chơi** | 4 trò chơi |
| **Góc học** | 5 công cụ, sổ tay, huy hiệu |

Góc phụ huynh là nút nhỏ riêng ở góc trên. Chứa báo cáo, giới hạn thời gian, in phiếu, sao lưu và cài đặt. Lớp 1–2 hiện hình lớn kèm nhãn ngắn; lớp 3–5 hiện thêm tìm bài và lọc theo trạng thái.

## C8b. Phong cách giao diện (áp dụng từ chặng 1)

> Từ 24/12/2026 màu, khối, nút và bố cục theo `PHONG_CACH.md` (chủ dự án chọn). Chỗ nào dưới đây trái với file đó thì theo file đó; bảng tự chấm vẫn dùng.

**Ý tưởng chính: "Khu vườn của em".** Mỗi chủ đề là một luống đất, mỗi bài là một cây. Bài mới là hạt, đang luyện là cây con, vững là cây nở hoa. Trang chính là khu vườn, không phải bảng điều khiển đầy ô vuông.

**Màu:**

| Vai trò | Mã màu |
|---|---|
| Nền trời | `#DDF0F7` |
| Nền nội dung | `#FCFEFA` |
| Chữ | `#17324D` |
| Nút chính, lá | `#1F6F54`, chữ trắng |
| Sao, hoa | `#F6B73C`, chữ màu `#17324D` |
| Nhấn, quả | `#D9482F` |
| Đất | `#8A5A3C` |

Mỗi môn dùng một màu nhấn trong bảng, không thêm màu tuỳ ý. Màu đỏ không dùng để chê khi bé sai: hiện hình gợi ý và chữ "Thử lại nhé".

**Chữ:** Be Vietnam Pro cho toàn bộ. Đề bài lớn và đậm hơn hẳn phần phụ. Phép tính dọc phải thẳng hàng số. Không viết hoa toàn bộ.

**Bố cục:**

- Điện thoại: nút trả lời nằm ở nửa dưới, dễ chạm ngón cái
- Máy tính bảng, máy tính: hình bên trái, câu trả lời bên phải, không kéo giãn cột chữ
- Nút có hình khối rõ, bo góc vừa phải, lún nhẹ khi bấm. Không dùng kính mờ, dải màu tím hồng hay bóng đổ dày
- Không dùng emoji làm hình minh hoạ. Cây, quả, con vật là bộ SVG tự vẽ, cùng một kiểu nét

**Chuyển động:** chỉ dùng khi có ý nghĩa. Đúng thì hạt được tưới, vững bài thì hoa nở. Mỗi hiệu ứng dưới 600 ms, không chặn bé bấm tiếp. Tắt khi máy bật giảm chuyển động.

**Trạng thái phải thiết kế đủ:** đang tải, chưa có dữ liệu, mất mạng, lỗi, lần đầu mở, hết giờ học.

**Bảng tự chấm, xem trên ảnh chụp thật:**

- [ ] Trong 3 giây biết bấm vào đâu để học tiếp
- [ ] Mỗi màn hình chỉ có một nút chính nổi bật
- [ ] Bé lớp 1 làm được mà không cần đọc đoạn chữ dài
- [ ] Không có chữ chồng hình, chữ bị cắt, từ tiếng Việt bị tách dòng xấu
- [ ] Các màn hình cùng một bộ màu, khoảng cách và kiểu nút
- [ ] Nhìn ra ngay khu vườn, không giống mẫu web có sẵn
- [ ] Màn hình 360px vẫn thoáng và dễ bấm

## C9. Góc phụ huynh (chặng 3)

- Vào bằng một phép nhân hai chữ số. Ghi rõ đây là cổng tránh bé bấm nhầm, không phải bảo mật. Đổi mật khẩu, xoá dữ liệu trên máy chủ và thanh toán phải đăng nhập lại
- Xem 7 và 30 ngày: thời gian học thật, số câu, bài vững, bài cần luyện, lỗi hay gặp. Không tính lúc bỏ máy
- Đặt số phút mỗi ngày. Hết giờ thì cho bé làm xong câu đang làm rồi nhắc nghỉ
- Tạo phiếu A4 theo lớp, bài, số câu. Đáp án ở trang riêng
- Xuất, nhập, xoá dữ liệu. Xoá phải hỏi lại. File nhập vào phải được kiểm tra trước khi ghi

## C9b. Trò chơi, công cụ, đề kiểm tra (chặng 4)

**Bốn trò chơi**, dùng lại bộ sinh đề và câu hỏi đã có:

1. **Siêu thị mini** (lớp 1–3): chọn hàng, trả tiền, thối tiền đúng phạm vi số của lớp
2. **Đua bảng nhân** (lớp 2–5): đua với thành tích cũ của chính mình. Có chế độ không tính giờ
3. **Ghép phân số** (lớp 3–5): ghép hình với phân số đúng khối lớp
4. **Săn chính tả** (lớp 1–5): chọn từ viết đúng

Mỗi ván 2–4 phút, có điểm dừng rõ ràng, không tự chuyển sang ván mới. Kết quả được tính vào phần ôn tập.

**Năm công cụ:** đồng hồ xoay kim, tia số, bảng nhân tương tác, bảng hình học có đo góc và diện tích, sổ tay từ và công thức lọc theo lớp.

**Đề kiểm tra:** theo chủ đề, giữa kì, cuối kì. Ghi rõ là đề tự luyện, không phải đề chính thức. Không hiện đáp án khi đang làm, xong mới chữa từng câu. Nộp thiếu câu thì hỏi lại. Thời gian có thể tắt.

**Khu vườn:** sao đổi được chậu, hàng rào, con vật nhỏ. Đồ đều có giá cố định và nhìn thấy trước. Không hộp quà ngẫu nhiên, không mua bằng tiền thật, cây không héo khi bé nghỉ học.

## C9c. Tiếng Anh (chặng 5)

**Một bài gồm 5 bước:** nghe và nhìn từ mới, chọn hình, nghe mẫu câu, luyện tập, nói theo.

**Dạng câu hỏi:** nghe chọn hình, nhìn hình chọn từ, nối từ với hình, sắp xếp từ thành câu, điền từ, đọc đoạn trả lời. Lớp 1–2 chỉ dùng ba dạng đầu. Thêm trường `doc?: { loi: string; ngonNgu: "vi-VN" | "en-US" | "en-GB" }` vào `CauHoi`.

**Âm thanh:**

- Ưu tiên file thu sẵn trong dự án nếu có, sau đó dùng giọng Tiếng Anh của trình duyệt. Có nút nghe chậm
- Không dùng giọng Việt để đọc Tiếng Anh
- Máy không có giọng và chưa có file thu: bỏ câu nghe khỏi lượt làm, thay bằng câu nhìn hình, báo trong góc phụ huynh
- Câu nghe không hiện sẵn lời. Hiện lời sau khi trả lời hoặc khi bật chế độ trợ giúp cho bé nghe kém
- Xuất danh sách từ, câu cần thu âm ra CSV

**Nói theo:** bé nghe, nói to, rồi tự chọn "Nói được" hoặc "Nghe lại". Không dùng micro, không ghi âm, không chấm phát âm.

**Nội dung:** câu tự nhiên, đúng ngữ pháp, dùng thống nhất một kiểu Anh hoặc Mỹ trong câu mẫu. Chấp nhận cả hai cách viết như `colour/color` và dạng rút gọn như `I'm/I am`. Không tính lỗi viết hoa ở lớp 3, chỉ nhắc nhẹ. Lời hướng dẫn bằng tiếng Việt. Hình SVG phải rõ nghĩa, không để hai hình cùng đúng.

Bài **Health** chỉ dạy từ vựng và câu đơn giản, không khuyên dùng thuốc. Không hỏi địa chỉ thật của bé ở bài **All about me**, dùng nhân vật tưởng tượng.

## C9d. Kế hoạch, đầu vào, sổ câu sai (chủ dự án duyệt ngày 24/12/2026)

**Kế hoạch hôm nay** (ở Vườn): tối đa ba việc là ôn câu cũ, học một bài, chơi một trò. Lập một lần mỗi ngày rồi giữ nguyên. Toán và Tiếng Việt luân phiên, ngày thứ năm dành cho môn khác. Không có câu đến hạn thì không có việc ôn. Chỉ gợi ý, không khoá, không phạt khi bỏ. Hết giờ học trong ngày thì không mời làm thêm.

**Bài kiểm tra đầu vào:** Toán hoặc Tiếng Việt, 10 câu, không tính giờ, câu chưa học được bỏ qua. Lớp 1 dùng câu lớp 1; từ lớp 2 có 4 câu lớp dưới và 6 câu lớp đang học. Làm xong thì nói nên bắt đầu từ bài nào và bài nào cần xem lại, không xếp loại bé. Kết quả làm đổi bài gợi ý, chỉ nhớ trên máy đang dùng.

**Sổ câu sai:** các câu bé trả lời sai lần đầu, mới nhất trước, tối đa 200 câu, lọc theo môn. Mỗi câu có đề, câu bé đã trả lời, đáp án và cách làm. Sau đó làm đúng một câu cùng kiểu thì ghi "Đã sửa được". Bài viết không hiện lại chữ của bé vì web chỉ lưu số từ.

## C10. Các chặng

**Chặng 1:** C2–C5, C7, C8, C8b, màn hình 1–6, toàn bộ bài Toán ở B1 gồm cả bài giảng. Làm theo thứ tự: khung web, 3 bài mẫu T1-04, T3-10, T5-02 chạy trọn vẹn, xem lại giao diện, rồi mới làm các bài còn lại.

**Chặng 1B:** C13, màn hình 1B ở C13b, các API 1B ở C15.

**Chặng 2:** C6, toàn bộ bài ở B2. Bài viết văn thay câu hỏi bằng dàn ý, gợi ý và ít nhất 12 mục tự kiểm tra hoặc luyện câu.

**Chặng 3:** C9, bài mẫu ở B3, mỗi bài mẫu ít nhất 10 câu.

**Chặng 4:** C9b.

**Chặng 5:** B4, C9c. Làm xong lớp 1 rồi xem lại, sau đó mới làm các lớp còn lại. Giữ lại bài mẫu chặng 3 và bổ sung cho đủ.

**Chặng 6:** C14, màn hình 6 ở C13b, các API 6 ở C15.

Nếu thư mục đã có code, kiểm tra hiện trạng rồi làm tiếp, không làm lại từ đầu.

## C11. Test bắt buộc

- Mọi bộ sinh đề: đúng phạm vi, đúng đáp án, lựa chọn không trùng
- Chấm: khoảng trắng thừa, dấu phẩy thập phân, phân số bằng nhau
- Lịch ôn qua nửa đêm và đổi múi giờ
- Hai bé trên một máy không lẫn dữ liệu
- Tải lại trang giữa lượt làm thì tiếp tục được
- Không lưu được dữ liệu thì web vẫn chạy
- Mất mạng sau lần mở đầu vẫn học được
- Khi chưa đăng nhập, không có yêu cầu mạng nào ra tên miền khác. Khi đã đăng nhập, chỉ được gọi tới backend của dự án
- Làm trọn một lượt chỉ bằng bàn phím
- Không tràn ngang ở 360px, 768px, 1280px

## C12. Tự xem lại

1. Chụp màn hình, mở ra xem bằng mắt và sửa chỗ khó hiểu, chật hoặc che chữ.
2. Mỗi bài Toán đọc ít nhất 10 câu như một học sinh: câu có tự nhiên, số có hợp lý không.
3. Viết `HUONG_DAN.md`: cách mở web, sửa nội dung, gửi giáo viên duyệt, đưa lên mạng.
4. Nói thật phần chưa kiểm tra được. Không ghi "đúng chuẩn" khi chưa có giáo viên duyệt.

## C13. Backend (chặng 1B)

### Cách hoạt động

```text
Trình duyệt ── học và lưu trên máy trước (IndexedDB)
     │  có mạng và đã đăng nhập thì đồng bộ
     ▼
Supabase ── Đăng nhập ── PostgreSQL + RLS ── Edge Functions
```

Web vẫn học được khi mất mạng hoặc backend hỏng. Không bao giờ bắt bé chờ máy chủ chấm bài.

### Các bảng

| Bảng | Nội dung |
|---|---|
| `gia_dinh` | Một gia đình, phụ huynh chủ tài khoản |
| `dong_y` | Phiên bản chính sách, thời điểm đồng ý hoặc rút lại |
| `be` | Biệt danh, hình con vật, lớp, cài đặt thời gian |
| `luot_hoc` | Một lượt làm bài: mã bài, giờ bắt đầu, giờ kết thúc, số câu đúng |
| `tra_loi` | Từng câu: mã câu hoặc hạt giống sinh đề, đúng/sai, lần thử |
| `tien_do` | Trạng thái từng bài, lịch ôn. Tính lại được từ `tra_loi` |
| `khu_vuon` | Sổ ghi nhận và tiêu sao, đồ trang trí |
| `bai_hoc`, `cau_hoi` | Nội dung, phiên bản, trạng thái duyệt |

Khoá chính dùng UUID tạo ở trình duyệt. Có khoá ngoại, ràng buộc giá trị và chỉ mục cho các truy vấn theo bé, theo ngày. Mọi thay đổi cấu trúc nằm trong `supabase/migrations`, không sửa tay trên trang quản lý.

### Tài khoản

- Phụ huynh đăng nhập bằng email, có xác minh và khôi phục. Bé không có tài khoản riêng
- Học thử không cần đăng ký. Khi đăng ký, hỏi phụ huynh có muốn chuyển tiến độ trên máy vào tài khoản không
- Không đánh dấu sẵn ô đồng ý. Chưa đồng ý thì không đồng bộ dữ liệu của bé
- Đăng xuất trên máy dùng chung phải hỏi có xoá dữ liệu trên máy không

### Đồng bộ

- `tra_loi` và `luot_hoc` chỉ thêm, không sửa. Gửi lại cùng UUID không tạo bản ghi trùng
- Hai máy cùng học thì gộp câu trả lời rồi tính lại tiến độ, không lấy máy này đè máy kia
- Gửi theo nhóm, mất mạng thì giữ trong hàng đợi và thử lại giãn dần
- Cài đặt của bé lấy bản sửa mới nhất theo giờ máy chủ
- Hiện trạng thái đồng bộ trong góc phụ huynh, không làm phiền bé

### Bảo mật

- Bật RLS trên **mọi** bảng, mặc định từ chối. Mỗi bảng có test cho đúng chủ, người khác và khách
- Trình duyệt chỉ có khoá công khai. Khoá bí mật chỉ ở Edge Functions, có `.env.example`, `.env` nằm trong `.gitignore`
- Kiểm tra dữ liệu ở cả trình duyệt và máy chủ. Giới hạn tần suất các thao tác nhạy cảm
- Log không chứa email, biệt danh hay mã đăng nhập
- Xoá tài khoản là xoá thật dữ liệu học, ghi rõ thời gian dữ liệu còn trong bản sao lưu

### Khi lớn lên

| Quy mô | Việc cần làm |
|---|---|
| Vài trăm gia đình | Một dự án Supabase, theo dõi dung lượng và chi phí |
| Vài nghìn | Bảng tổng hợp theo ngày cho báo cáo, sao lưu tự động, đã thử khôi phục |
| Vài chục nghìn trở lên | Chia `tra_loi` theo tháng, đưa dữ liệu cũ vào bảng tổng hợp, tách việc nặng ra hàng đợi |

Không làm trước phần của quy mô lớn. Chỉ cần giữ cấu trúc chuẩn PostgreSQL để có thể chuyển sang máy chủ khác. Có script tạo dữ liệu giả 5.000 bé và 1 triệu câu trả lời, đo truy vấn trang chính và báo cáo, ghi kết quả vào `HUONG_DAN_BACKEND.md`.

`HUONG_DAN_BACKEND.md` gồm: chạy trên máy, tạo dự án thật, tách môi trường thử và thật, đưa lên mạng, sao lưu, khôi phục, xử lý khi lộ khoá.

## C13b. Màn hình đăng nhập, tài khoản, quản trị

### Luồng lần đầu

```text
Mở web ──► Bé học thử ngay (không cần đăng nhập)
       └─► "Dành cho phụ huynh" ──► Đăng ký ──► Xác minh email
             ──► Đồng ý lưu dữ liệu ──► Tạo hồ sơ bé
             ──► Hỏi chuyển tiến độ học thử ──► Khu vườn
```

Lần sau mở web thì vào thẳng màn hình chọn bé. Phụ huynh không phải đăng nhập lại mỗi ngày.

### Chặng 1B

| # | Màn hình | Có gì |
|---|---|---|
| 1 | Giới thiệu | Nút lớn "Học thử ngay", nút nhỏ "Phụ huynh đăng nhập" |
| 2 | Đăng ký | Email, mật khẩu, nút hiện mật khẩu, link chính sách |
| 3 | Đăng nhập | Email, mật khẩu, quên mật khẩu |
| 4 | Xác minh email | Nhập mã hoặc bấm link, gửi lại sau 60 giây, đổi email |
| 5 | Quên mật khẩu | Nhập email. Luôn báo cùng một câu dù email có tồn tại hay không |
| 6 | Đặt mật khẩu mới | Mật khẩu mới, đăng xuất các máy khác |
| 7 | Đồng ý lưu dữ liệu | Nói ngắn: lưu gì, để làm gì, xoá thế nào. Ô đồng ý không đánh dấu sẵn |
| 8 | Hồ sơ bé | Thêm, sửa, xoá bé: biệt danh, hình con vật, lớp |
| 9 | Chọn bé | Các bé trong nhà, chạm là vào học |
| 10 | Tài khoản | Đổi email, mật khẩu, đăng xuất, trạng thái đồng bộ, tải và xoá dữ liệu |

### Chặng 6

| # | Màn hình | Có gì |
|---|---|---|
| 11 | Các gói học | So sánh miễn phí và trả phí, giá, thời hạn, hoàn tiền |
| 12 | Thanh toán QR | Mã QR, số tiền, mã đơn, đếm ngược, tự cập nhật khi đã trả |
| 13 | Kết quả thanh toán | Thành công, chờ kiểm tra, hết hạn. Có cách liên hệ |
| 14 | Lịch sử đơn | Đơn hàng, ngày hết hạn gói |
| 15 | Quản trị: đăng nhập | Trang riêng, bắt buộc xác thực hai lớp |
| 16 | Quản trị: nội dung | Tìm, xem thử, duyệt hoặc trả lại bài |
| 17 | Quản trị: đơn hàng và gói | Đơn chờ xử lý, cấp hoặc gia hạn gói kèm lý do |

### Quy tắc

- Màn hình của phụ huynh dùng cùng màu và chữ với khu vườn nhưng gọn, ít hình hơn
- Đăng nhập sai: báo "Email hoặc mật khẩu chưa đúng", không nói sai phần nào. Giữ lại email đã nhập
- Mật khẩu ít nhất 10 ký tự, cho phép dán và dùng trình quản lý mật khẩu. Không bắt đổi định kỳ
- Ô nhập có nhãn luôn hiện, lỗi nằm ngay dưới ô, đúng bàn phím cho email
- Nút gửi khoá lại khi đang xử lý. Mất mạng thì giữ nội dung đã nhập
- Bản đầu chỉ đăng nhập bằng email. Đăng nhập Google hoặc Zalo thêm sau, cần chủ dự án tự đăng ký ứng dụng
- Trước khi mở cho người ngoài phải cấu hình dịch vụ gửi email riêng để thư xác minh tới được hộp thư

## C14. Thanh toán và quản trị (chặng 6)

**Gói học:** bảng `goi`, `don_hang`, `giao_dich`, `quyen_dung`. Gói tháng và gói năm **không tự gia hạn**, sắp hết hạn thì nhắc phụ huynh. Giá, thời hạn và điều kiện hoàn tiền hiện rõ trước khi trả.

**Thanh toán:** viết một giao diện chung cho cổng thanh toán và một cổng giả lập để test. Cổng thật do chủ dự án chọn sau.

- Đơn hàng và số tiền do máy chủ tạo, không tin số tiền từ trình duyệt
- Chỉ mở gói khi Edge Function nhận thông báo từ cổng, kiểm tra đúng chữ ký, mã đơn và số tiền
- Thông báo gửi lặp chỉ xử lý một lần. Trả thiếu, trả thừa hoặc sai nội dung thì đưa vào danh sách chờ người xử lý
- Không lưu số thẻ hay thông tin đăng nhập ngân hàng

**Nội dung trả phí:** câu hỏi soạn sẵn chỉ tải về khi máy chủ xác nhận còn gói. Bộ sinh đề Toán chạy trong trình duyệt nên không giấu tuyệt đối được, chỉ khoá ở giao diện. Hết gói thì giữ nguyên tiến độ và cho xem báo cáo cũ.

**Trang quản trị:** quản lý nội dung và duyệt bài, xem đơn hàng, cấp hoặc gia hạn gói. Vai trò quản trị đặt ở máy chủ, bắt buộc xác thực hai lớp, ghi nhật ký mọi thao tác. Mặc định không hiện kết quả học của từng bé. Giáo viên chỉ được duyệt nội dung, không thấy dữ liệu gia đình.

## C15. Danh sách API

Không dựng máy chủ API riêng. Có ba loại:

1. **API tự có của Supabase** cho đăng nhập và đọc ghi bảng, được RLS bảo vệ
2. **Hàm trong cơ sở dữ liệu (RPC)** cho việc cần ghi nhiều bảng cùng lúc
3. **Edge Functions** cho việc cần khoá bí mật hoặc quyền cao

### API tự có

| Việc | Dùng | Quyền |
|---|---|---|
| Đăng ký, đăng nhập, đăng xuất, khôi phục | Supabase Auth | Phụ huynh |
| Xem, thêm, sửa hồ sơ bé | Bảng `be` | Phụ huynh của bé |
| Xem tiến độ, lượt học | Bảng `tien_do`, `luot_hoc` | Chỉ đọc, phụ huynh của bé |
| Ghi nhận, rút lại đồng ý | Bảng `dong_y`, chỉ thêm | Phụ huynh |
| Đọc bài miễn phí đã duyệt | Bảng `bai_hoc`, `cau_hoi` | Mọi người |
| Đọc bài trả phí đã duyệt | Bảng `bai_hoc`, `cau_hoi` | Gia đình còn gói |

Trình duyệt **không** được ghi thẳng vào `tien_do`, `luot_hoc`, `tra_loi`, `goi`, `don_hang`, `giao_dich`, `quyen_dung`.

### API tự viết

| Chặng | Tên | Loại | Gửi lên | Trả về |
|---|---|---|---|---|
| 1B | `dong_bo_hoc_tap` | RPC | `beId`, danh sách lượt học và câu trả lời, tối đa 200 câu | Số đã nhận, số trùng, tiến độ mới |
| 1B | `lay_thay_doi` | RPC | `beId`, con trỏ lần trước | Dữ liệu mới, con trỏ tiếp theo |
| 1B | `bao_cao_be` | RPC | `beId`, từ ngày, đến ngày, múi giờ | Thời gian, số câu, bài vững, bài cần luyện |
| 1B | `xuat-du-lieu` | Edge | Không cần | File JSON dữ liệu của gia đình |
| 1B | `xoa-gia-dinh` | Edge | Câu xác nhận, phiên vừa đăng nhập lại | Đã xoá |
| 6 | `tao-don-hang` | Edge | `goiId`, khoá chống gửi lặp | Mã đơn, số tiền, thông tin QR, giờ hết hạn |
| 6 | `trang_thai_don` | RPC | Mã đơn | Chờ trả, đã trả, hết hạn, chờ kiểm tra |
| 6 | `thong-bao-thanh-toan` | Edge | Dữ liệu từ cổng thanh toán kèm chữ ký | Đã nhận |
| 6 | `quan-tri-cap-goi` | Edge | Gia đình, gói, lý do | Thời hạn mới |
| 6 | `quan-tri-duyet-bai` | RPC | Mã bài, phiên bản, quyết định, ghi chú | Trạng thái mới |

`thong-bao-thanh-toan` là API duy nhất không yêu cầu đăng nhập, vì cổng thanh toán gọi tới. API này bắt buộc kiểm tra chữ ký.

### Ví dụ đồng bộ

```json
{
  "beId": "uuid-cua-be",
  "luotHoc": [
    { "id": "uuid-luot", "maBai": "T2-05", "batDau": "2026-12-16T12:00:00Z", "ketThuc": "2026-12-16T12:08:00Z" }
  ],
  "traLoi": [
    { "id": "uuid-cau", "luotId": "uuid-luot", "hatGiong": "T2-05:8841", "mucDo": 1, "dapAnBe": "10", "dung": true, "lanThu": 1, "luc": "2026-12-16T12:01:10Z" }
  ]
}
```

```json
{ "daNhan": 1, "trung": 0, "tienDo": [ { "maBai": "T2-05", "trangThai": "dang-luyen", "onLai": "2026-12-17" } ] }
```

Kết quả đúng/sai do máy của bé chấm nên chỉ dùng để học, không dùng để cấp chứng nhận hay thi đua có thưởng.

Ngoại lệ do chủ dự án chọn ngày 24/12/2026: thưởng tháng. Không xếp hạng theo điểm; bé học đủ 12 ngày là đủ điều kiện, quản trị hỏi phụ huynh rồi tự chọn. Số ngày học cũng do máy của bé gửi lên nên không được trao tự động.

### Lỗi

Mọi API tự viết trả lỗi cùng một dạng: `{ "ma": "HET_PHIEN", "thongBao": "Phụ huynh cần đăng nhập lại.", "thuLai": false }`

| Mã | Khi nào | Web xử lý |
|---|---|---|
| `HET_PHIEN` | Phiên đăng nhập hết hạn | Bé học tiếp, nhắc trong góc phụ huynh |
| `KHONG_CO_QUYEN` | Dữ liệu của nhà khác | Không cho biết dữ liệu đó có tồn tại không |
| `CHUA_DONG_Y` | Phụ huynh chưa đồng ý | Chỉ lưu trên máy, mở màn hình đồng ý cho phụ huynh |
| `DU_LIEU_SAI` | Sai kiểu, quá giới hạn | Tách mục lỗi ra, vẫn gửi các mục khác |
| `QUA_NHIEU` | Gọi quá nhanh | Chờ rồi thử lại |
| `HET_GOI` | Nội dung trả phí | Về bài miễn phí, nhắc phụ huynh |
| `SAI_SO_TIEN` | Thanh toán không khớp | Đưa vào danh sách chờ kiểm tra |
| `LOI_MAY_CHU` | Lỗi khác | Giữ trong hàng đợi, thử lại |

### Yêu cầu chung

- Hàm RPC chạy bằng quyền người gọi. Nếu buộc dùng `security definer` thì phải đặt `search_path` cố định, tự kiểm tra chủ sở hữu và có test
- Thu quyền gọi mặc định của khách với mọi RPC tự viết
- Edge Functions chỉ nhận yêu cầu từ tên miền đã khai báo, trừ thông báo từ cổng thanh toán
- Kiểu dữ liệu TypeScript được tạo từ cơ sở dữ liệu, không gõ tay hai nơi
- Mỗi API có test: đúng, thiếu quyền, dữ liệu sai, gửi lặp

## C16. Đưa lên mạng

| Môi trường | Dùng để |
|---|---|
| Trên máy | Làm và chạy test |
| Thử nghiệm | Dự án Supabase riêng, dữ liệu giả |
| Thật | Người dùng thật, chỉ cập nhật sau khi bản thử nghiệm đạt |

### Đặt ở đâu

| Phần | Nơi đặt | Chi phí tham khảo tháng 12/2026 |
|---|---|---|
| Giao diện | **Cloudflare** (Workers Static Assets hoặc Pages) | File tĩnh miễn phí |
| Backend | **Supabase** | Thử nghiệm: gói Free. Có người dùng thật: gói Pro từ 25 USD/tháng |
| Code | **GitHub**, kho riêng tư | Có gói miễn phí |
| Tên miền | Nhà đăng ký tên miền `.vn` hoặc `.com` | Trả theo năm, tuỳ nơi bán |
| Gửi email xác minh | Dịch vụ SMTP riêng | Tuỳ lượng thư |

- Chặng 1 chỉ cần Cloudflare. Từ chặng 1B mới cần Supabase
- Gói Free của Supabase tạm dừng dự án sau 1 tuần không hoạt động và không có sao lưu tự động, nên không dùng cho người dùng thật
- Không dùng gói Hobby của Vercel cho dự án này, vì gói đó chỉ cho mục đích cá nhân, phi thương mại
- Cấu hình để mọi đường dẫn của ứng dụng trả về `index.html`, đặt tiêu đề bảo mật (CSP) và thử cập nhật PWA trên bản thử nghiệm
- Kiểm tra lại giá trước khi đăng ký: https://supabase.com/pricing và https://developers.cloudflare.com/workers/platform/pricing/

### Quy trình

1. Đưa code lên GitHub, chắc chắn không có file `.env`
2. Nối GitHub với Cloudflare, lệnh build `npm run build`, thư mục `dist`
3. Mở link thử trên điện thoại
4. Từ chặng 1B: tạo dự án Supabase thử nghiệm, đưa cấu trúc bảng và Edge Functions lên, điền địa chỉ và khoá **công khai** vào Cloudflare
5. Gắn tên miền, khai báo tên miền đó trong phần đăng nhập của Supabase
6. Đạt danh sách kiểm tra bên dưới thì làm lại bước 4 với dự án thật

Chủ dự án tự tạo tài khoản, nhập khoá và bấm đưa lên mạng. AI chỉ chuẩn bị lệnh và hướng dẫn.

**Trước khi mở cho người ngoài:**

- [ ] Toàn bộ test đạt, nội dung đã được giáo viên duyệt
- [ ] Đăng nhập bằng hai tài khoản thử, không xem được dữ liệu của nhau
- [ ] Đã thử khôi phục từ bản sao lưu
- [ ] Có trang chính sách dữ liệu, điều khoản và cách liên hệ
- [ ] Đã hỏi người có chuyên môn pháp lý về dữ liệu trẻ em
- [ ] Đặt cảnh báo chi phí và cảnh báo khi web lỗi

---

# NGUỒN THAM KHẢO

- Chương trình môn Toán, Thông tư 32/2018: https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/3.%20CT_Toan.pdf
- Chương trình môn Ngữ văn (có phần Tiếng Việt): https://cdn.lawnet.vn/uploads/giao-duc/LTT/CT-Ngu-van.doc
- Thông tư 101/2026/TT-BGDĐT: https://luatvietnam.vn/giao-duc/thong-tu-101-2026-tt-bgddt-sua-doi-chuong-trinh-giao-duc-pho-thong-458783-d1.html
- Sách thống nhất từ 2026–2027: https://thlamsongovap.hcm.edu.vn/nam-hoc-2025-2026/thuc-hien-bo-sach-giao-khoa-thong-nhat-tu-nam-hoc-2026-2027/ctmb/142222/1370906
- Luật Bảo vệ dữ liệu cá nhân 2025: https://thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Luat-Bao-ve-du-lieu-ca-nhan-2025-so-91-2025-QH15-625628.aspx
- Supabase: https://supabase.com/docs
- Lệnh `/goal`: https://code.claude.com/docs/en/goal