-- Báo câu sai và cài mã xác thực (migration 20261225000000): ai được gọi, dữ liệu sai, gom nhóm, đánh dấu xong, nhật ký, ai được cài mã.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();
create schema tests;
create function tests.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
create function tests.xoa_dem() returns void language sql security definer set search_path = '' as $$ delete from public.gioi_han $$;
create function tests.nguoi(p uuid, p_aal text default 'aal1') returns void language plpgsql as $$
begin
  perform tests.xoa_dem();
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', p_aal)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  set local role authenticated;
end $$;
create function tests.ma_loi(p jsonb) returns text language sql immutable as $$ select p -> 'loi' ->> 'ma' $$;
create table tests.luu (k text primary key, v jsonb);
create function tests.v(p_k text) returns jsonb language sql stable as $$ select v from tests.luu where k = p_k $$;
create function tests.goi(p jsonb default '{}') returns jsonb language sql immutable as $$
  select '{"maBai":"T3-10","mau":"nhan-hai-chu-so","mucDo":2,"hat":12345,"lyDo":"dap-an-sai","ghiChu":"","de":"23 × 3 = ?","dapAn":"69","traLoi":"68"}'::jsonb || p $$;

-- 1, 2 = phụ huynh, 8 = quản trị, 9 = giáo viên đã có mã, 10 = giáo viên chưa có mã
insert into auth.users (id, email, email_confirmed_at) select tests.u(n), 'n' || n || '@thu.local', now() from unnest(array[1, 2, 8, 9, 10]) n;
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien'), (tests.u(10), 'giao-vien');
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values (tests.u(901), tests.u(9), 'may', 'totp', 'verified', now(), now(), 'x'), (tests.u(902), tests.u(10), 'dang do', 'totp', 'unverified', now(), now(), 'x');
create function tests.so() returns bigint language sql stable security definer set search_path = '' as $$ select count(*) from public.bao_cau $$;
create function tests.nk(p text) returns bigint language sql stable security definer set search_path = '' as $$ select count(*) from public.nhat_ky_quan_tri where hanh_dong = p and luc = now() $$;
create function tests.lo_nha(p text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.gia_dinh g where position(g.id::text in p) > 0) $$;
grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;
grant all on tests.luu to authenticated;

-- ================================================================ Phụ huynh gửi
select tests.nguoi(tests.u(1));
select is(public.gui_bao_cau(tests.goi()) ->> 'ok', 'true', 'phụ huynh báo được một câu');
select is(public.gui_bao_cau(tests.goi('{"ghiChu":"  23 nhân 3 phải là 69  "}')) ->> 'ok', 'true', 'báo lại đúng câu đó vẫn xong');
select is(tests.so(), 1::bigint, 'báo lại không thêm dòng thứ hai');
select is((select ghi_chu from public.bao_cau), '23 nhân 3 phải là 69', 'lần báo sau thay ghi chú, bỏ dấu cách thừa');
select is(tests.ma_loi(public.gui_bao_cau(x)), 'DU_LIEU_SAI', 'không nhận: ' || left(x::text, 60)) from unnest(array[
  null::jsonb, '[]', '{}', tests.goi('{"lyDo":"la"}'), tests.goi('{"mucDo":4}'), tests.goi('{"mucDo":"2"}'), tests.goi('{"hat":-1}'), tests.goi('{"hat":1.5}'), tests.goi('{"hat":1e30}'),
  tests.goi('{"de":""}'), tests.goi('{"mau":""}'), tests.goi('{"maBai":null}'), tests.goi() - 'traLoi', tests.goi('{"lyDo":"khac"}'),
  tests.goi(jsonb_build_object('ghiChu', repeat('a', 301))), tests.goi(jsonb_build_object('de', repeat('a', 1001))), tests.goi(jsonb_build_object('dapAn', repeat('a', 501)))]) x;
select is(tests.so(), 1::bigint, 'gói sai không để lại dòng nào');
select throws_ok($$insert into public.bao_cau (gia_dinh_id, ma_bai, mau, muc_do, hat, ly_do, de, dap_an) values (public.gia_dinh_cua_toi(), 'a', 'b', 1, 1, 'khac', 'x', 'y')$$, '42501', null, 'không ghi thẳng được vào bảng');
select throws_ok($$update public.bao_cau set ket_qua = 'da-sua'$$, '42501', null, 'không tự đánh dấu xong được');
select throws_ok($$delete from public.bao_cau$$, '42501', null, 'không xoá thẳng được');

