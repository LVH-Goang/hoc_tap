# Khu vườn của em: web học tập lớp 1–5

Bé chọn lớp, học một bài ngắn, làm 10 câu, được chấm và giải thích ngay. Câu sai được ôn lại những ngày sau.

Yêu cầu đầy đủ nằm ở `TAI_LIEU_WEB_HOC_TAP.md` (gọi tắt là "tài liệu"). Chỉ đọc mục cần cho việc đang làm; tìm bằng `grep -n "^## \|^### " TAI_LIEU_WEB_HOC_TAP.md`.

| Cần biết | Mục |
|---|---|
| Phạm vi từng chặng | C10; điều kiện xong ở Phần A mục 4 |
| Kiến thức từng lớp | B1 Toán, B2 Tiếng Việt, B3 môn khác, B4 Tiếng Anh |
| Công nghệ, thư mục, kiểu dữ liệu | C2, C3, C4 |
| Sinh đề, nội dung, luyện tập | C5, C6, C7 |
| Giao diện | C8, C8b, C13b |
| Trò chơi và công cụ, Tiếng Anh | C9b, C9c |
| Backend, thanh toán, API | C13, C14, C15 |
| Test và tự xem lại | C11, C12 |

## Lệnh

| Lệnh | Dùng để |
|---|---|
| `npm run dev` | Mở web khi đang làm |
| `npm run build` | Kiểm tra kiểu rồi đóng gói vào `dist` |
| `npm test` | Test logic, thư mục `tests/` |
| `npm run kiem-tra-toan` | Mỗi bài Toán 500 câu, tính lại đáp án độc lập |
| `npm run xem-cau -- T3-10 10` | In câu hỏi mẫu để đọc như học sinh |
| `npm run test:e2e` | Build rồi test trên trình duyệt, thư mục `e2e/` |
| `npm run sao-luu` | Sao lưu cơ sở dữ liệu trên máy này vào `ban-luu/`, tự khôi phục thử |
| `npm run build:phat-hanh` | Bản phát hành, phải dừng nếu còn nội dung chưa duyệt |

Có thêm sau: `npm run kiem-tra-noi-dung` (chặng 2), `npx supabase db reset` và `npx supabase test db` (chặng 1B, cần Docker đang chạy).

## Quy tắc bắt buộc

1. Làm đúng chặng được giao, giữ nguyên những gì chặng trước đã chạy được.
2. Đúng kiến thức quan trọng hơn nhiều tính năng. Giữ đúng phạm vi ở Phần B.
3. Không sửa hoặc xoá test chỉ để cho qua. Test sai thì nêu lý do rồi mới sửa.
4. Không tự đổi nội dung sang `da-duyet`. Chỉ người duyệt được đổi.
5. Tự viết nội dung, không chép sách, truyện, thơ, đề, tranh hay file nghe có sẵn.
6. Màn hình chỉ đọc ghi qua `src/luu-tru`, không gọi thẳng IndexedDB hay Supabase.
7. Chưa đăng nhập thì không gọi tên miền khác. Không quảng cáo, không công cụ theo dõi, không gọi AI khi bé đang dùng.
8. Không đưa web lên mạng, không nối Supabase hay cổng thanh toán thật, không hỏi key. Không ghi khoá bí mật vào code.
9. Không sửa file ngoài thư mục này.
10. Giao diện, tên biến và chú thích bằng tiếng Việt. Số viết kiểu Việt Nam: `3,5`, `12 000`, `×`, `:`.
11. Báo thật: lệnh nào chưa chạy, phần nào chưa kiểm tra thì nói rõ.
12. Giao diện nào làm ra hay sửa cũng phải đẹp và tạo hứng khởi, không để kiểu mặc định: bố cục rõ, theo đúng `PHONG_CACH.md` (chủ dự án chọn kiểu vui, nhiều màu ngày 26/12/2026, thay kiểu phẳng 24/12). Đẹp bằng bố cục, không rải hình trang trí lặp lại. Chụp ảnh tự xem trước khi báo xong.

## Chia việc

**Thứ tự làm:**

1. Agent chính chốt khung và kiểu dữ liệu chung (`src/kieu.ts`, giao diện của `src/luu-tru`, quy ước tên), chạy `npx tsc --noEmit` sạch rồi mới giao việc.
2. Giao việc song song, **tối đa 6 agent cùng lúc** (vẫn chỉ một agent chạy `build` hoặc e2e). Mỗi lời giao ghi: mã bài hoặc màn hình, danh sách file được sửa, mục tài liệu cần đọc, lệnh phải chạy.
3. **Hai agent không sửa cùng một file.** Hai agent cùng loại thì chia theo lớp hoặc theo màn hình, ghi rõ tên file của từng bên.
4. Agent cần sửa file không thuộc phần mình thì dừng phần đó và báo lại, không tự sửa.
5. Agent chính ghép lại và tự chạy **toàn bộ** lệnh kiểm tra, không chỉ tin báo cáo.
6. Agent `phan-bien` xem. Sửa hết lỗi nặng, chạy lại kiểm tra rồi mới báo xong.

