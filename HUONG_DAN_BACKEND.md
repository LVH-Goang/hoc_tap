# Hướng dẫn backend "Khu vườn của em" (chặng 1B)

Bản này nối web với Supabase **chạy trên máy bạn**: tài khoản phụ huynh, hồ sơ bé, đồng bộ nhiều máy. Chưa nối dự án thật nào trên mạng, chưa có thanh toán (chặng 6).

Web vẫn học được khi mất mạng hoặc khi máy chủ hỏng. Bé không bao giờ phải chờ máy chủ chấm bài. Build không đặt `VITE_SUPABASE_URL` thì web chỉ lưu trên máy, vẫn có góc phụ huynh (báo cáo, phiếu, sao lưu) nhưng không có đăng nhập, tài khoản, đồng bộ, và không gọi ra mạng.

## 1. Chạy trên máy

Cần Docker Desktop đang chạy.

```bash
npx supabase start
npx supabase status -o env
```

1. Lần đầu `start` tải ảnh Docker, mất vài phút. Lệnh `status` in địa chỉ và khoá thử cục bộ.
2. Tạo file `.env` ở thư mục gốc (đã nằm trong `.gitignore`), theo mẫu `.env.example`:
   - `VITE_SUPABASE_URL` = `API_URL`
   - `VITE_SUPABASE_ANON_KEY` = `PUBLISHABLE_KEY` (hoặc `ANON_KEY`)
   - **Không** chép `SERVICE_ROLE_KEY` hay `SECRET_KEY` vào đâu cả.
3. `npm run dev`, mở web. Có `.env` thì góc phụ huynh có thêm mục đăng nhập tài khoản. Còn file `.env` thì **mọi** lần build đều nối máy chủ trên máy này; trước khi build để đưa lên mạng, đổi tên nó (ví dụ thành `.env.thu`).
4. Hộp thư thử (đọc mã xác minh): http://127.0.0.1:54324. Thư không ra ngoài mạng.
5. Xoá sạch và dựng lại cơ sở dữ liệu: `npx supabase db reset` (xoá hết dữ liệu thử).
6. Sửa `supabase/config.jsonc` (Auth, mẫu thư) thì phải `npx supabase stop` rồi `npx supabase start`. `db reset` không áp dụng cấu hình Auth.
7. Tắt: `npx supabase stop`.

Kiểm tra backend: `npx supabase test db` (quyền và hàm), `npm run test:e2e-1b` (trên trình duyệt; cần đã chạy `npm install` và `npm run cai-trinh-duyet`).

Mọi thư (xác minh, khôi phục mật khẩu, đổi email) gửi **mã số 6 chữ số**, không có link. Lý do: web dùng địa chỉ dạng `#/...`, mà link của Supabase đặt token vào phần `#`, hai thứ đụng nhau.

## 2. Đổi cấu trúc cơ sở dữ liệu

```bash
npx supabase migration new ten_thay_doi
# viết SQL: bảng, khoá ngoại, ràng buộc, chỉ mục, BẬT RLS, chính sách, GRANT
npx supabase db reset
npx supabase gen types typescript --local > src/luu-tru/kieu-csdl.ts
```

- Không sửa migration đã có, chỉ thêm file mới. Không sửa tay trên trang quản lý.
- Mọi bảng mới phải bật RLS và GRANT rõ ràng (cấu hình đặt `auto_expose_new_tables` là false, bảng mới mặc định không mở cho trình duyệt).
- Lệnh `migration new` trên máy này đôi khi treo. Quá một phút thì dừng và tạo file `YYYYMMDDHHMMSS_ten.sql` bằng tay. Đừng để lại file rỗng.

## 3. Các bảng và ai được làm gì

Đ = đọc, T = thêm, S = sửa, X = xoá. Khách = chưa đăng nhập. Chặng 1B chưa có vai trò quản trị.

