# Hướng dẫn backend "Khu vườn của em" (chặng 1B)

Bản này nối web với Supabase **chạy trên máy bạn**: tài khoản phụ huynh, hồ sơ bé, đồng bộ nhiều máy. Gói học, thanh toán và trang quản trị ở mục 11. Chưa nối dự án thật nào trên mạng.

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

Mọi thư (xác minh, khôi phục mật khẩu, đổi email) gửi **mã số 6 chữ số**, không có link. Lý do: không để token nằm trong địa chỉ web hay lịch sử trình duyệt.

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

Đ = đọc, T = thêm, S = sửa, X = xoá. Khách = chưa đăng nhập. Bảng này là của chặng 1B; vai trò quản trị ở mục 11.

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
| `bao_cau` | không | Đ (ghi qua hàm `gui_bao_cau`) | không |

Trình duyệt **không ghi thẳng** được vào `luot_hoc`, `tra_loi`, `tien_do`, `tien_do_may`, `khu_vuon`, `bai_hoc`, `cau_hoi`. Việc ghi đi qua hàm `dong_bo_hoc_tap`. Xoá một bé xoá thật mọi dữ liệu học của bé đó.

## 4. Các API

| Tên | Loại | Việc |
|---|---|---|
| `dong_bo_hoc_tap` | RPC | Nhận lượt học và câu trả lời (tối đa 200 câu mỗi lần). Gửi lại cùng UUID không tạo bản trùng, không ghi đè |
| `lay_thay_doi` | RPC | Kéo dữ liệu mới từ máy khác (tối đa 500 dòng mỗi lần) |
| `gui_bao_cau` | RPC | Phụ huynh báo một câu sai. Tối đa 20 lần trong 10 phút, 30 câu đang chờ mỗi nhà |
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

- Tối đa 3 bé mỗi nhà (từ 24/12/2026, trước đây 10), 20 máy mỗi bé.
- Ghi đồng ý: tối đa 10 lần mỗi phút.
- `dong_bo_hoc_tap` 60 lần mỗi 60 giây, `lay_thay_doi` 120 lần, `bao_cao_be` 30 lần.
- `xuat-du-lieu` và `xoa-gia-dinh`: 5 lần mỗi 10 phút.
- Gói gửi lên tối đa 2 MB. `dap_an_be` cắt còn 200 ký tự.

## 7. Sao lưu và khôi phục

- **Sao lưu ngay:** `npm run sao-luu`. File nằm ở `ban-luu/` (git bỏ qua), giữ 14 bản mới nhất. Mỗi lần xong, lệnh tự khôi phục thử vào một cơ sở dữ liệu tạm và đếm lại từng bảng; thiếu dữ liệu thì bỏ file đó và báo hỏng.
- **Tự chạy hằng ngày:** gõ một lần `npm run sao-luu -- --hang-ngay`. Windows sẽ chạy lúc 20 giờ mỗi ngày, máy tắt giờ đó thì chạy khi mở lại. Docker phải đang mở. Kết quả từng lần ở `ban-luu/nhat-ky.txt`, nên thỉnh thoảng mở xem. Bỏ hẹn: `npm run sao-luu -- --bo-hang-ngay`.
- **Bản lưu đang nằm cùng ổ với dữ liệu gốc:** hỏng ổ là mất cả hai. Muốn cất ổ khác thì trong PowerShell gõ `$env:SAO_LUU_THU_MUC="E:\sao-luu-vuon"` rồi hẹn giờ lại, hoặc tự chép `ban-luu/` sang USB. File có dữ liệu của bé, mật khẩu đã băm và khoá của mã xác thực, không gửi cho ai. Phiên đăng nhập không nằm trong file, nên khôi phục xong mọi người phải đăng nhập lại.
- **Lấy lại dữ liệu:** thử vào một cơ sở dữ liệu mới trước, không ghi đè lên dữ liệu đang chạy. Chép đè lên dữ liệu đang chạy thì chưa thử bao giờ.

  ```bash
  docker cp ban-luu/<ten-file>.dump supabase_db_hoc_tap:/tmp/ban-luu.dump
  docker exec supabase_db_hoc_tap createdb -U postgres -T template0 khoi_phuc_thu
  docker exec supabase_db_hoc_tap psql -U postgres -d khoi_phuc_thu -c "drop schema public; create schema extensions; create extension pgcrypto with schema extensions; create extension \"uuid-ossp\" with schema extensions"
  docker exec supabase_db_hoc_tap pg_restore -U postgres -d khoi_phuc_thu --no-owner --no-privileges /tmp/ban-luu.dump
  docker exec supabase_db_hoc_tap psql -U postgres -d khoi_phuc_thu -c "select count(*) from auth.users"
  docker exec supabase_db_hoc_tap dropdb -U postgres khoi_phuc_thu
  ```

