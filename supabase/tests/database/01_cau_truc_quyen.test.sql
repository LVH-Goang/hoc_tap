-- Kiểm tra cấu trúc quyền: RLS mọi bảng, GRANT đúng từng vai trò, hàm security definer, chính sách.
-- Viết độc lập với migration: bảng quyền dưới đây lấy từ yêu cầu (C13, C15), không sao chép từ file migration.
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

-- ---------------------------------------------------------------- Danh sách bảng và RLS
select set_eq(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p','v','m','f')$$,
  $$values ('gia_dinh'),('dong_y'),('be'),('luot_hoc'),('tra_loi'),('tien_do'),('tien_do_may'),('khu_vuon'),('bai_hoc'),('cau_hoi'),('gioi_han')$$,
  'schema public có đúng 11 bảng, không bảng hay view lạ (bảng mới phải được thêm vào test này cùng test quyền)');

select is_empty(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity$$,
  'mọi bảng public đều bật RLS');

select is_empty(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    and not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname) and c.relname <> 'gioi_han'$$,
  'mọi bảng (trừ gioi_han) có ít nhất một chính sách; không có chính sách thì RLS từ chối hết, nên đây là kiểm tra đủ chính sách đọc');

select is_empty($$select 1 from pg_policies where schemaname='public' and tablename='gioi_han'$$, 'gioi_han không có chính sách nào (không ai đụng được)');

-- ---------------------------------------------------------------- Quyền bảng: so từng ô của bảng quyền với has_table_privilege
create temp table mong_doi (vai text, bang text, quyen text, co boolean) on commit drop;
insert into mong_doi
select v.vai, b.bang, q.quyen,
  case
    when v.vai = 'anon'          then (b.bang in ('bai_hoc','cau_hoi') and q.quyen = 'SELECT')
    when v.vai = 'authenticated' then
      (q.quyen = 'SELECT' and b.bang not in ('gioi_han'))
      or (q.quyen = 'DELETE' and b.bang = 'be')
    else false   -- service_role: không cần quyền bảng nào (Edge Function xoá qua auth.admin, xuất bằng quyền người gọi)
  end
from (values ('anon'),('authenticated'),('service_role')) v(vai)
cross join (values ('gia_dinh'),('dong_y'),('be'),('luot_hoc'),('tra_loi'),('tien_do'),('tien_do_may'),('khu_vuon'),('bai_hoc'),('cau_hoi'),('gioi_han')) b(bang)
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
select is_empty(
  $$select 1 from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      and c.relname in ('luot_hoc','tra_loi','tien_do','tien_do_may','khu_vuon','bai_hoc','cau_hoi','gioi_han','gia_dinh')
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
  $$select p.proname::text, r from pg_proc p cross join (values ('anon'),('service_role')) v(r)
    where p.pronamespace = 'public'::regnamespace and has_function_privilege(v.r, p.oid, 'EXECUTE')$$,
  'anon và service_role không gọi được hàm public nào');
select set_eq(
  $$select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', p.oid, 'EXECUTE') order by 1$$,
  $$values ('ap_gioi_han'),('bao_cao_be'),('da_dong_y'),('dong_bo_hoc_tap'),('gia_dinh_cua_toi'),('gio_iso'),('lay_thay_doi'),('loi_api')$$,
  'authenticated chỉ gọi được 8 hàm cần thiết; tinh_lai_tien_do, hàm trigger và hàm lạ không gọi được');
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
  $$values ('ap_gioi_han'),('dong_bo_hoc_tap'),('tao_gia_dinh_moi')$$,
  'chỉ đúng 3 hàm chạy bằng quyền chủ (security definer); thêm hàm mới phải được xem lại');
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
select set_eq(
  $$select tablename::text || ':' || cmd::text from pg_policies where schemaname = 'public'$$,
  $$values ('gia_dinh:SELECT'),('dong_y:SELECT'),('dong_y:INSERT'),('be:SELECT'),('be:INSERT'),('be:UPDATE'),('be:DELETE'),
           ('luot_hoc:SELECT'),('tra_loi:SELECT'),('tien_do:SELECT'),('tien_do_may:SELECT'),('khu_vuon:SELECT'),('bai_hoc:SELECT'),('cau_hoi:SELECT')$$,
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
    and c.confdeltype <> 'c' and c.conrelid::regclass::text <> 'tra_loi'$$,
  'mọi khoá ngoại trong public xoá theo cascade (xoá bé hoặc gia đình là xoá hết thật)');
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