| Bảng | Khách | Đúng chủ | Nhà khác |
|---|---|---|---|
| `gia_dinh` | không | Đ (tạo tự động khi đăng ký) | không |
| `dong_y` | không | Đ, T (chỉ thêm, không sửa, không xoá) | không |
| `be` | không | Đ, T, S, X | không |
| `luot_hoc`, `tra_loi` | không | Đ | không |
| `tien_do`, `tien_do_may` | không | Đ | không |
| `khu_vuon` | không | Đ | không |
| `bai_hoc`, `cau_hoi` | Đ bản đã duyệt, miễn phí | cùng quyền | cùng quyền |
| `gioi_han` | không | không | không |

Trình duyệt **không ghi thẳng** được vào `luot_hoc`, `tra_loi`, `tien_do`, `tien_do_may`, `khu_vuon`, `bai_hoc`, `cau_hoi`. Việc ghi đi qua hàm `dong_bo_hoc_tap`. Xoá một bé xoá thật mọi dữ liệu học của bé đó.

## 4. Các API

| Tên | Loại | Việc |
|---|---|---|
| `dong_bo_hoc_tap` | RPC | Nhận lượt học và câu trả lời (tối đa 200 câu mỗi lần). Gửi lại cùng UUID không tạo bản trùng, không ghi đè |
| `lay_thay_doi` | RPC | Kéo dữ liệu mới từ máy khác (tối đa 500 dòng mỗi lần) |
| `bao_cao_be` | RPC | Thời gian, số câu, bài vững, bài cần luyện |
| `xuat-du-lieu` | Edge Function | Tải toàn bộ dữ liệu của gia đình thành JSON |
| `xoa-gia-dinh` | Edge Function | Xoá thật toàn bộ. Cần gõ đúng `XOA` và vừa đăng nhập bằng mật khẩu trong 5 phút |

Mã lỗi (mục C15): `HET_PHIEN`, `KHONG_CO_QUYEN`, `CHUA_DONG_Y`, `DU_LIEU_SAI`, `QUA_NHIEU`, `LOI_MAY_CHU`. Dữ liệu của nhà khác trả cùng một kết quả với dữ liệu không tồn tại, nên không lộ ra có hay không.

Chạy hai Edge Function trên máy:

```bash
npx supabase functions serve
```

Cần biến riêng thì `--env-file supabase/functions/.env`. Hàm chỉ nhận yêu cầu từ tên miền trong biến `TEN_MIEN_CHO_PHEP` (mặc định `http://localhost:5173` và `http://localhost:4317`). Khi thử trên máy không cần `functions deploy`.

## 5. Đồng bộ hoạt động thế nào

- Bé học và lưu trên máy trước. Có mạng, đã đăng nhập và phụ huynh đã đồng ý thì tự gửi nền, gom vài giây một lần.
- Mất mạng hoặc lỗi: giữ trong hàng đợi, thử lại giãn dần (5 giây, 10 giây, ... tối đa 5 phút) và thử ngay khi có mạng trở lại.
- Hai máy cùng học: câu trả lời được gộp, không máy nào đè máy nào. Tiến độ gộp bằng `src/luyen-tap/gop.ts`.
- Chưa đồng ý hoặc chưa đăng nhập thì không có yêu cầu nào ra máy chủ.
- Trạng thái đồng bộ hiện trong Tài khoản của phụ huynh, không làm phiền bé.

