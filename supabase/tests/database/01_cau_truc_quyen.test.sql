-- Kiểm tra cấu trúc quyền: RLS mọi bảng, GRANT đúng từng vai trò, hàm security definer, chính sách.
-- Viết độc lập với migration: bảng quyền dưới đây lấy từ yêu cầu (C13, C15), không sao chép từ file migration.
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

-- ---------------------------------------------------------------- Danh sách bảng và RLS
select set_eq(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p','v','m','f')$$,
  $$values ('gia_dinh'),('dong_y'),('be'),('luot_hoc'),('tra_loi'),('tien_do'),('tien_do_may'),('khu_vuon'),('bai_hoc'),('cau_hoi'),('gioi_han'),
           -- chặng 6 (C14); hành vi từng bảng kiểm ở 05_chang_6.test.sql
           ('goi'),('don_hang'),('giao_dich'),('quyen_dung'),('vai_tro_quan_tri'),('nhat_ky_quan_tri'),
           -- tài khoản cấp sẵn và VIP; hành vi kiểm ở 06_tai_khoan_cap_vip.test.sql
           ('tai_khoan_cap'),('vip'),('luot_dang_ky'),
           -- thưởng tháng; hành vi kiểm ở 07_thuong_thang.test.sql
           ('thuong_tham_gia'),('thuong_thang'),
           -- tin cho phụ huynh; hành vi kiểm ở 09_quan_tri_them.test.sql
           ('thong_bao'),
           -- câu phụ huynh báo sai; hành vi kiểm ở 10_bao_cau.test.sql
           ('bao_cau'),
           -- đề quản trị nhập bằng JSON; hành vi kiểm ở 11_de_nhap.test.sql
           ('de_nhap')$$,
  'schema public có đúng 25 bảng, không bảng hay view lạ (bảng mới phải được thêm vào test này cùng test quyền)');

select is_empty(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity$$,
  'mọi bảng public đều bật RLS');

select is_empty(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    and not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname) and c.relname not in ('gioi_han',
      -- C14, chặng 6: không ai đọc thẳng qua API, chỉ hàm security definer đọc. Không chính sách = RLS từ chối hết.
      'giao_dich',          -- giao dịch cổng báo về, dữ liệu nội bộ
      'vai_tro_quan_tri',   -- lộ ai là quản trị, và không để ai tự thành quản trị
      'luot_dang_ky',       -- đếm lượt đăng ký, chỉ Edge dang-ky dùng qua hàm
      'nhat_ky_quan_tri')   -- nhật ký thao tác quản trị
    $$,
  'mọi bảng (trừ 6 bảng nội bộ) có ít nhất một chính sách; không có chính sách thì RLS từ chối hết, nên đây là kiểm tra đủ chính sách đọc');

select is_empty($$select 1 from pg_policies where schemaname='public' and tablename in ('gioi_han','giao_dich','vai_tro_quan_tri','nhat_ky_quan_tri','luot_dang_ky')$$,
  'gioi_han, giao_dich, vai_tro_quan_tri, nhat_ky_quan_tri, luot_dang_ky không có chính sách nào (không ai đụng được)');

-- ---------------------------------------------------------------- Quyền bảng: so từng ô của bảng quyền với has_table_privilege
create temp table mong_doi (vai text, bang text, quyen text, co boolean) on commit drop;
insert into mong_doi
select v.vai, b.bang, q.quyen,
  case
    when v.vai = 'anon'          then (b.bang in ('bai_hoc','cau_hoi') and q.quyen = 'SELECT')
    when v.vai = 'authenticated' then
      -- don_hang chỉ cấp SELECT theo cột (kiểm tra riêng dưới đây); ba bảng nội bộ của chặng 6 không cấp gì
      (q.quyen = 'SELECT' and b.bang not in ('gioi_han','don_hang','giao_dich','vai_tro_quan_tri','nhat_ky_quan_tri','tai_khoan_cap','luot_dang_ky','thong_bao'))
      or (q.quyen = 'DELETE' and b.bang = 'be')
    else false   -- service_role: không cần quyền bảng nào (Edge Function xoá qua auth.admin, xuất bằng quyền người gọi,
                 -- tiền và gói chỉ qua ba hàm tao_don, xu_ly_thong_bao_cong, quan_tri_cap_goi)
  end
