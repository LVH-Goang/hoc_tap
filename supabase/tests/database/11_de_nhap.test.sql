-- Đề quản trị nhập bằng JSON (migration 20261226000000): ai đọc, ai lưu, ai xoá; dữ liệu sai; gửi lặp; giới hạn; nhật ký.
-- Máy này có thể đã có đề thật trong bảng, nên chỉ đếm đề có tên bắt đầu bằng 'pgTAP'.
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
create function tests.cau(n int, p_de text default '6 × 7 = ?') returns jsonb language sql immutable as $$
  select jsonb_agg(jsonb_build_object('id', 'NHAP-' || i, 'dang', 'dien-so', 'de', p_de, 'dapAn', '42')) from generate_series(1, n) i $$;
create function tests.de(p jsonb default '{}') returns jsonb language sql immutable as $$
  select jsonb_build_object('ten', 'pgTAP đề một', 'mon', 'toan', 'lop', 3, 'cau', tests.cau(2)) || p $$;
create function tests.so() returns bigint language sql stable security definer set search_path = '' as $$ select count(*) from public.de_nhap where ten like 'pgTAP%' $$;
create function tests.id_de() returns uuid language sql stable security definer set search_path = '' as $$ select id from public.de_nhap where ten = 'pgTAP đề một' and mon = 'toan' $$;
create function tests.nk(p text) returns bigint language sql stable security definer set search_path = '' as $$ select count(*) from public.nhat_ky_quan_tri where hanh_dong = p and luc = now() $$;

-- 1, 2 = phụ huynh, 8 = quản trị, 9 = giáo viên
insert into auth.users (id, email, email_confirmed_at) select tests.u(n), 'n' || n || '@thu.local', now() from unnest(array[1, 2, 8, 9]) n;
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien');
grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;

select ok((select relrowsecurity from pg_class where oid = 'public.de_nhap'::regclass), 'bảng bật RLS');

-- ================================================================ Quản trị lưu
select tests.nguoi(tests.u(8), 'aal2');
select is(public.quan_tri_luu_de(jsonb_build_array(tests.de(), tests.de('{"mon":"tieng-viet","lop":2}'))) ->> 'soDeMoi', '2', 'quản trị lưu được hai đề một lần');
select is(tests.so(), 2::bigint, 'có đúng hai đề');
select is((select so_cau from public.de_nhap where id = tests.id_de()), 2, 'đếm đúng số câu');
select is(tests.nk('nhap-de'), 1::bigint, 'một lần nhập ghi một dòng nhật ký');
select is(public.quan_tri_luu_de(jsonb_build_array(tests.de())) ->> 'soDeMoi', '0', 'gửi lại đề đã lưu vẫn ok');
select is(tests.so(), 2::bigint, 'gửi lại không tạo đề trùng');
select is(tests.nk('nhap-de'), 1::bigint, 'gửi lại không ghi thêm nhật ký');
select ok(public.quan_tri_nhat_ky('noi-dung') -> 'dong' @> '[{"hanhDong":"nhap-de"}]', 'nhật ký nhóm nội dung có việc nhập đề');

-- ================================================================ Dữ liệu sai, được cả hoặc không được gì
select is(tests.ma_loi(public.quan_tri_luu_de(x)), 'DU_LIEU_SAI', 'không nhận: ' || coalesce(left(x::text, 80), 'null')) from unnest(array[
  null::jsonb, '{}', '[]', '[1]',
  jsonb_build_array(tests.de('{"ten":"   "}')), jsonb_build_array(tests.de(jsonb_build_object('ten', repeat('a', 101)))),
  jsonb_build_array(tests.de('{"mon":"ve"}')), jsonb_build_array(tests.de('{"lop":6}')), jsonb_build_array(tests.de('{"lop":"3"}')), jsonb_build_array(tests.de('{"lop":2.5}')),
  jsonb_build_array(tests.de('{"cau":[]}')), jsonb_build_array(tests.de('{"cau":{}}')), jsonb_build_array(tests.de('{"cau":[1]}')),
  jsonb_build_array(tests.de('{"cau":[{"id":"a","dang":"la","de":"x","dapAn":"1"}]}')),
  jsonb_build_array(tests.de('{"cau":[{"id":"a","dang":"dien-so","de":"","dapAn":"1"}]}')),
  jsonb_build_array(tests.de(jsonb_build_object('cau', tests.cau(101)))),
  jsonb_build_array(tests.de(jsonb_build_object('cau', tests.cau(1, repeat('a', 1000001))))),
  (select jsonb_agg(tests.de(jsonb_build_object('ten', 'pgTAP nhiều ' || i))) from generate_series(1, 31) i)]) x;