**Giới hạn đã biết:**
- Số sao khi gộp hai máy lấy số **lớn hơn**, không cộng. Hai máy cùng kiếm sao lúc mất mạng thì tổng sao có thể thấp hơn thực tế. Câu trả lời và bài vững không mất.
- Hai máy cùng sửa hồ sơ một bé lúc mất mạng: máy gửi sau thắng.
- Dòng bị máy chủ từ chối vì sai dữ liệu được đánh dấu `biTuChoi` và giữ trên máy (không đánh dấu đã gửi, không gửi lại, không chặn cả hàng). Trạng thái đồng bộ báo số dòng bị từ chối.
- Bé chỉ lên máy chủ qua "chuyển tiến độ học thử" hoặc khi phụ huynh đã đăng nhập và đồng ý. Nếu phụ huynh chọn không chuyển thì dữ liệu học thử không bị đẩy lên.
- Mỗi bé trên máy thuộc một trong ba loại: bé của tài khoản đang đăng nhập (tự đồng bộ), bé học thử chưa có chủ (chỉ lên tài khoản khi phụ huynh bấm chuyển ở màn Chuyển tiến độ), bé của tài khoản khác (không bao giờ gửi, không bị xoá khi đăng xuất hay xoá gia đình). Lệnh xoá bé lúc mất mạng được xếp hàng kèm tài khoản đã xếp và chỉ gửi dưới quyền tài khoản đó.

## 6. Giới hạn do chủ dự án cần xác nhận

Backend tự đặt các mức sau, hãy xem có hợp không:

- Tối đa 10 bé mỗi nhà, 20 máy mỗi bé.
- Ghi đồng ý: tối đa 10 lần mỗi phút.
- `dong_bo_hoc_tap` 60 lần mỗi 60 giây, `lay_thay_doi` 120 lần, `bao_cao_be` 30 lần.
- `xuat-du-lieu` và `xoa-gia-dinh`: 5 lần mỗi 10 phút.
- Gói gửi lên tối đa 2 MB. `dap_an_be` cắt còn 200 ký tự.

## 7. Sao lưu và khôi phục

- Máy này (chạy lần lượt hai lệnh, đừng dùng dấu `>` trong PowerShell vì làm hỏng file):

  ```bash
  docker exec supabase_db_hoc_tap pg_dump -U postgres -Fc --schema=public --schema=auth -f /tmp/sao-luu.dump postgres
  docker cp supabase_db_hoc_tap:/tmp/sao-luu.dump .
  ```

  File này chứa dữ liệu của bé: cất ngoài thư mục dự án, không gửi cho ai. **Chưa thử khôi phục**, nên chưa được coi là bản sao lưu dùng được.
- Khôi phục thử vào một cơ sở dữ liệu **mới**, không ghi đè dữ liệu đang chạy:

  ```bash
  docker cp sao-luu.dump supabase_db_hoc_tap:/tmp/sao-luu.dump
  docker exec supabase_db_hoc_tap createdb -U postgres khoi_phuc_thu
  docker exec supabase_db_hoc_tap pg_restore -U postgres -d khoi_phuc_thu --no-owner /tmp/sao-luu.dump
  docker exec supabase_db_hoc_tap psql -U postgres -d khoi_phuc_thu -c "select count(*) from auth.users"
  docker exec supabase_db_hoc_tap dropdb -U postgres khoi_phuc_thu
  ```

- Dự án thật: bật sao lưu tự động và **thử khôi phục định kỳ**. Phụ huynh cần được biết dữ liệu còn trong bản sao lưu bao lâu sau khi xoá tài khoản (C13). Số ngày này chưa có vì chưa có dự án thật.

## 8. Khoá bí mật

- Trình duyệt chỉ có khoá công khai. Khoá bí mật (`service_role`, `SECRET_KEY`) chỉ ở Edge Functions, đọc từ biến môi trường, không ghi vào code, log hay tài liệu.
- Kiểm tra bất kỳ lúc nào: `npm run kiem-tra-khoa`. Lệnh tìm trong `dist`, `dist-1b`, `src` và tài liệu, không in giá trị tìm thấy.
- Thư mục `supabase/.temp/` chứa khoá thử cục bộ. Nó nằm trong `.gitignore`, đừng đưa nó lên.
- **Lộ khoá công khai:** không nguy hiểm vì RLS bảo vệ, nhưng đổi nếu thấy bị lạm dụng.
- **Lộ khoá bí mật:** đổi ngay trong trang quản lý dự án, đổi lại biến của Edge Functions, xem nhật ký truy cập, đổi mật khẩu quản trị, và coi mọi dữ liệu có thể đã bị đọc: báo phụ huynh theo quy định.