- Sao lưu dự án thật từ máy bạn: đặt `SUPABASE_DB_URL` cho cửa sổ lệnh rồi `npm run sao-luu -- --du-an-that`. Cách này chưa thử vì chưa có dự án thật.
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
- Web build ở đâu thì đặt mọi biến `VITE_...` ở đó. File `.env` không lên git, nên build trên Cloudflare phải ghi các biến này vào phần biến lúc build của Cloudflare; quên thì ra bản miễn phí, không có tài khoản.
- Đưa cấu trúc và mọi hàm trong `supabase/functions/` lên dự án thật (`supabase link`, `supabase db push`, `supabase functions deploy`, rồi `supabase secrets set TEN_MIEN_CHO_PHEP=...`) là việc **bạn** làm trên máy bạn. Các agent không chạy những lệnh này.
- Trước khi mở cho người ngoài, **phải** làm đủ:
  1. Chỉ khi đặt `VITE_DANG_KY_EMAIL=1`: cấu hình dịch vụ gửi email riêng (SMTP), và bật "Secure email change" (xác nhận ở cả hộp thư cũ và mới); web hiện chỉ nhập mã ở hộp thư mới nên phải sửa màn Đổi email trước. Không dùng email thì tắt "Allow new users to sign up" trong Auth: phụ huynh vẫn đăng ký được qua hàm `dang-ky`, còn người lạ không giữ chỗ tên bằng cách gọi thẳng máy chủ.
  2. Đặt trong Auth của dự án thật cùng giá trị như `supabase/config.jsonc`: mật khẩu tối thiểu 10, bắt xác minh email, giới hạn tần suất, mẫu thư.
  3. CAPTCHA cho đăng ký và đăng nhập: **chưa bật được**, web và hàm chưa có phần này nên bật trong Supabase là không ai đăng nhập được. Phải lập trình thêm trước.
     Thử luôn giới hạn 5 lượt mỗi mạng: gọi hàm `dang-ky` với tiêu đề `X-Forwarded-For` tự đặt, xem máy chủ thật có bỏ qua nó không. Nếu không bỏ qua thì phải đổi cách lấy địa chỉ trong `_shared/tai-khoan-cap.ts`.
  4. Đặt `TEN_MIEN_CHO_PHEP` và `site_url` là tên miền thật.
  5. Nhờ người có chuyên môn pháp lý xem chính sách dữ liệu và cách xin đồng ý của phụ huynh (xem mục 6 của `TAI_LIEU_WEB_HOC_TAP.md`). Chính sách trong màn hình đăng ký hiện chỉ là bản thử.

## 10. Rủi ro còn lại

- Hai hàm Edge vẫn nhận yêu cầu không có header Origin nếu phiên hợp lệ. Token mới là rào chính. Muốn bắt buộc có Origin thì thêm vào hàm dùng chung.
- Đổi email và đổi mật khẩu nay bắt nhập mật khẩu hiện tại ở màn hình và `secure_password_change` bật ở backend. Ngoài ra chưa có trần dung lượng dữ liệu mỗi nhà (chỉ giới hạn 3 bé, 200 dòng mỗi lần gửi): người dùng cố ý có thể ghi rất nhiều câu trả lời. Cần đặt trần trước khi mở thật.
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

## 11. Chặng 6: gói học, thanh toán, quản trị (viết 22/12/2026, chạy thử 24/12/2026)