select tests.nguoi(tests.u(2));
select is((select count(*) from public.bao_cau), 0::bigint, 'nhà khác không thấy câu nhà này báo');
select is(public.gui_bao_cau(tests.goi('{"hat":777,"lyDo":"de-kho-hieu","de":"24 × 3 = ?"}')) ->> 'ok', 'true', 'nhà thứ hai báo cùng mẫu, khác số');
select is(public.gui_bao_cau(tests.goi('{"maBai":"V2-07","mau":"cau-1","hat":0,"lyDo":"khac","ghiChu":"Sai chính tả"}')) ->> 'ok', 'true', 'và một câu khác');
reset role;
insert into public.bao_cau (gia_dinh_id, ma_bai, mau, muc_do, hat, ly_do, de, dap_an) select (select id from public.gia_dinh where chu_id = tests.u(2)), 'Z', 'z', 1, n, 'dap-an-sai', 'x', 'y' from generate_series(1, 28) n;
select tests.nguoi(tests.u(2));
select is(tests.ma_loi(public.gui_bao_cau(tests.goi('{"hat":778}'))), 'QUA_NHIEU', 'đủ 30 câu đang chờ thì không nhận câu mới');
select is(public.gui_bao_cau(tests.goi('{"hat":777,"lyDo":"de-kho-hieu","de":"24 × 3 = ?"}')) ->> 'ok', 'true', 'nhưng vẫn sửa được câu đã báo');
reset role;
delete from public.bao_cau where ma_bai = 'Z';
select tests.nguoi(tests.u(1));
select is((select count(*) from (select public.gui_bao_cau(tests.goi()) r from generate_series(1, 21)) x where tests.ma_loi(x.r) = 'QUA_NHIEU'), 1::bigint, 'quá 20 lần trong 10 phút thì phải chờ');

-- ================================================================ Ai được xem và xử lý
select tests.nguoi(tests.u(1), 'aal2');
select is(tests.ma_loi(public.quan_tri_ds_bao_cau(false)), 'KHONG_CO_QUYEN', 'phụ huynh không xem được danh sách');
select is(tests.ma_loi(public.quan_tri_xu_ly_bao_cau(array[tests.u(1)], 'da-sua', '')), 'KHONG_CO_QUYEN', 'phụ huynh không xử lý được');
select is(tests.ma_loi(public.quan_tri_ghi_ma('them', 'x')), 'KHONG_CO_QUYEN', 'phụ huynh không ghi được nhật ký');
select tests.nguoi(tests.u(8), 'aal1');
select is(tests.ma_loi(public.quan_tri_ds_bao_cau(false)), 'KHONG_CO_QUYEN', 'quản trị chưa qua lớp hai thì không xem được');
select is(tests.ma_loi(public.quan_tri_xu_ly_bao_cau(array[tests.u(1)], 'da-sua', '')), 'KHONG_CO_QUYEN', 'và không xử lý được');
select throws_ok('select public.kiem_nguoi_duyet()', '42501', null, 'hàm nội bộ không gọi được');

select tests.nguoi(tests.u(9), 'aal2');
insert into tests.luu values ('d1', public.quan_tri_ds_bao_cau(false));
select is(jsonb_array_length(tests.v('d1') -> 'cau'), 2, 'giáo viên thấy hai nhóm: cùng mẫu gom làm một');
select is(tests.v('d1') -> 'cau' -> 0 ->> 'maBai', 'T3-10', 'nhóm nhiều nhà báo đứng trước');
select is((tests.v('d1') -> 'cau' -> 0 ->> 'soNha')::int, 2, 'đếm số nhà');
select is(jsonb_array_length(tests.v('d1') -> 'cau' -> 0 -> 'ids'), 2, 'kèm mã các dòng');
select ok(not tests.lo_nha(tests.v('d1')::text) and tests.v('d1')::text not like '%thu.local%', 'không lộ nhà nào báo');
select is(tests.ma_loi(public.quan_tri_xu_ly_bao_cau(x.ids, x.kq, x.ghi)), 'DU_LIEU_SAI', 'xử lý, không nhận: ' || x.ten)
  from (values ('kết quả lạ', array[tests.u(1)], 'la', ''), ('không có mã nào', array[]::uuid[], 'da-sua', ''), ('thiếu kết quả', array[tests.u(1)], null, ''), ('ghi chú quá dài', array[tests.u(1)], 'da-sua', repeat('a', 501))) x(ten, ids, kq, ghi);
