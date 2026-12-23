# Ghi chú sửa giao diện (người dùng tự sửa, ghi lại 23/12/2026)

Đây là danh sách người dùng gửi để tự sửa. Chưa làm trong mã. Mỗi mục có ghi chú "Hiện tại" để biết phải sửa chỗ nào và chỗ nào xung đột với những gì đã có.

## Thanh menu

- [ ] Thêm mục "Ôn tập", xếp: Vườn · Ôn tập · Trò chơi · Công cụ.
  - Hiện tại: thanh chính ở `src/thanh-phan/DauVuon.tsx` (`ThanhChinh`) có Vườn, Trò chơi, Góc học. Cần đổi tên "Góc học" thành "Công cụ" (đang giao cho agent giao diện ở danh sách A/B).
- [ ] Chấm đỏ kèm số câu cần ôn hôm nay; hết câu thì ẩn.
  - Hiện tại: số "kiểu câu cần ôn" đã tính ở `KhuVuon.tsx` (biến `canOn`) từ `src/luyen-tap/lich-on.ts`. Dùng lại cách đếm đó, nhưng đếm câu chứ không đếm kiểu câu thì cần quyết (xem mục lưu câu sai).
- [ ] Đổi biểu tượng "Công cụ" từ bình thí nghiệm sang thước và bút chì (thêm biểu tượng ở `src/thanh-phan/`, vẽ SVG tự làm).
- [ ] Nút loa: khi tắt thì hiện gạch chéo, nhớ lựa chọn cho lần mở sau.
  - Hiện tại: đã có nút loa (`DauVuon.tsx`, biểu tượng `loa` / `loa-tat`) và `be.amThanh` lưu qua `luuBe`. Phần "nhớ cho lần sau" gần như đã có theo từng bé; chỉ cần kiểm lại.
- [ ] Điện thoại: chuyển 4 mục xuống thanh dưới cùng, có biểu tượng và chữ.
  - Chú ý: màn làm bài đang có thanh dính đáy (`.chan`, `scroll-padding-bottom`) và bàn phím số; thanh dưới không được che hay chồng lên chúng. Nên ẩn thanh dưới ở màn làm bài.

## Trang Ôn tập (màn mới, tuyến `/on-tap`)

- [ ] Tự lưu mỗi câu bé làm sai, kèm môn và bài.
  - Hiện tại: đã lưu từng câu trả lời (`tra_loi`) và lịch ôn theo kiểu câu `MucOn { maBai, mucDo, mau, bac, ngayOn }` trong `src/luyen-tap/lich-on.ts`. Chưa lưu "từng câu cụ thể". Đề Toán sinh từ hạt giống nên có thể dựng lại đúng câu; câu soạn sẵn có `id`. Cần quyết: ôn theo **kiểu câu** (như hiện nay) hay theo **từng câu**.
- [ ] Quay lại sau 1 ngày, 3 ngày, 7 ngày. Đúng cả 3 lần thì bỏ; sai thì về mốc 1 ngày.
  - Hiện tại: `KHOANG_ON = [1, 3, 7, 14]` (có thêm mốc 14 ngày). Muốn đúng như ghi chú thì đổi còn `[1, 3, 7]`; test lịch ôn (`tests/luyen-tap.test.ts` và các test liên quan) sẽ phải sửa theo, nêu lý do khi sửa.
- [ ] Đầu trang nút lớn "Ôn 5 câu hôm nay" (số theo thực tế), mỗi lượt tối đa 10 câu.
- [ ] Bên dưới chia số câu theo từng môn để bé chọn.
- [ ] Hết câu: "Giỏi quá! Hôm nay em không còn câu nào cần ôn", kèm nút về Vườn.
  - Hiện tại: bé đã có luồng ôn lại ngay trong bài (lượt luyện tập lấy câu đến hạn ôn). Trang Ôn tập là lối vào riêng, cần nối vào cùng lượt đó, không làm hệ thống ôn thứ hai.

## Bảng hồ sơ (bấm vào "Gấu Nâu · Lớp 3")

- [ ] Mũi tên nhỏ cạnh tên.
- [ ] Trong bảng: đổi hồ sơ, đổi lớp, huy hiệu.
  - Hiện tại: bấm tên bé đi tới "Góc của em" (`/goc-cua-em`), chưa có bảng thả xuống. Đổi lớp phải giữ tiến độ đúng bé; xem `HoSoBe` và quy tắc hai bé một máy không lẫn dữ liệu.
- [ ] Cuối bảng "Góc phụ huynh", mở bằng mã PIN 4 số; cài đặt nằm trong đó.
  - **Xung đột:** hiện góc phụ huynh mở bằng câu "Bấm vào số: …" (`GocPhuHuynh.tsx`), theo yêu cầu số 7 của chủ dự án (ghi ở `KE_HOACH_DEM.md` ngày 19/12/2026). Đổi sang PIN là đổi quyết định đó: cần chủ dự án xác nhận.
- [ ] Cách lấy lại mã PIN khi phụ huynh quên.
  - Cần quyết cách: chưa đăng nhập thì lấy lại PIN thế nào? Gợi ý: nếu có tài khoản phụ huynh thì đăng nhập lại để đặt PIN mới; không có tài khoản thì chỉ còn cách xoá dữ liệu trên máy, phải ghi rõ cho phụ huynh. PIN lưu băm (không lưu chữ rõ).

## Ngôi sao

- [ ] Bấm vào mở cửa hàng đồ trang trí, dùng chung trang với nút "Đồ trang trí".
- [ ] Mỗi món ghi giá; chưa đủ sao thì ghi "Còn thiếu … sao".
  - Hiện tại: đồ trang trí và đổi sao đã có ở chặng 4 (`src/luyen-tap/`, `trang-tri`, màn `TrangTri`). Số sao lấy từ dữ liệu thật.

## Thứ tự làm (do người dùng chọn)

1. Biểu tượng và nút loa.
2. Bảng hồ sơ.
3. Ngôi sao.
4. Lưu câu sai (làm sớm vì trang Ôn tập cần dữ liệu này).
5. Trang Ôn tập.
6. Chấm đỏ.

## Việc cần chủ dự án quyết trước khi làm

1. PIN 4 số hay giữ câu "Bấm vào số"? (đổi quyết định 19/12)
2. Cách lấy lại PIN.
3. Ôn theo kiểu câu hay theo từng câu cụ thể?
4. Mốc ôn: bỏ mốc 14 ngày, còn 1 · 3 · 7?