from (values ('anon'),('authenticated'),('service_role')) v(vai)
cross join (values ('gia_dinh'),('dong_y'),('be'),('luot_hoc'),('tra_loi'),('tien_do'),('tien_do_may'),('khu_vuon'),('bai_hoc'),('cau_hoi'),('gioi_han'),
  ('goi'),('don_hang'),('giao_dich'),('quyen_dung'),('vai_tro_quan_tri'),('nhat_ky_quan_tri'),('tai_khoan_cap'),('vip'),('luot_dang_ky'),('thuong_tham_gia'),('thuong_thang'),('thong_bao'),('bao_cau'),('de_nhap')) b(bang)
cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) q(quyen);
-- UPDATE/INSERT ở mức bảng là false với mọi bảng: be và dong_y chỉ cấp theo cột (kiểm tra riêng dưới đây)

select is_empty(
  $$select vai, bang, quyen, co as mong_doi from mong_doi m
    where has_table_privilege(m.vai, 'public.' || m.bang, m.quyen) is distinct from m.co$$,
  'quyền mức bảng của anon, authenticated, service_role khớp bảng quyền (không thừa, không thiếu)');

select is_empty(
  $$select c.relname::text from pg_class c cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','S') and a.grantee = 0$$,
  'không có quyền nào cấp cho PUBLIC trên bảng hay dãy số');

select is_empty(
  $$select c.relname::text from pg_class c cross join lateral aclexplode(coalesce(c.relacl, acldefault('S', c.relowner))) a
    join pg_roles r on r.oid = a.grantee
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'S' and r.rolname in ('anon','authenticated','service_role')$$,
  'không vai trò API nào có quyền trên dãy số seq_dong_bo');

-- ---------------------------------------------------------------- Quyền theo cột
select is_empty(
  $$select col from (values ('id'),('gia_dinh_id'),('phien_ban'),('dong_y'),('luc')) c(col) where has_column_privilege('authenticated','public.dong_y',col,'SELECT') is false$$,
  'chủ đọc được mọi cột của dong_y');
select set_eq(
  $$select col::text from (values ('id'),('gia_dinh_id'),('phien_ban'),('dong_y'),('luc')) c(col) where has_column_privilege('authenticated','public.dong_y',col,'INSERT') order by 1$$,
  $$values ('dong_y'),('gia_dinh_id'),('phien_ban')$$,
  'dong_y: chỉ thêm được 3 cột gia_dinh_id, phien_ban, dong_y (không tự đặt id, luc)');
select is_empty(
  $$select col from (values ('id'),('gia_dinh_id'),('phien_ban'),('dong_y'),('luc')) c(col) where has_column_privilege('authenticated','public.dong_y',col,'UPDATE')$$,
  'dong_y: không cột nào sửa được');
select set_eq(
  $$select col::text from (values ('id'),('gia_dinh_id'),('biet_danh'),('con_vat'),('lop'),('am_thanh'),('phut_moi_ngay'),('tao_luc'),('cap_nhat')) c(col) where has_column_privilege('authenticated','public.be',col,'INSERT') order by 1$$,
  $$values ('am_thanh'),('biet_danh'),('con_vat'),('gia_dinh_id'),('id'),('lop'),('phut_moi_ngay')$$,
  'be: thêm được đúng 7 cột, không tự đặt tao_luc hay cap_nhat');
select is_empty(
  $$select col from (values ('gia_dinh_id'),('tao_luc'),('cap_nhat')) c(col) where has_column_privilege('authenticated','public.be',col,'UPDATE')$$,
  'be: không sửa được gia_dinh_id, tao_luc, cap_nhat (đổi chủ bị chặn ở mức quyền)');