insert into tests.luu select 'x1', public.quan_tri_xu_ly_bao_cau(array(select jsonb_array_elements_text(tests.v('d1') -> 'cau' -> 0 -> 'ids')::uuid), 'da-sua', 'Đã sửa đáp án');
select is(tests.v('x1') ->> 'ok', 'true', 'giáo viên đánh dấu xong được');
insert into tests.luu select 'x2', public.quan_tri_xu_ly_bao_cau(array(select jsonb_array_elements_text(tests.v('d1') -> 'cau' -> 0 -> 'ids')::uuid), 'khong-sai', '');
select is(tests.v('x2') ->> 'ok', 'true', 'đánh dấu lặp vẫn xong');
select is(tests.nk('xu-ly-bao-cau'), 1::bigint, 'nhưng chỉ một dòng nhật ký');
select is(jsonb_array_length(public.quan_tri_ds_bao_cau(false) -> 'cau'), 1, 'còn một nhóm đang chờ');
select is(public.quan_tri_ds_bao_cau(true) -> 'cau' -> 0 ->> 'ketQua', 'da-sua', 'nhóm đã xong giữ kết quả lần đầu');

select tests.nguoi(tests.u(8), 'aal2');
select is((public.quan_tri_tong_quan() ->> 'cauBao')::int, 1, 'tổng quan đếm số câu đang bị báo');
select is(public.quan_tri_nhat_ky('noi-dung', null) -> 'dong' -> 0 ->> 'lyDo', 'Đã sửa đáp án', 'nhật ký nhóm nội dung có việc này');
select tests.nguoi(tests.u(1));
select is(public.gui_bao_cau(tests.goi()) ->> 'ok', 'true', 'báo lại câu đã xử lý');
select is((select xu_ly_luc from public.bao_cau), null, 'thì câu được mở lại');
select tests.nguoi(tests.u(9), 'aal2');
select is(public.quan_tri_xu_ly_bao_cau(array(select jsonb_array_elements_text(tests.v('d1') -> 'cau' -> 0 -> 'ids')::uuid), 'da-sua', '') ->> 'ok', 'true', 'người duyệt bấm xong trên danh sách mở từ trước');
select is(jsonb_array_length(public.quan_tri_ds_bao_cau(false) -> 'cau'), 2, 'thì lời báo mới chưa đọc vẫn còn chờ');

-- ================================================================ Cài mã xác thực
select is(public.can_cai_ma(), false, 'phụ huynh: không');
select tests.nguoi(tests.u(9)); select is(public.can_cai_ma(), false, 'giáo viên đã có mã: không, dù đúng mật khẩu');
select tests.nguoi(tests.u(10)); select is(public.can_cai_ma(), true, 'giáo viên chưa có mã nào xác nhận: được');
select tests.nguoi(tests.u(9), 'aal2');
select is(public.quan_tri_ghi_ma('them', ' Điện thoại mới ') ->> 'ok', 'true', 'ghi nhật ký thêm mã');
select is(tests.ma_loi(public.quan_tri_ghi_ma('la', 'x')), 'DU_LIEU_SAI', 'việc lạ thì không ghi');
select is(tests.nk('them-ma-xac-thuc'), 1::bigint, 'đúng một dòng');
reset role;
set local role anon;
select throws_ok('select public.can_cai_ma()', '42501', null, 'khách không gọi được');
select throws_ok($$select public.gui_bao_cau('{}')$$, '42501', null, 'khách không báo được');
reset role;

-- Xoá nhà thì câu đã báo mất theo
delete from auth.users where id = tests.u(1);
select is((select count(*) from public.bao_cau where ma_bai = 'T3-10'), 1::bigint, 'xoá tài khoản thì câu nhà đó báo cũng mất');
select * from finish();
rollback;