**Tình trạng thật (24/12/2026), chỉ trên Supabase cục bộ, cổng thanh toán giả lập:**
- Đã chạy: migration `20261222000000_chang_6.sql` (`npx supabase db reset`), pgTAP 891/891 (`npx supabase test db`), ba Edge Function của chặng 6 cùng `xuat-du-lieu` (`node scripts/thu-edge-chang-6.mjs`, 86 ca, 30 giây đến 2 phút tuỳ máy, tự bật và tự tắt hàm).
- Đã thử bước nhập mã TOTP thật của quản trị, cả ở API (`thu-edge-chang-6.mjs`) và trên màn hình web (`node scripts/chay-1b.mjs quan-tri`). `supabase start` tự bật container hàm; trước khi chạy `thu-edge-chang-6.mjs` thì `docker stop supabase_edge_runtime_hoc_tap`, vì kịch bản cần khoá thử của riêng nó.
- Đã thử mua gói trọn luồng trên trình duyệt với máy chủ cục bộ: `BAN_GOI=1 node scripts/chay-1b.mjs` (test đứng vai SePay, không có ngân hàng thật).
- Chưa thử: ứng dụng ngân hàng thật quét mã, SePay thật gọi tới.

### Bật và tắt bán gói

Một công tắc trong `.env` ở thư mục gốc, đổi xong thì build lại:

| `VITE_BAT_THANH_TOAN` | Web |
|---|---|
| để trống (đang dùng) | Miễn phí: mọi bài mở, không có mục Gói học, giá hay đơn hàng |
| `1` | Phụ huynh mua được gói. Mỗi môn mỗi lớp mở 3 bài đầu, bài sau cần gói. Đề kiểm tra, trò chơi, công cụ, báo cáo vẫn mở, nhưng các môn ngoài Toán chỉ có câu của bài miễn phí (xem dưới) |

Số bài miễn phí ở `SO_BAI_MIEN_PHI` trong `src/luyen-tap/so-bai-mien-phi.ts`. Tắt công tắc khi đã có người mua thì hạn gói của họ vẫn còn ở máy chủ, bật lại là dùng tiếp; tiền chuyển muộn vẫn được ghi nhận.

**Khoá bài ở máy chủ (24/12/2026).** Khi bật công tắc và có hai biến Supabase, `npm run build` không đóng bài giảng và câu hỏi của bài cần gói vào web. Chúng được ghi ra `supabase/functions/noi-dung-tra-phi/goi.json` (không đưa vào git); Edge Function `noi-dung-tra-phi` tự kiểm tra gói rồi mới gửi. Máy của bé cất lại một bản nên mất mạng vẫn học.
- Mỗi lần đưa web lên phải đưa cả hàm này lên cùng lúc: trên máy mình, đúng bản code sẽ đưa lên, chạy `npm run tao-noi-dung-tra-phi` rồi `npx supabase functions deploy noi-dung-tra-phi`. Build trên Cloudflare cũng phải làm bước này, vì file nó tạo ra không về máy mình. Quên thì bài sửa hoặc thêm mới không tới được nhà đã mua.
- Build tự dừng nếu còn mã câu trả phí nào lọt vào web.
- Riêng Toán chỉ khoá ở giao diện: đề Toán do bộ sinh chạy trên máy của bé tạo ra, người rành kỹ thuật vẫn mở được.
- Nhà đã mua vẫn có thể chép lại nội dung đã tải; không có cách nào chặn hẳn. Hết gói thì bài khoá lại, bản đã tải vẫn nằm trên máy để ôn các câu cũ.
- Nhà chưa mua: đề kiểm tra và phiếu của các môn ngoài Toán chỉ lấy câu từ bài miễn phí. Trò chơi vẫn đủ ván vì có kho từ và câu riêng (Săn chính tả, Xếp câu, Bắt chữ), chỉ bớt phần câu mượn từ bài học.
- Giáo viên xem thử bài cần gói thì đăng nhập góc phụ huynh bằng một tài khoản có VIP.
- `npm run dev` và bản miễn phí vẫn có đủ nội dung. Chỉ chạy hàm mà chưa build thì tạo file bằng `npm run tao-noi-dung-tra-phi`.