**Ai sửa thư mục nào:**

| Agent | Được sửa |
|---|---|
| Agent chính | `src/kieu.ts`, `src/main.tsx`, `src/vuon.tsx`, `src/luyen-tap/`, `src/luu-tru/`, các `index.ts`, `package.json`, file cấu hình, `HUONG_DAN*.md`, `CLAUDE.md`, `.claude/` |
| `giao-dien` | `src/trang/`, `src/thanh-phan/`, `src/cau-hoi/`, `src/kieu-dang.css`, `index.html`, `public/` |
| `toan` | `src/toan/` (trừ `index.ts`), `src/noi-dung/toan-lop-*.json` |
| `noi-dung` | `src/noi-dung/` (trừ `index.ts` và `toan-lop-*.json`) |
| `backend` | `supabase/` (trừ `supabase/tests/`), `.env.example`, `src/luu-tru/dong-bo.ts`, `src/luu-tru/tai-khoan-supabase.ts` và file khác trong đó được giao đích danh |
| `kiem-thu` | `tests/`, `e2e/`, `supabase/tests/`, `scripts/` |
| `chay-kiem-tra` | Không sửa gì, chỉ chạy lệnh |
| `phan-bien` | Không sửa gì |

File dùng chung như `src/toan/cong-cu.ts`, `src/thanh-phan/Hinh.tsx`, `src/kieu-dang.css`: mỗi đợt chỉ một agent được giữ, agent chính chỉ định.

`npm run build` và `npm run test:e2e` cùng ghi vào `dist` và dùng một cổng: mỗi lúc chỉ một agent chạy. Khi làm song song, các agent chỉ chạy `npx tsc --noEmit` và lệnh riêng của mình.

Việc nhỏ chỉ vài file thì agent chính tự làm, không cần giao. Việc đụng từ hai phần trở lên thì làm theo skill `chia-viec`; sửa lỗi về dữ liệu, đăng nhập, đồng bộ hay đáp án thì theo `sua-loi`.

**Skill:** `chia-viec`, `sua-loi`, `them-bai-toan`, `them-noi-dung`, `lam-man-hinh`, `them-bang-api`, `kiem-tra-chang`.

## Hiện trạng (24/12/2026, cập nhật hoặc xoá khi đã khác)