Rà soát quyền định kỳ: so kết quả của lệnh dưới với bảng ở mục 3.

```sql
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated');
```

## 9. Tách môi trường thử và thật, đưa lên mạng

Chưa làm ở chặng này. Khi làm:

- Tạo dự án thật (bạn tự làm trên trang supabase.com): đăng ký tài khoản; bấm "New project"; chọn vùng Singapore (gần Việt Nam); đặt mật khẩu cơ sở dữ liệu dài và cất riêng. Sau đó vào phần API của dự án, lấy địa chỉ dự án và khoá **công khai** để điền vào `.env` theo mẫu `.env.example`. Khoá bí mật không bao giờ đưa vào `.env` của web. Tên nút trên trang có thể đã đổi.
- Hai dự án Supabase riêng, hai file `.env`, hai bộ khoá, khác `TEN_MIEN_CHO_PHEP`.
- Đưa cấu trúc và hai hàm lên dự án thật (`supabase link`, `supabase db push`, `supabase functions deploy`, rồi `supabase secrets set TEN_MIEN_CHO_PHEP=...`) là việc **bạn** làm trên máy bạn. Các agent không chạy những lệnh này.
- Trước khi mở cho người ngoài, **phải** làm đủ:
  1. Cấu hình dịch vụ gửi email riêng (SMTP). Local dùng hộp thư thử nên thư thật không tới được ai.
  2. Đặt trong Auth của dự án thật cùng giá trị như `supabase/config.jsonc`: mật khẩu tối thiểu 10, bắt xác minh email, giới hạn tần suất, mẫu thư.
  3. Bật CAPTCHA cho đăng ký và đăng nhập.
  4. Đặt `TEN_MIEN_CHO_PHEP` và `site_url` là tên miền thật.
  5. Nhờ người có chuyên môn pháp lý xem chính sách dữ liệu và cách xin đồng ý của phụ huynh (xem mục 6 của `TAI_LIEU_WEB_HOC_TAP.md`). Chính sách trong màn hình đăng ký hiện chỉ là bản thử.

## 10. Rủi ro còn lại

- Hai hàm Edge vẫn nhận yêu cầu không có header Origin nếu phiên hợp lệ. Token mới là rào chính. Muốn bắt buộc có Origin thì thêm vào hàm dùng chung.
- Đổi email và đổi mật khẩu nay bắt nhập mật khẩu hiện tại ở màn hình và `secure_password_change` bật ở backend. Ngoài ra chưa có trần dung lượng dữ liệu mỗi nhà (chỉ giới hạn 10 bé, 200 dòng mỗi lần gửi): người dùng cố ý có thể ghi rất nhiều câu trả lời. Cần đặt trần trước khi mở thật.
- Cổng Kong cục bộ ghi đè header CORS nên chưa kiểm tra được CORS thật của hai hàm trên máy này. Trên Supabase thật cần thử lại.
- **Thử tải** (19/12/2026, `npm run thu-tai`, Supabase trên máy này): 5.000 bé, 1.000.000 câu trả lời. Bảng `tra_loi` 292 MB. Mỗi truy vấn đo 20 lần, có RLS; số là mili giây **trong cơ sở dữ liệu**, chưa gồm mạng. Cột ghi "giữa / lâu nhất".

  | Truy vấn | Bé thường (196 câu) | Bé nặng (20.000 câu) |
  |---|---|---|
  | Danh sách bé | 0,58 / 0,83 | 0,48 / 0,72 |
  | `lay_thay_doi` lần đầu | 4,33 / 6,72 | 10,3 / 14,2 |
  | `lay_thay_doi` không có gì mới | 0,90 / 1,96 | 0,84 / 1,78 |
  | Gửi một lượt 10 câu | 1,52 / 2,47 | 48,7 / 69,9 |
  | `bao_cao_be` 30 ngày | 20,6 / 40,0 | 23,9 / 29,4 |
  | Xuất dữ liệu, trang cuối | 2,00 / 3,62 | 9,86 / 12,6 |
  | Xoá một bé | 1,03 / 1,35 | 12,7 / 51,3 |