**Lần đầu bật thì làm theo thứ tự (chủ dự án tự làm, cần tài khoản ngân hàng):**
1. Có dự án Supabase thật, đã chạy migration và đưa các hàm lên.
2. Đăng ký SePay (sepay.vn), nối tài khoản ngân hàng nhận tiền. Nên dùng tài khoản riêng: mọi khoản vào không có mã đơn đều hiện ở danh sách chờ xử lý.
3. Ở SePay, đặt mẫu mã thanh toán: tiền tố `KV`, phần sau 10 ký tự, gồm số và chữ.
4. Ở SePay, tạo webhook: địa chỉ `https://<dự án>.supabase.co/functions/v1/thong-bao-thanh-toan`, sự kiện có tiền vào, xác thực **HMAC-SHA256**, khoá bí mật là một chuỗi ngẫu nhiên từ 32 ký tự.
5. Đặt bốn biến ở máy chủ bằng `supabase secrets set`: `MA_NGAN_HANG_NHAN`, `SO_TAI_KHOAN_NHAN`, `TEN_CHU_TAI_KHOAN_NHAN`, `CHU_KY_THONG_BAO_THANH_TOAN` (đúng khoá ở bước 4). Thêm tên miền web vào `TEN_MIEN_CHO_PHEP`.
6. Tạo người quản trị trên dự án thật (xem "Tài khoản cấp sẵn và VIP"): không có quản trị thì không xử lý được đơn chuyển sai tiền.
7. Đặt `VITE_BAT_THANH_TOAN=1` và `VITE_EMAIL_HO_TRO` ở nơi build web, đưa hàm `noi-dung-tra-phi` lên, rồi build.
8. Tự mua một gói bằng tiền thật để thử trước khi mở cho phụ huynh.

**Giới hạn của việc khoá:** Toán chỉ khoá ở giao diện; môn khác máy chủ chỉ gửi khi nhà còn gói (xem "Khoá bài ở máy chủ" ở trên).

### Thưởng tháng và báo cáo

- **Thưởng tháng** (chỉ hiện khi bật bán gói). Phụ huynh vào Góc phụ huynh, mục Thưởng tháng, tích "Cho bé tham gia": bé có mã 4 số. Bé học đủ 12 ngày trong tháng (ngày nào làm từ 10 câu thì tính) là đủ điều kiện.
- Đầu tháng sau, quản trị mở `/quan-tri/thuong`, chọn mỗi khối một bé. Nhà của bé được cộng 30 ngày. Trao rồi không đổi được. Số ngày học do máy của bé gửi lên nên có thể bị sửa: nhắn hỏi phụ huynh trước khi trao.
- Nhà khác chỉ thấy biệt danh, mã, lớp của bé được thưởng, và chỉ khi bé còn tham gia.
- Trước khi mở cho người ngoài: hỏi luật sư chương trình thưởng này có phải thông báo hay đăng ký với cơ quan nhà nước không.
- **Báo cáo** ở `/quan-tri/bao-cao`: số nhà, số bé học, lượt làm bài 30 ngày, bài hay sai, tiền gói đã nhận. Chỉ số tổng, không có tên bé. Chỉ đếm bé đã đồng bộ lên tài khoản; bé học không đăng nhập thì không thấy.
- Bảng `thuong_tham_gia`, `thuong_thang`; hàm `thuong_cua_toi`, `thuong_dat_tham_gia`, `quan_tri_ds_thuong`, `quan_tri_trao_thuong`, `quan_tri_bao_cao`. Test: pgTAP 07 và 08, `e2e/thuong-bao-cao.spec.ts`.

### Các mục khác của trang quản trị

- **Tổng quan**: việc đang chờ. **Giá gói học**: sửa giá, số ngày, ngừng bán (đơn cũ giữ giá cũ). **Thông báo**: tin ở Góc phụ huynh, tối đa 3 tin cùng lúc. **Nhật ký**: ai làm gì, lúc nào.
- **Chi tiết nhà** (bấm tên tài khoản): khoá, mở khoá, sửa ghi chú, hoàn tiền, xoá. Hoàn tiền chỉ đánh dấu và trừ những ngày chưa dùng; bạn tự chuyển tiền.
- **Xoá tài khoản** không lấy lại được. Đơn của nhà đó cũng mất khỏi báo cáo doanh thu, nhật ký chỉ giữ tên tài khoản, số đơn và tổng tiền. Hỏi luật sư về việc giữ tên này và chứng từ.
- Danh sách tài khoản và đơn hàng tải về được bằng nút Excel.

### Câu bị báo sai