select set_eq(
  $$select a.attname::text from pg_attribute a where a.attrelid = 'public.don_hang'::regclass and a.attnum > 0 and not a.attisdropped
      and has_column_privilege('authenticated', a.attrelid, a.attnum, 'SELECT')$$,
  $$values ('id'),('ma_don'),('gia_dinh_id'),('goi_id'),('so_tien'),('trang_thai'),('tao_luc'),('het_han_thanh_toan_luc'),('goi_het_han_luc')$$,
  'don_hang: phụ huynh chỉ đọc 9 cột, không thấy khoa_chong_lap và ly_do_cho_kiem_tra (cột nội bộ)');
select set_eq(
  $$select a.attname::text from pg_attribute a where a.attrelid = 'public.thong_bao'::regclass and a.attnum > 0 and not a.attisdropped
      and has_column_privilege('authenticated', a.attrelid, a.attnum, 'SELECT')$$,
  $$values ('id'),('tieu_de'),('noi_dung'),('dang_luc')$$,
  'thong_bao: phụ huynh chỉ đọc 4 cột');
select is_empty(
  $$select c.relname::text, a.attname::text, v.r from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    cross join (values ('anon'),('authenticated'),('service_role')) v(r)
    where c.relnamespace = 'public'::regnamespace and c.relname in ('giao_dich','vai_tro_quan_tri','nhat_ky_quan_tri','luot_dang_ky')
      and has_column_privilege(v.r, c.oid, a.attnum, 'SELECT')$$,
  'giao_dich, vai_tro_quan_tri, nhat_ky_quan_tri, luot_dang_ky: không vai trò API nào đọc được cột nào');
select is_empty(
  $$select 1 from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      and c.relname in ('de_nhap','bao_cau','thong_bao','thuong_tham_gia','thuong_thang','luot_dang_ky','tai_khoan_cap','vip','goi','don_hang','giao_dich','quyen_dung','vai_tro_quan_tri','nhat_ky_quan_tri','luot_hoc','tra_loi','tien_do','tien_do_may','khu_vuon','bai_hoc','cau_hoi','gioi_han','gia_dinh')
      and (has_column_privilege('authenticated', c.oid, a.attnum, 'INSERT') or has_column_privilege('authenticated', c.oid, a.attnum, 'UPDATE')
           or has_column_privilege('anon', c.oid, a.attnum, 'INSERT') or has_column_privilege('anon', c.oid, a.attnum, 'UPDATE'))$$,
  'không cột nào của bảng chỉ-đọc có quyền ghi cho anon hay authenticated');
select is_empty(
  $$select 1 from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname = 'gioi_han'
      and (has_column_privilege('authenticated', c.oid, a.attnum, 'SELECT') or has_column_privilege('anon', c.oid, a.attnum, 'SELECT'))$$,
  'gioi_han: không cột nào đọc được');
select is_empty(
  $$select 1 from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname not in ('bai_hoc','cau_hoi')
      and has_column_privilege('anon', c.oid, a.attnum, 'SELECT')$$,
  'anon không đọc được cột nào của bảng dữ liệu gia đình');

-- ---------------------------------------------------------------- Hàm
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proacl is null$$,
  'mọi hàm public có ACL tường minh (ACL rỗng nghĩa là PUBLIC được gọi)');
select is_empty(
  $$select p.proname::text from pg_proc p cross join lateral aclexplode(p.proacl) a
    where p.pronamespace = 'public'::regnamespace and a.grantee = 0$$,
  'không hàm public nào cấp EXECUTE cho PUBLIC');
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'EXECUTE')$$,
  'anon không gọi được hàm public nào');