- Chưa có người nào dùng thử, chưa chạy trên điện thoại thật.

## 11. Chặng 6: gói học, thanh toán, quản trị (viết 22/12/2026)

**Tình trạng thật:** mã đã viết và test phần logic (`npx vitest run tests/thanh-toan`), nhưng migration `20261222000000_chang_6.sql`, file pgTAP `supabase/tests/database/05_chang_6.test.sql` và ba Edge Function **chưa chạy lần nào** vì Docker tắt khi làm. Việc đầu tiên khi bật Docker: `npx supabase db reset`, `npx supabase test db` (file 01 liệt kê cố định bảng và hàm nên có thể phải cập nhật, file 05 đang dùng `no_plan()`, cần đổi sang `plan(N)`), rồi `npx supabase functions serve`.

**Đi đường nào:** web chỉ gọi `DichVuThanhToan` và `DichVuQuanTri` (`src/luu-tru/thanh-toan.ts`). Bản thật `thanh-toan-supabase.ts`, bản giả lập `thanh-toan-gia-lap.ts` (chỉ khi build có `VITE_THANH_TOAN_GIA_LAP=1`; `npm run test:e2e` tự đặt cờ này; bản phát hành không đặt).

**Luồng trả tiền:** `tao-don-hang` (giá lấy từ bảng `goi`, cùng khoá chống lặp trả đúng đơn cũ) → phụ huynh quét QR → cổng gọi `thong-bao-thanh-toan` (không cần đăng nhập, kiểm chữ ký HMAC-SHA256 `maGiaoDich|maDon|soTien` trước khi chạm cơ sở dữ liệu) → `xu_ly_thong_bao_cong` mở gói khi và chỉ khi: chữ ký đúng, giao dịch chưa xử lý, đơn đang chờ, đúng số tiền, còn hạn. Sai tiền hoặc đến trễ thì vào `cho-kiem-tra`, quản trị cấp gói tay kèm lý do. Hết gói: bài trả phí bị khoá, tiến độ và báo cáo cũ giữ nguyên.

**Việc chủ dự án phải làm trước khi mở thật:**
1. Chọn cổng thanh toán thật, viết nối vào cùng giao diện; đặt `CHU_KY_THONG_BAO_THANH_TOAN`, `SO_TAI_KHOAN_HIEN_THI` (file `.env.example`).
2. Tạo người quản trị đầu tiên bằng SQL (`insert into vai_tro_quan_tri`) và đăng ký TOTP cho tài khoản đó. Chưa có màn hình đăng ký TOTP.
3. Duyệt giá (69 000 đ / 590 000 đ là bản mẫu), điều kiện hoàn tiền (7 ngày, bản mẫu) và cách giữ chứng từ: xoá tài khoản đang xoá luôn đơn và quyền dùng.
4. Điền `EMAIL_HO_TRO` trong `src/thanh-phan/GoiHoc.tsx` (đang rỗng).
5. Chưa có giới hạn tần suất theo IP cho `thong-bao-thanh-toan`; chỉ có kiểm chữ ký và thân tối đa 4 KB.
6. `quan_tri_cap_goi` đổi mọi đơn `cho-kiem-tra` của nhà đó thành `da-tra`; `quan_tri_duyet_bai` đổi cả các câu hỏi cùng mã bài đang chờ duyệt. Xem lại nếu muốn tách.
7. `src/luu-tru/kieu-csdl.ts` chưa sinh lại cho bảng mới.
