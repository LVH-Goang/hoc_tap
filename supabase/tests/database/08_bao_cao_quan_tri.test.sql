-- Báo cáo quản trị (migration 20261224060000): ai được xem, đếm đúng, không lộ tên bé.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();
create schema tests;
create function tests.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
create function tests.b(n int) returns uuid language sql immutable as $$ select ('70000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
create function tests.nguoi(p uuid, p_aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', p_aal)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  set local role authenticated;
end $$;
grant usage on schema tests to authenticated;
grant execute on all functions in schema tests to authenticated;
-- Máy có sẵn dữ liệu thật nên so phần tăng thêm: chụp báo cáo trước và sau khi thêm dữ liệu thử
insert into auth.users (id, email, email_confirmed_at) values (tests.u(8), 'qt@thu.local', now()), (tests.u(9), 'gv@thu.local', now()), (tests.u(3), 'ph@thu.local', now());
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien');
create temp table bc (lan int, d jsonb); grant all on bc to authenticated;
select tests.nguoi(tests.u(8), 'aal2');
insert into bc select 1, public.quan_tri_bao_cao();
reset role;
insert into auth.users (id, email, email_confirmed_at) values (tests.u(1), 'a@thu.local', now());
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) select tests.b(1), id, 'BiMatCuaA', 'meo', 3 from public.gia_dinh where chu_id = tests.u(1);
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) select tests.b(2), id, 'BiMatCuaB', 'tho', 5 from public.gia_dinh where chu_id = tests.u(1);
insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung)
  select gen_random_uuid(), tests.b(1), 'ZZ-KHO', now() - interval '1 second', now(), 10, 2 from generate_series(1, 6)
  union all select gen_random_uuid(), tests.b(1), 'ZZ-IT', now() - interval '1 second', now(), 10, 0 from generate_series(1, 4)
  union all select gen_random_uuid(), tests.b(2), 'ZZ-CU', now() - interval '20 days 1 second', now() - interval '20 days', 10, 10
  union all select gen_random_uuid(), tests.b(2), 'ZZ-CU', now() - interval '40 days 1 second', now() - interval '40 days', 10, 10;
insert into public.giao_dich (ma_giao_dich, ma_don_nhan, so_tien, ket_qua, luc) values ('thu-bc-1', 'x', 69000, 'da-mo-goi', now()), ('thu-bc-2', 'x', 50000, 'cho-kiem-tra', now());
-- Số bé đếm theo câu trả lời: bé 1 làm bài hôm nay, bé 2 chỉ ôn tập hôm nay (không có lượt làm bài nào của hôm nay)
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, tuong_tu, luc, ngay, giay)
  select gen_random_uuid(), b, gen_random_uuid(), 'ZZ-KHO', 'm', 1, k, '1', true, 1, false, now(), (now() at time zone 'Asia/Ho_Chi_Minh')::date, 5 from unnest(array[tests.b(1), tests.b(2)]) b, generate_series(1, 3) k;
-- Khoản đến trễ, quản trị đã cấp gói
insert into public.don_hang (id, ma_don, gia_dinh_id, goi_id, so_tien, khoa_chong_lap, het_han_thanh_toan_luc)
  select '90000000-0000-4000-8000-000000000001', 'KV-0123456789', g.id, (select id from public.goi where ma = 'thang'), g2.gia, 'thu-bao-cao-1', now() + interval '1 hour' from public.gia_dinh g, public.goi g2 where g.chu_id = tests.u(1) and g2.ma = 'thang';
update public.don_hang set trang_thai = 'da-tra', goi_het_han_luc = now() + interval '30 days' where id = '90000000-0000-4000-8000-000000000001';
insert into public.giao_dich (ma_giao_dich, don_id, ma_don_nhan, so_tien, ket_qua, da_xu_ly, luc) values ('thu-bc-3', '90000000-0000-4000-8000-000000000001', 'x', 69000, 'cho-kiem-tra', true, now());
select tests.nguoi(tests.u(8), 'aal2');
insert into bc select 2, public.quan_tri_bao_cao();
create function pg_temp.tang(duong text[]) returns bigint language sql as $$ select (select (d #>> duong)::bigint from bc where lan = 2) - (select (d #>> duong)::bigint from bc where lan = 1) $$;
select is(pg_temp.tang('{soNha}'), 1::bigint, 'thêm một nhà');
select is(pg_temp.tang('{nhaMoi}'), 1::bigint, 'nhà đó là nhà mới');
select is(pg_temp.tang('{beTheoLop,2,so}'), 1::bigint, 'lớp 3 thêm một bé');
select is(pg_temp.tang('{beTheoLop,2,dangHoc}'), 1::bigint, 'mười lượt của một bé chỉ tính một bé');
select is(pg_temp.tang('{beTheoLop,4,dangHoc}'), 1::bigint, 'bé chỉ ôn tập cũng là đang học');
select is(pg_temp.tang('{theoNgay,29,luot}'), 10::bigint, 'hôm nay thêm 10 lượt');
select is(pg_temp.tang('{theoNgay,29,be}'), 2::bigint, 'hôm nay thêm hai bé, một bé chỉ ôn');
select is(pg_temp.tang('{theoNgay,9,luot}'), 1::bigint, '20 ngày trước thêm một lượt, 40 ngày trước không tính');
select is(jsonb_array_length((select d -> 'theoNgay' from bc where lan = 2)), 30, 'đủ 30 ngày');
select is(jsonb_array_length((select d -> 'thu' from bc where lan = 2)), 6, 'đủ 6 tháng');
select is(pg_temp.tang('{thu,5,tien}'), 138000::bigint, 'cộng khoản tự mở gói và khoản trễ đã được cấp gói, không cộng khoản còn chờ');
select is(pg_temp.tang('{choXuLy}'), 1::bigint, 'khoản chờ đếm riêng');
select ok((select d -> 'baiKho' @> '[{"ma":"ZZ-KHO","dung":12,"cau":60}]' from bc where lan = 2), 'bài đúng 20% vào nhóm hay sai');
select ok(not (select d -> 'baiKho' @> '[{"ma":"ZZ-IT"}]' from bc where lan = 2), 'mới 4 lượt thì chưa kết luận');
select unalike((select d::text from bc where lan = 2), '%BiMat%', 'không có biệt danh của bé');
select unalike((select d::text from bc where lan = 2), '%thu.local%', 'không có email của phụ huynh');
reset role;
select tests.nguoi(tests.u(8));
select is(public.quan_tri_bao_cao() -> 'loi' ->> 'ma', 'KHONG_CO_QUYEN', 'chưa qua hai lớp: từ chối');
reset role;
select tests.nguoi(tests.u(9), 'aal2');
select is(public.quan_tri_bao_cao() -> 'loi' ->> 'ma', 'KHONG_CO_QUYEN', 'giáo viên: từ chối');
reset role;
select tests.nguoi(tests.u(3), 'aal2');
select is(public.quan_tri_bao_cao() -> 'loi' ->> 'ma', 'KHONG_CO_QUYEN', 'phụ huynh: từ chối');
reset role;
set local role anon;
select throws_ok('select public.quan_tri_bao_cao()', '42501', null, 'khách không gọi được');
reset role;
select * from finish();
rollback;