-- service_role: đúng các hàm mà Edge Function gọi (ba hàm của chặng 6 và hai hàm của quan-tri-tai-khoan).
-- quan_tri_ghi_tai_khoan, quan_tri_ghi_dat_lai: nhận p_nguoi từ tham số như quan_tri_cap_goi.
-- Ba hàm chặng 6: đúng ba hàm mà ba Edge Function của chặng 6 gọi. Trình duyệt không được gọi vì:
--   tao_don: nhận p_nguoi từ tham số (Edge lấy từ phiên đã xác nhận); người dùng gọi được là tạo đơn hộ nhà khác.
--   xu_ly_thong_bao_cong: mở gói; chữ ký của cổng do Edge thong-bao-thanh-toan kiểm trước, hàm không tự kiểm.
--   quan_tri_cap_goi: nhận p_nguoi từ tham số, hàm tự kiểm vai quan-tri nhưng aal2 do Edge quan-tri-cap-goi kiểm.
select set_eq(
  $$select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('service_role', p.oid, 'EXECUTE')$$,
  $$select f::regprocedure::text from (values ('public.tao_don(uuid,uuid,text)'),('public.xu_ly_thong_bao_cong(text,text,bigint)'),
      ('public.quan_tri_cap_goi(uuid,uuid,uuid,text)'),
      ('public.quan_tri_ghi_tai_khoan(uuid,uuid,text,text,boolean)'),('public.quan_tri_ghi_dat_lai(uuid,uuid)'),
      ('public.xin_dang_ky(text,text)'),('public.ghi_dang_ky(uuid,text,text)'),
      ('public.dat_ma_khoi_phuc(text,text)'),('public.dung_ma_khoi_phuc(text,text,text)'),
      ('public.quan_tri_xet_tai_khoan(uuid,uuid)'),('public.quan_tri_ghi_khoa(uuid,uuid,boolean,text)'),('public.quan_tri_ghi_xoa(uuid,uuid,text,text)')) x(f)$$, -- Edge dang-ky; người dùng gọi được là lách giới hạn lượt
  'service_role chỉ gọi được 12 hàm mà Edge Function cần');
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace group by p.proname having count(*) > 1$$,
  'không hàm public nào trùng tên khác tham số (các danh sách dưới đây so theo tên, bản trùng tên sẽ lọt)');