- Phụ huynh đã đăng nhập bấm "Ba mẹ thấy câu này sai?" ở phần xem cách làm hoặc Sổ câu sai, qua PIN, chọn ý rồi gửi. Web gửi câu hỏi và câu trả lời, không gửi tên bé.
- Quản trị và giáo viên xem ở `/quan-tri/cau-bao`. Các lần báo cùng một mẫu câu gom thành một dòng, nhiều nhà báo xếp trước.
- Trang này không sửa được câu. Bấm "Chép cho người soạn", dán cho Claude để sửa trong `src/noi-dung` hoặc `src/toan`, ra bản web mới rồi mới bấm "Đã sửa".

### Mã xác thực của quản trị

- **Cài lần đầu trên web:** ở `/quan-tri` bấm "Chưa cài mã xác thực?", gõ tên và mật khẩu, quét QR. Chỉ tài khoản có vai trò mà chưa có mã nào mới làm được, nên hãy cài ngay sau khi đặt vai trò: trước lúc đó ai biết mật khẩu cũng cài được.
- **Đổi điện thoại:** `/quan-tri/ma-xac-thuc`, thêm máy mới trước, rồi gỡ máy cũ bằng mã của máy còn giữ. Nên có hai máy. Trang quản trị đang mở sẵn bằng mã của máy cũ còn dùng được tối đa 1 giờ sau khi gỡ.
- **Mất hết điện thoại:** `npm run tao-quan-tri -- <ten> --go-ma`, rồi cài lại như lần đầu.

### Tài khoản cấp sẵn và VIP

- **Tạo quản trị đầu tiên trên máy này:** `npm run tao-quan-tri -- <ten>` (Supabase cục bộ phải đang chạy). Lệnh in mật khẩu và mã QR cho ứng dụng xác thực đúng một lần. Vào ở `/quan-tri`. File `.env` phải có hai biến Supabase, không thì `/quan-tri` về trang chủ.
- **Tạo quản trị trên dự án thật** (bạn tự chạy trên máy mình): trong PowerShell gõ `$env:SUPABASE_URL="..."; $env:SUPABASE_ANON_KEY="..."; $env:SUPABASE_SERVICE_ROLE_KEY="..."`, rồi `npm run tao-quan-tri -- <ten> --du-an-that`. Lệnh tạo tài khoản kèm mã hai lớp trước, rồi in một câu SQL để dán vào SQL Editor đặt vai trò. Xong thì đóng cửa sổ đó. Đừng ghi khoá bí mật vào file nào. Cách này mới thử với máy chủ trên máy.
- **Cấp tài khoản không cần email:** trang quản trị, mục Tài khoản. Máy chủ lưu tên dưới dạng `ten@phu-huynh.invalid`, địa chỉ này không có thật nên không thư nào được gửi. Quản trị đặt lại được mật khẩu; mật khẩu và mã khôi phục chỉ hiện một lần, mọi máy đang dùng tài khoản đó bị đăng xuất.
- **Phụ huynh tự đăng ký bằng tên:** Edge `dang-ky`, không cần email. Mỗi mạng 5 lượt một giờ, cả web 300 lượt một giờ, đếm riêng với quên mật khẩu. Trước khi mở cho người ngoài phải thêm CAPTCHA.
- **Quên mật khẩu tự làm:** đăng ký xong web đưa một mã khôi phục (ví dụ `K7MW-P3XD-9HQA`). Gõ tên, mã và mật khẩu mới là xong, rồi nhận mã khác; mã chỉ dùng một lần (Edge `quen-mat-khau`, máy chủ chỉ giữ bản băm). Mất mã mà còn mật khẩu thì lấy mã mới ở màn Tài khoản. Đổi mật khẩu thì mã cũng đổi theo. Mất cả hai thì nhắn chỗ ghi ở `VITE_LIEN_HE`, quản trị đặt lại.
- `VITE_DANG_KY_EMAIL=1`: cho thêm cách đăng ký và lấy lại mật khẩu bằng email, chỉ bật khi đã có SMTP.
- **VIP:** tích ở từng tài khoản (cả người tự đăng ký bằng email). Nhà VIP học mọi bài, không có ngày hết hạn, không bị mời mua. Bỏ tích thì về như cũ, gói đã mua vẫn còn. Máy của bé nhớ VIP 30 ngày để học lúc mất mạng, có mạng là hỏi lại.
- Bảng `tai_khoan_cap`, `vip`; hàm `quan_tri_ds_tai_khoan`, `quan_tri_dat_vip`; Edge `quan-tri-tai-khoan`, `dang-ky`, `quen-mat-khau`. Việc quản trị chỉ vai `quan-tri` đã qua hai lớp dùng được, mọi việc ghi nhật ký.