select is(tests.ma_loi(public.quan_tri_luu_de(jsonb_build_array(tests.de('{"ten":"pgTAP đúng"}'), tests.de('{"ten":"pgTAP sai","lop":9}')))), 'DU_LIEU_SAI', 'một đề sai thì cả lô bị từ chối');
select is(tests.so(), 2::bigint, 'gói sai không lưu đề nào');
select is(public.quan_tri_luu_de(jsonb_build_array(tests.de(jsonb_build_object('ten', 'pgTAP trăm câu', 'cau', tests.cau(100))))) ->> 'ok', 'true', 'đúng 100 câu thì nhận');
select tests.nguoi(tests.u(8), 'aal2'); -- đếm lại từ đầu
select is((select count(*) from (select public.quan_tri_xoa_de(tests.u(1)) r from generate_series(1, 61)) x where tests.ma_loi(x.r) = 'QUA_NHIEU'), 1::bigint, 'quá 60 lần một phút thì phải chờ');

-- ================================================================ Quyền ghi thẳng: cả quản trị cũng không
select tests.nguoi(tests.u(8), 'aal2');
select throws_ok($$insert into public.de_nhap (ten, mon, lop, cau) values ('pgTAP thẳng', 'toan', 1, '[{}]')$$, '42501', null, 'không thêm thẳng vào bảng');
select throws_ok($$update public.de_nhap set ten = 'pgTAP sửa'$$, '42501', null, 'không sửa thẳng');
select throws_ok($$delete from public.de_nhap$$, '42501', null, 'không xoá thẳng');

-- ================================================================ Người không được lưu, xoá
select tests.nguoi(tests.u(8), 'aal1');
select is(tests.ma_loi(public.quan_tri_luu_de(jsonb_build_array(tests.de('{"ten":"pgTAP aal1"}')))), 'KHONG_CO_QUYEN', 'quản trị chưa qua lớp hai không lưu được');
select is(tests.ma_loi(public.quan_tri_xoa_de(tests.id_de())), 'KHONG_CO_QUYEN', 'và không xoá được');
select tests.nguoi(tests.u(9), 'aal2');
select is(tests.ma_loi(public.quan_tri_luu_de(jsonb_build_array(tests.de('{"ten":"pgTAP gv"}')))), 'KHONG_CO_QUYEN', 'giáo viên không lưu được');
select is(tests.ma_loi(public.quan_tri_xoa_de(tests.id_de())), 'KHONG_CO_QUYEN', 'giáo viên không xoá được');
select tests.nguoi(tests.u(1), 'aal2');
select is(tests.ma_loi(public.quan_tri_luu_de(jsonb_build_array(tests.de('{"ten":"pgTAP ph"}')))), 'KHONG_CO_QUYEN', 'phụ huynh không lưu được');
select is(tests.ma_loi(public.quan_tri_xoa_de(tests.id_de())), 'KHONG_CO_QUYEN', 'phụ huynh không xoá được');
select is(tests.so(), 3::bigint, 'các lần bị từ chối không đổi dữ liệu');

-- ================================================================ Đọc
select is((select count(*) from public.de_nhap where ten like 'pgTAP%'), 3::bigint, 'phụ huynh đọc được đề');
select tests.nguoi(tests.u(2));
select is((select count(*) from public.de_nhap where ten like 'pgTAP%'), 3::bigint, 'nhà khác cũng đọc được (đề dùng chung)');

reset role;
update auth.users set banned_until = now() + interval '1 day' where id = tests.u(2);
select tests.nguoi(tests.u(2));
select is((select count(*) from public.de_nhap), 0::bigint, 'tài khoản bị khoá không đọc được');

reset role;
set local role anon;
select throws_ok('select * from public.de_nhap', '42501', null, 'khách không đọc được');
select throws_ok($$select public.quan_tri_luu_de('[]')$$, '42501', null, 'khách không gọi được hàm lưu');
select throws_ok($$select public.quan_tri_xoa_de(tests.u(1))$$, '42501', null, 'khách không gọi được hàm xoá');
reset role;

-- ================================================================ Xoá
select tests.nguoi(tests.u(8), 'aal2');
select is(public.quan_tri_xoa_de(tests.id_de()) ->> 'ok', 'true', 'quản trị xoá được');
select is(tests.so(), 2::bigint, 'đề đã mất');
select is(tests.nk('xoa-de'), 1::bigint, 'ghi nhật ký xoá');
select is(public.quan_tri_xoa_de(tests.u(1)) ->> 'ok', 'true', 'xoá đề không còn vẫn ok');
select is(tests.nk('xoa-de'), 1::bigint, 'và không ghi thêm nhật ký');

select * from finish();
rollback;