select set_eq(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', p.oid, 'EXECUTE') order by 1$$,
  $$values ('ap_gioi_han'),('bao_cao_be'),('da_dong_y'),('dong_bo_hoc_tap'),('gia_dinh_cua_toi'),('gio_iso'),('lay_thay_doi'),('loi_api'),
           ('con_goi_cua_toi'),     -- chính sách bài trả phí gọi bằng quyền người đọc; chỉ nói về nhà của người gọi
           ('quyen_dung_cua_toi'),  -- quyền người gọi, RLS quyen_dung lọc theo nhà
           ('trang_thai_don'),      -- RPC trong C15; tự kiểm chủ đơn, có giới hạn tần suất
           ('lich_su_don'),         -- màn 14 (C13b); tự lọc theo nhà, có giới hạn tần suất
           ('vai_tro_hien_tai'),    -- chỉ trả vai trò của chính người gọi, aal1 thì null
           ('quan_tri_ds_bai'),     -- màn 16; tự kiểm vai trò (quản trị hoặc giáo viên) và aal2
           ('quan_tri_duyet_bai'),  -- RPC trong C15; tự kiểm như trên, ghi nhật ký
           ('quan_tri_ds_don'),     -- màn 17; tự kiểm đúng vai quan-tri và aal2, ghi nhật ký
           ('quan_tri_ds_tai_khoan'),('quan_tri_dat_vip'), -- màn Tài khoản; tự kiểm quan-tri và aal2, ghi nhật ký
           ('thuong_cua_toi'),('thuong_dat_tham_gia'),    -- màn Thưởng tháng; tự lọc theo nhà của auth.uid(), có giới hạn tần suất
           ('quan_tri_ds_thuong'),('quan_tri_trao_thuong'),('quan_tri_bao_cao'), -- tự kiểm quan-tri và aal2, ghi nhật ký
           ('bi_khoa'),             -- không tham số, chỉ nói chính người gọi có đang bị khoá không
           ('quan_tri_hoan_tien'),('quan_tri_sua_ghi_chu'),('quan_tri_nhat_ky'),('quan_tri_chi_tiet_nha'),('quan_tri_ds_goi'),('quan_tri_sua_goi'), -- tự kiểm quan-tri và aal2
           ('quan_tri_ds_thong_bao'),('quan_tri_dang_thong_bao'),('quan_tri_go_thong_bao'),('quan_tri_tong_quan'),
           ('gui_bao_cau'),         -- phụ huynh báo câu sai; chỉ ghi cho nhà của auth.uid(), có giới hạn tần suất
           ('quan_tri_ds_bao_cau'),('quan_tri_xu_ly_bao_cau'),('quan_tri_ghi_ma'), -- tự kiểm vai trò (quản trị hoặc giáo viên) và aal2
           ('can_cai_ma'),          -- không tham số, chỉ nói chính người gọi
           ('quan_tri_xu_ly_khoan'), -- màn 17; đánh dấu khoản tiền không gắn đơn đã xử lý, tự kiểm quan-tri và aal2, ghi nhật ký
           ('quan_tri_luu_de'),('quan_tri_xoa_de') -- đề nhập JSON; tự kiểm quan-tri và aal2, ghi nhật ký
           $$,
  'authenticated chỉ gọi được 47 hàm cần thiết; tao_don, xu_ly_thong_bao_cong, quan_tri_cap_goi, tinh_lai_tien_do, hàm trigger và hàm lạ không gọi được');
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) s where s like 'search_path=%')$$,
  'mọi hàm security definer có search_path cố định');
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) s where s like 'search_path=%')$$,
  'mọi hàm public (kể cả không security definer) có search_path cố định');
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and exists (select 1 from unnest(coalesce(p.proconfig, '{}')) s where s like 'search_path=%public%')$$,
  'search_path của hàm security definer không chứa public');