**Đi đường nào:** web chỉ gọi `DichVuThanhToan` và `DichVuQuanTri` (`src/luu-tru/thanh-toan.ts`). Bản thật `thanh-toan-supabase.ts`, bản giả lập `thanh-toan-gia-lap.ts` (chỉ khi build có `VITE_THANH_TOAN_GIA_LAP=1`; `npm run test:e2e` tự đặt cờ này; bản phát hành không đặt).

**Luồng trả tiền:** `tao-don-hang` (giá lấy từ bảng `goi`, cùng khoá chống lặp trả đúng đơn cũ) → phụ huynh quét QR → cổng gọi `thong-bao-thanh-toan` (không cần đăng nhập, kiểm chữ ký trước khi chạm cơ sở dữ liệu: dạng SePay ký trên `giờ.thân gốc`, lệch quá một ngày thì từ chối, gửi lại thì mã giao dịch chặn trùng; dạng cổng thử ký `maGiaoDich|maDon|soTien`) → `xu_ly_thong_bao_cong` mở gói khi và chỉ khi: chữ ký đúng, giao dịch chưa xử lý, đơn đang chờ, đúng số tiền, không trễ quá 30 phút sau hạn 15 phút của đơn (ngân hàng có thể báo chậm). Sai tiền hoặc đến trễ thì vào `cho-kiem-tra`, quản trị cấp gói tay kèm lý do. Tiền tới với mã đơn lạ không gắn được vào nhà nào: hiện ở danh sách chờ (`khongGanDon`), quản trị đối chiếu sao kê rồi đánh dấu đã xử lý kèm lý do (`quan_tri_xu_ly_khoan`); việc này không mở gói. Hết gói: bài trả phí bị khoá, tiến độ và báo cáo cũ giữ nguyên.

**Quy ước nội dung:** `cau_hoi.phien_ban` là phiên bản của **bài chứa câu đó**, phải bằng `bai_hoc.phien_ban`. Câu hỏi chỉ đọc được khi chính bài đó (cùng mã, cùng phiên bản) đang `da-duyet` và người xem đọc được bài. Trả lại bài là ẩn cả bài, trạng thái câu `da-duyet` giữ nguyên; duyệt lại thì hiện lại, câu `cho-duyet` và `tra-lai` của phiên bản đó cũng thành `da-duyet`. Công cụ nạp nội dung ra phiên bản mới của bài phải nạp lại đủ câu hỏi với số phiên bản mới; câu không có bài tương ứng thì không ai đọc được.

**Việc chủ dự án phải làm trước khi mở thật:**
1. Nối nơi nhận tiền thật theo "Bật và tắt bán gói" ở trên. Muốn dùng nơi khác SePay thì viết thêm một cách đọc trong `_shared/cong-thanh-toan.ts`.
2. Tạo người quản trị đầu tiên bằng `npm run tao-quan-tri -- <ten> --du-an-that`. Người thứ hai trở đi: đặt vai trò cho tài khoản rồi để họ tự cài mã ở `/quan-tri`.
3. Duyệt giá (69 000 đ / 590 000 đ là bản mẫu), điều kiện hoàn tiền (7 ngày, bản mẫu) và cách giữ chứng từ: xoá tài khoản đang xoá luôn đơn và quyền dùng.
4. Điền `VITE_EMAIL_HO_TRO` trong `.env` (đang trống).
5. Chưa có giới hạn tần suất theo IP cho `thong-bao-thanh-toan`; chỉ có kiểm chữ ký và thân tối đa 4 KB.
6. `quan_tri_cap_goi` đổi mọi đơn `cho-kiem-tra` của nhà đó thành `da-tra`; `quan_tri_duyet_bai` đổi cả câu hỏi của đúng phiên bản bài đó (xem quy ước nội dung ở trên). Xem lại nếu muốn tách.
7. `src/luu-tru/kieu-csdl.ts` chưa sinh lại cho bảng mới.
