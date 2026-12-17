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

## Chia việc

**Thứ tự làm:**

1. Agent chính chốt khung và kiểu dữ liệu chung (`src/kieu.ts`, giao diện của `src/luu-tru`, quy ước tên), chạy `npx tsc --noEmit` sạch rồi mới giao việc.
2. Giao việc song song, **tối đa 3 agent cùng lúc**. Mỗi lời giao ghi: mã bài hoặc màn hình, danh sách file được sửa, mục tài liệu cần đọc, lệnh phải chạy.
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
| `backend` | `supabase/` (trừ `supabase/tests/`), `.env.example`, file đồng bộ trong `src/luu-tru/` được giao đích danh |
| `kiem-thu` | `tests/`, `e2e/`, `supabase/tests/`, `scripts/` |
| `phan-bien` | Không sửa gì |

File dùng chung như `src/toan/cong-cu.ts`, `src/thanh-phan/Hinh.tsx`, `src/kieu-dang.css`: mỗi đợt chỉ một agent được giữ, agent chính chỉ định.

`npm run build` và `npm run test:e2e` cùng ghi vào `dist` và dùng một cổng: mỗi lúc chỉ một agent chạy. Khi làm song song, các agent chỉ chạy `npx tsc --noEmit` và lệnh riêng của mình.

Việc nhỏ chỉ vài file thì agent chính tự làm, không cần giao.

**Skill:** `them-bai-toan`, `them-noi-dung`, `lam-man-hinh`, `them-bang-api`, `kiem-tra-chang`.

## Hiện trạng (16/12/2026, cập nhật hoặc xoá khi đã khác)

- Chặng 1 đủ phần: khung web, 61 bài Toán có bộ sinh đề và bài giảng, máy kiểm tra, test logic, test trình duyệt, `HUONG_DAN.md`. Chặng 1B trở đi chưa bắt đầu.
- Mọi bài còn `cho-duyet`, nên `npm run build:phat-hanh` dừng lại là đúng.
- Việc giáo viên cần quyết: giới hạn lượt nhớ lớp 3 (đang để không quá hai lượt, không liên tiếp), bài hai xe gặp nhau và đuổi nhau ở T5-12, cách gợi ý bài lời văn lớp 1–2.
- Lời giải của mẫu nào đổi câu chữ thì máy kiểm tra có thể báo "KHÔNG ĐỌC ĐƯỢC": sửa cách đọc đề trong `scripts/kiem-tra/lop-N.ts`, không nới luật.
- `anh-chup/` là chỗ để ảnh và file tạm, không phải code. Không chạy `anh-chup/tach.mjs`, lệnh đó ghi đè `src/toan`.
- Chụp ảnh các màn hình: đặt biến `CHUP=1` rồi chạy `npm run test:e2e -- chup`.
- Đang làm qua đêm: xem `KE_HOACH_DEM.md` để biết việc đang dở.