select set_eq(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef$$,
  $$values ('ap_gioi_han'),('dong_bo_hoc_tap'),('tao_gia_dinh_moi'),
           -- chặng 6, đã đọc từng hàm: người dùng không có quyền trên bảng mà hàm cần, nên không chạy bằng quyền người gọi được
           ('tao_don'),('xu_ly_thong_bao_cong'),('quan_tri_cap_goi'),  -- ghi bảng tiền; chỉ service_role gọi (test trên)
           ('trang_thai_don'),      -- ghi het-han vào don_hang; mọi câu lệnh lọc theo chu_id = auth.uid()
           ('lich_su_don'),         -- chỉ đọc; lọc theo chu_id = auth.uid(). don_json cần cả dòng, người dùng chỉ đọc được 9 cột
           ('vai_tro_hien_tai'),    -- đọc vai_tro_quan_tri; không nhận tham số, chỉ xét auth.uid()
           ('quan_tri_ds_bai'),('quan_tri_duyet_bai'),  -- bài chưa duyệt; kiểm vai_tro_hai_lop() trước khi đọc hay ghi
           ('quan_tri_ds_don'),     -- đơn của mọi nhà; kiểm vai_tro_hai_lop() = quan-tri trước khi đọc
           ('quan_tri_ds_tai_khoan'), -- đọc auth.users; kiểm vai_tro_hai_lop() = quan-tri trước khi đọc
           ('quan_tri_dat_vip'),      -- ghi vip; kiểm như trên trước khi ghi
           ('quan_tri_ghi_tai_khoan'),('quan_tri_ghi_dat_lai'), -- chỉ service_role gọi; tự kiểm vai trò p_nguoi
           ('xin_dang_ky'),('ghi_dang_ky'),('dat_ma_khoi_phuc'),('dung_ma_khoi_phuc'), -- chỉ service_role gọi (Edge dang-ky)
           ('thuong_cua_toi'),        -- đọc bé được thưởng của nhà khác; chỉ trả biệt danh, lớp, mã của bé đang tham gia
           ('thuong_dat_tham_gia'),   -- ghi thuong_tham_gia; kiểm bé thuộc nhà của auth.uid()
           ('quan_tri_ds_thuong'),('quan_tri_trao_thuong'),('quan_tri_bao_cao'), -- kiểm vai_tro_hai_lop() = quan-tri trước khi đọc hay ghi
           ('bi_khoa'),               -- đọc auth.users; không tham số, chỉ xét auth.uid()
           ('quan_tri_hoan_tien'),('quan_tri_sua_ghi_chu'),('quan_tri_nhat_ky'),('quan_tri_chi_tiet_nha'),('quan_tri_ds_goi'),('quan_tri_sua_goi'), -- kiem_quan_tri() trước khi đọc hay ghi
           ('quan_tri_ds_thong_bao'),('quan_tri_dang_thong_bao'),('quan_tri_go_thong_bao'),('quan_tri_tong_quan'),
           ('gui_bao_cau'),           -- ghi bao_cau (không ai có quyền thẳng); chỉ nhà của auth.uid()
           ('quan_tri_ds_bao_cau'),('quan_tri_xu_ly_bao_cau'),('quan_tri_ghi_ma'), -- kiem_nguoi_duyet() trước khi đọc hay ghi
           ('can_cai_ma'),            -- đọc auth.mfa_factors; không tham số, chỉ xét auth.uid()
           ('quan_tri_xet_tai_khoan'),('quan_tri_ghi_khoa'),('quan_tri_ghi_xoa'), -- chỉ service_role gọi; tự kiểm vai trò p_nguoi
           ('quan_tri_xu_ly_khoan'), -- ghi giao_dich (không ai có quyền thẳng); kiểm vai_tro_hai_lop() = quan-tri trước khi ghi, chỉ khoản không gắn đơn
           ('quan_tri_luu_de'),('quan_tri_xoa_de') -- ghi, xoá de_nhap (không ai có quyền thẳng); kiem_quan_tri() trước
           $$,
  'chỉ đúng 52 hàm chạy bằng quyền chủ (security definer); thêm hàm mới phải được xem lại');
select is_empty(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and pg_get_userbyid(p.proowner) not in ('postgres','supabase_admin')$$,
  'hàm security definer không thuộc chủ lạ');

-- ---------------------------------------------------------------- Chính sách
select is_empty(
  $$select tablename::text, policyname::text from pg_policies where schemaname = 'public' and ('anon' = any(roles) or 'public' = any(roles))
    and tablename not in ('bai_hoc','cau_hoi')$$,
  'chỉ bai_hoc và cau_hoi có chính sách cho khách (anon hoặc public)');
select is_empty(
  $$select tablename::text, policyname::text from pg_policies where schemaname = 'public' and permissive <> 'PERMISSIVE'$$,
  'không có chính sách restrictive lạ (nếu có phải thêm vào test)');