- Chặng 1 đủ phần: khung web, 61 bài Toán có bộ sinh đề và bài giảng, máy kiểm tra, test logic, test trình duyệt, `HUONG_DAN.md`; phản biện không có lỗi Nặng.
- Chặng 1B xong (18/12/2026) trên Supabase cục bộ, chưa nối dự án thật. Lệnh: `npm run test:e2e-1b` (hoặc `node scripts/chay-1b.mjs`), `npx supabase test db`, `npm run kiem-tra-khoa`. Trước khi cho người ngoài dùng còn: pháp lý, SMTP và CAPTCHA, máy điện thoại thật, thử tải. Việc mở: xem `KE_HOACH_DEM.md` mục Nhật ký.
- Chặng 2, 3 đã làm nhưng chưa ghi xong. Chặng 4 đã làm (18/12/2026), đang kiểm chứng; chi tiết và việc cần quyết ở `KE_HOACH_DEM.md`. Chặng 5 đã làm (18/12/2026): 40 bài và 10 bài ôn Tiếng Anh, tranh từ vựng, bài học 5 bước; đang kiểm chứng. Chặng 6 đã viết (22/12/2026): hợp đồng `src/luu-tru/thanh-toan.ts`, migration `20261222000000_chang_6.sql`, ba Edge, cổng giả lập, 7 màn hình (`ThanhToan*`, `QuanTri*`), test logic và e2e quản trị qua; ngày 24/12/2026 đã chạy migration, `npx supabase test db`, `node scripts/thu-edge-chang-6.mjs` và đăng nhập quản trị bằng TOTP thật (`e2e-1b/quan-tri.spec.ts`) trên máy này. Web đang miễn phí. Bán gói bật bằng một biến `VITE_BAT_THANH_TOAN=1` trong `.env` (`src/luu-tru/bat-thanh-toan.ts`): mua bằng mã VietQR, nhận báo có từ SePay, khoá bài từ bài thứ 4 mỗi môn (`src/luyen-tap/khoa-goi.ts`, `src/goi-hoc.tsx`); đã thử trọn luồng với Supabase cục bộ (`BAN_GOI=1 node scripts/chay-1b.mjs`), chưa thử ngân hàng thật. Sau `npx supabase start` phải `docker stop supabase_edge_runtime_hoc_tap` trước khi chạy `thu-edge-chang-6.mjs`. Xem `HUONG_DAN_BACKEND.md` mục 11. `npm run test:e2e` build có `VITE_THANH_TOAN_GIA_LAP=1`; `build:phat-hanh` chặn nếu bản giả lập lọt vào `dist`. Muốn xem màn phụ huynh 11–14 không cần Supabase: build với cờ đó và đặt `localStorage["gia-lap-tai-khoan"]="1"`.
- Mở rộng 24/12/2026: 70 bài Toán (B2b), Tiếng Việt 12 bài mỗi lớp (B2b), Tự nhiên và Xã hội, Khoa học, Tin học (B3b, file `*-them.json`), Kế hoạch hôm nay, kiểm tra đầu vào, Sổ câu sai (C9d). Phạm vi B2b, B3b do AI đề xuất, giáo viên phải đối chiếu.
- Mỗi máy và mỗi gia đình tối đa 3 bé (`TOI_DA_BE` ở `src/luu-tru/kieu-luu.ts` và migration `20261224000000_toi_da_3_be.sql`); nơi đã có hơn 3 bé vẫn giữ, chỉ không thêm được.
- Tài khoản phụ huynh (24/12/2026): đăng ký bằng tên và mật khẩu, không email; quên thì tự đặt lại bằng mã khôi phục; quản trị cấp tài khoản và tích VIP ở `/quan-tri/tai-khoan`; tạo quản trị trên máy này bằng `npm run tao-quan-tri -- <ten>`. Chi tiết: `HUONG_DAN_BACKEND.md` mục 11.
- Giấy khen (học xong môn, xong lớp, đủ 12 ngày trong tháng), Thưởng tháng (`/thuong-thang`, `/quan-tri/thuong`) và Báo cáo quản trị (`/quan-tri/bao-cao`) làm ngày 24/12/2026. Chi tiết: `HUONG_DAN_BACKEND.md` mục 11.
- Khoá bài ở máy chủ (24/12/2026): bản bán gói không đóng nội dung trả phí (trừ Toán) vào web, Edge Function `noi-dung-tra-phi` mới gửi. Tách ở `scripts/tach-noi-dung.ts`, plugin trong `vite.config.ts`, ghép lại ở `src/noi-dung/index.ts`; đưa web lên thì đưa cả hàm. Chi tiết: `HUONG_DAN_BACKEND.md` mục 11.
- Trang quản trị mở rộng (24/12/2026): tổng quan, chi tiết nhà, khoá, xoá, hoàn tiền, giá gói, thông báo, nhật ký. Mục soạn câu hỏi trên web đã làm rồi bỏ theo ý chủ dự án (25/12/2026): câu hỏi nằm trong `src/noi-dung`, cần thêm thì chủ dự án nhờ Claude soạn (skill `them-noi-dung`); bản cất ở `anh-chup/cat-them-cau-hoi`. Chi tiết: `HUONG_DAN_BACKEND.md` mục 11.
- Báo câu sai (`/phu-huynh/bao-cau`, `/quan-tri/cau-bao`), cài và đổi mã xác thực trên web (`/quan-tri/ma-xac-thuc`), sao lưu hằng ngày (`npm run sao-luu`) làm ngày 25/12/2026. Trên máy này dùng `npx supabase migration up`, không chạy `db reset`: cơ sở dữ liệu có tài khoản chủ dự án tự tạo. Chi tiết: `HUONG_DAN_BACKEND.md` mục 7 và 11.
- `npm run test:e2e` đóng gói bản giả lập vào `dist-thu`, không còn ghi đè `dist`.
- Địa chỉ web không có `#` (BrowserRouter, `base: "/"`): nơi đặt web phải trả `index.html` cho mọi đường dẫn. Trong e2e, `page.goto` nay là tải lại trang; muốn đổi màn hình mà giữ phiên trong bộ nhớ thì dùng `diToi` ở `e2e/chung.ts`.
- Máy ít RAM: chạy lần lượt từng bộ e2e; `khong-tran` thỉnh thoảng hỏng vì `index-*.js` bị huỷ giữa lúc chuyển trang (chưa tái hiện được), chạy lại với `--workers=2`.
- Mọi bài còn `cho-duyet`, nên `npm run build:phat-hanh` dừng lại là đúng.
- Việc giáo viên cần quyết: giới hạn lượt nhớ lớp 3 (đang để không quá hai lượt, không liên tiếp), bài hai xe gặp nhau và đuổi nhau ở T5-12, cách gợi ý bài lời văn lớp 1–2.
- Lời giải của mẫu nào đổi câu chữ thì máy kiểm tra có thể báo "KHÔNG ĐỌC ĐƯỢC": sửa cách đọc đề trong `scripts/kiem-tra/lop-N.ts`, không nới luật.
- `anh-chup/` là chỗ để ảnh và file tạm, không phải code. Không chạy `anh-chup/tach.mjs`, lệnh đó ghi đè `src/toan`.
- Chụp ảnh các màn hình: đặt biến `CHUP=1` rồi chạy `npm run test:e2e -- chup`.
- Đang làm qua đêm: xem `KE_HOACH_DEM.md` để biết việc đang dở.