-- bag_eq, không phải set_eq: hai chính sách cùng bảng cùng lệnh được cộng bằng OR, chính sách thêm phải lộ ra
select bag_eq(
  $$select tablename::text || ':' || cmd::text from pg_policies where schemaname = 'public'$$,
  $$values ('gia_dinh:SELECT'),('dong_y:SELECT'),('dong_y:INSERT'),('be:SELECT'),('be:INSERT'),('be:UPDATE'),('be:DELETE'),
           ('luot_hoc:SELECT'),('tra_loi:SELECT'),('tien_do:SELECT'),('tien_do_may:SELECT'),('khu_vuon:SELECT'),('bai_hoc:SELECT'),('cau_hoi:SELECT'),
           ('bai_hoc:SELECT'),('cau_hoi:SELECT'),    -- chặng 6: bài trả phí đã duyệt, chỉ khi nhà còn gói (C15)
           ('goi:SELECT'),                           -- so sánh gói trước khi mua, chỉ gói đang bán
           ('don_hang:SELECT'),('quyen_dung:SELECT'),('vip:SELECT'),('tai_khoan_cap:SELECT'),('thuong_tham_gia:SELECT'),('thuong_thang:SELECT'), -- chỉ dòng của nhà mình
           ('thong_bao:SELECT'),                     -- chỉ tin còn hạn và chưa gỡ
           ('bao_cau:SELECT'),                       -- chỉ dòng của nhà mình
           ('de_nhap:SELECT')                        -- đề dùng chung: người đã đăng nhập, tài khoản bị khoá thì không
           $$,
  'tập chính sách đúng như yêu cầu: không chính sách ghi cho bảng chỉ-đọc, không chính sách ALL');
select is_empty(
  $$select tablename::text, policyname::text from pg_policies where schemaname = 'public' and (qual = 'true' or with_check = 'true')
    and tablename not in ('bai_hoc','cau_hoi')$$,
  'không chính sách nào của bảng dữ liệu gia đình là "true" (mở cho tất cả)');
select is_empty(
  $$select tablename::text, policyname::text from pg_policies where schemaname = 'public' and tablename in ('bai_hoc','cau_hoi')
    and (qual not like '%da-duyet%' or qual not like '%mien_phi%')$$,
  'chính sách đọc nội dung phải lọc theo da-duyet và mien_phi');

-- ---------------------------------------------------------------- Ràng buộc dữ liệu
select is_empty(
  $$select c.conrelid::regclass::text, c.conname::text from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace
    and c.confdeltype <> 'c' and c.conrelid::regclass::text <> 'tra_loi'
    and c.conname not in ('don_hang_goi_id_fkey','quyen_dung_goi_id_fkey')$$,
  'mọi khoá ngoại trong public (trừ khoá tới goi) xoá theo cascade (xoá bé hoặc gia đình là xoá hết thật)');
-- goi là danh mục dùng chung, không phải dữ liệu của gia đình: cascade ở đây là xoá một gói bán sẽ xoá đơn và quyền dùng của mọi nhà.
select set_eq(
  $$select c.conrelid::regclass::text, c.conname::text, c.confdeltype::text from pg_constraint c
    where c.contype = 'f' and c.confrelid = 'public.goi'::regclass$$,
  $$values ('don_hang','don_hang_goi_id_fkey','a'),('quyen_dung','quyen_dung_goi_id_fkey','a')$$,
  'khoá ngoại tới goi chặn xoá (NO ACTION), không cascade: xoá gói không làm mất đơn đã trả');
select is_empty(
  $$select p.pubname::text, p.tablename::text from pg_publication_tables p where p.schemaname = 'public'$$,
  'không bảng public nào nằm trong publication (realtime) để lộ dữ liệu');
select is_empty(
  $$select n.nspname::text from pg_namespace n where n.nspname = 'public' and has_schema_privilege('anon', n.oid, 'CREATE')$$,
  'anon không tạo được đối tượng trong schema public');
select is_empty(
  $$select n.nspname::text from pg_namespace n where n.nspname = 'public' and (has_schema_privilege('authenticated', n.oid, 'CREATE') or has_schema_privilege('service_role', n.oid, 'CREATE'))$$,
  'authenticated và service_role không tạo được đối tượng trong schema public');
select is_empty(
  $$select t.tgname::text from pg_trigger t where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal and t.tgname <> 'tao_gia_dinh_khi_dang_ky'$$,
  'auth.users chỉ có đúng trigger tạo gia đình');
select is_empty(
  $$select r.rolname::text from pg_roles r where r.rolname in ('anon','authenticated') and (r.rolbypassrls or r.rolsuper)$$,
  'anon và authenticated không bỏ qua RLS');

select * from finish();
rollback;
