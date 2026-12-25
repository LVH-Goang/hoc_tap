-- Tài khoản cấp sẵn và VIP (migration 20261224020000): ai được gọi, VIP mở bài trả phí, đặt lại mật khẩu chỉ với tài khoản cấp sẵn.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(65);
create schema tests;
-- Đăng nhập như một người dùng. aal mặc định aal1 (chưa qua lớp hai); quản trị cần aal2.
create function tests.nguoi(p uuid, p_aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', p_aal)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
end $$;
create function tests.khach() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', 'anon', true);
  set local role anon;
end $$;
create function tests.dich_vu() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  perform set_config('request.jwt.claim.role', 'service_role', true);
  set local role service_role;
end $$;
create function tests.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Gọi một hàm trả jsonb và đổi lỗi SQL thô thành chữ "EXC: ..." để test báo FAIL thay vì làm chết cả file
create function tests.ma_loi(p jsonb) returns text language sql immutable as $$ select p -> 'loi' ->> 'ma' $$;
create table tests.luu (k text primary key, v jsonb);
grant usage on schema tests to authenticated, anon, service_role;
grant execute on all functions in schema tests to authenticated, anon, service_role;
grant all on tests.luu to authenticated, anon, service_role;


-- 1 = A tự đăng ký, 2 = B tài khoản cấp sẵn, 3 = C chưa xác minh email, 8 = quản trị, 9 = giáo viên
insert into auth.users (id, email, email_confirmed_at) values
  (tests.u(1), 'a@thu.local', now()), (tests.u(2), 'nha-b@phu-huynh.invalid', now()), (tests.u(3), 'c@thu.local', null),
  (tests.u(8), 'qt@thu.local', now()), (tests.u(9), 'gv@thu.local', now());
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien');
create function tests.gd(n int) returns uuid language sql stable security definer set search_path = '' as $$ select id from public.gia_dinh where chu_id = tests.u(n) $$;
grant execute on function tests.gd(int) to authenticated, anon, service_role;
insert into public.bai_hoc (ma, phien_ban, trang_thai, noi_dung, mien_phi) values ('PV1', 1, 'da-duyet', '{"ten":"Bai tra phi"}', false);
create function tests.thay_bai() returns int language sql stable set search_path = '' as $$ select count(*)::int from public.bai_hoc where ma = 'PV1' $$;
create function tests.ten_ds(p text) returns text language sql set search_path = '' as $$
  select string_agg((x ->> 'ten') || ':' || (x ->> 'coTen') || ':' || (x ->> 'vip'), ',' order by x ->> 'ten')
  from jsonb_array_elements(public.quan_tri_ds_tai_khoan(jsonb_build_object('tuKhoa', p)) -> 'taiKhoan') x
  where x ->> 'ten' in ('a@thu.local', 'nha-b', 'c@thu.local', 'qt@thu.local', 'gv@thu.local') $$;
grant execute on all functions in schema tests to authenticated;

-- ================================================================ Khách và phụ huynh không làm gì được
select tests.khach();
select throws_ok('select * from public.vip', '42501', null, 'anon không đọc vip');
select throws_ok('select * from public.tai_khoan_cap', '42501', null, 'anon không đọc tai_khoan_cap');
select throws_ok(format($$select public.quan_tri_dat_vip(%L, true)$$, tests.gd(1)), '42501', null, 'anon không gọi quan_tri_dat_vip');
select throws_ok($$select public.quan_tri_ds_tai_khoan('{}'::jsonb)$$, '42501', null, 'anon không gọi quan_tri_ds_tai_khoan');
reset role;
select tests.nguoi(tests.u(1), 'aal2');
select throws_ok(format($$insert into public.vip (gia_dinh_id) values (%L)$$, tests.gd(1)), '42501', null, 'A không tự thêm mình vào VIP');
select throws_ok('delete from public.vip', '42501', null, 'A không xoá VIP');
select throws_ok('select * from public.tai_khoan_cap', '42501', null, 'A không đọc được mọi cột của bảng tên đăng nhập');
select is((select count(*)::int from (select ten from public.tai_khoan_cap) x), 0, 'A không thấy tên đăng nhập của nhà khác');
select is(tests.ma_loi(public.quan_tri_dat_vip(tests.gd(1), true)), 'KHONG_CO_QUYEN', 'A (aal2, không vai trò) không tự tích VIP');
select is(tests.ma_loi(public.quan_tri_ds_tai_khoan('{}'::jsonb)), 'KHONG_CO_QUYEN', 'A không xem được danh sách phụ huynh');
select throws_ok(format($$select public.ghi_vip(%L, %L, true)$$, tests.u(8), tests.gd(1)), '42501', null, 'A không gọi ghi_vip');
select throws_ok(format($$select public.quan_tri_ghi_dat_lai(%L, %L)$$, tests.u(8), tests.u(2)), '42501', null, 'A không gọi quan_tri_ghi_dat_lai');
select throws_ok(format($$select public.quan_tri_ghi_tai_khoan(%L, %L, 'tu-cap', '', true)$$, tests.u(8), tests.u(1)), '42501', null, 'A không gọi quan_tri_ghi_tai_khoan');
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'false', 'trước khi tích: A không có gói');
select is(tests.thay_bai(), 0, 'trước khi tích: A không đọc được bài trả phí');
select tests.nguoi(tests.u(9), 'aal2');
select is(tests.ma_loi(public.quan_tri_dat_vip(tests.gd(1), true)), 'KHONG_CO_QUYEN', 'giáo viên không tích VIP');
select is(tests.ma_loi(public.quan_tri_ds_tai_khoan('{}'::jsonb)), 'KHONG_CO_QUYEN', 'giáo viên không xem danh sách phụ huynh');
select tests.nguoi(tests.u(8), 'aal1');
select is(tests.ma_loi(public.quan_tri_dat_vip(tests.gd(1), true)), 'KHONG_CO_QUYEN', 'quản trị chưa qua lớp hai không tích VIP');
reset role;

-- ================================================================ Cấp tài khoản (Edge gọi bằng khoá dịch vụ)
select tests.dich_vu();
select is(tests.ma_loi(public.quan_tri_ghi_tai_khoan(tests.u(9), tests.u(2), 'nha-b', '', false)), 'KHONG_CO_QUYEN', 'giáo viên không cấp tài khoản');
select is(public.quan_tri_ghi_tai_khoan(tests.u(8), tests.u(2), 'nha-b', '  mẹ Lan ', true) ->> 'giaDinhId', tests.gd(2)::text, 'quản trị cấp tài khoản, trả mã gia đình');
select throws_ok(format($$select public.quan_tri_ghi_tai_khoan(%L, %L, 'Tên Sai', '', false)$$, tests.u(8), tests.u(3)), '23514', null, 'tên sai dạng bị chặn ở bảng');
select is(tests.ma_loi(public.quan_tri_ghi_dat_lai(tests.u(8), tests.u(1))), 'DU_LIEU_SAI', 'không đặt lại được mật khẩu của người tự đăng ký');
select is(tests.ma_loi(public.quan_tri_ghi_dat_lai(tests.u(8), tests.u(8))), 'DU_LIEU_SAI', 'không đặt lại được mật khẩu của quản trị');
select is(tests.ma_loi(public.quan_tri_ghi_dat_lai(tests.u(9), tests.u(2))), 'KHONG_CO_QUYEN', 'giáo viên không đặt lại mật khẩu');
reset role;
insert into auth.sessions (id, user_id, created_at, updated_at) values (tests.u(501), tests.u(1), now(), now()), (tests.u(502), tests.u(2), now(), now());
select tests.dich_vu();
select is(public.quan_tri_ghi_dat_lai(tests.u(8), tests.u(2)) ->> 'ten', 'nha-b', 'đặt lại được với tài khoản cấp sẵn');
reset role;
select is((select string_agg(user_id::text, ',') from auth.sessions where user_id in (tests.u(1), tests.u(2))), tests.u(1)::text, 'đặt lại thì chỉ các máy của đúng tài khoản đó bị đăng xuất');
select is((select ghi_chu from public.tai_khoan_cap where user_id = tests.u(2)), 'mẹ Lan', 'ghi chú được cắt khoảng trắng');

-- ================================================================ Tự đăng ký bằng tên (Edge dang-ky)
insert into auth.users (id, email, email_confirmed_at) values (tests.u(4), 'nha-d@phu-huynh.invalid', now());
select tests.dich_vu();
select lives_ok(format($$select public.ghi_dang_ky(%L, 'nha-d', ' 0912 345 678 ')$$, tests.u(4)), 'ghi được tên vừa đăng ký');
select throws_ok(format($$select public.ghi_dang_ky(%L, 'nha-b', '')$$, tests.u(1)), '23505', null, 'tên đã có người dùng thì từ chối');
select is((select count(*)::int from generate_series(1, 7) where public.xin_dang_ky(repeat('a', 64), 'dang-ky')), 5, 'một nơi chỉ được 5 lượt một giờ');
select is(public.xin_dang_ky(repeat('b', 64), 'dang-ky'), true, 'nơi khác không bị vạ lây');
select is(public.xin_dang_ky(repeat('a', 64), 'quen'), true, 'hết lượt đăng ký thì vẫn còn lượt lấy lại mật khẩu');
reset role;
insert into public.luot_dang_ky (noi, viec) select repeat('d', 64), 'dang-ky' from generate_series(1, 300);
select tests.dich_vu();
select is(public.xin_dang_ky(repeat('e', 64), 'dang-ky'), false, 'cả web quá 300 lượt đăng ký một giờ thì dừng');
select is(public.xin_dang_ky(repeat('e', 64), 'quen'), true, 'đăng ký bị dồn không khoá việc lấy lại mật khẩu');
select is(public.dat_ma_khoi_phuc('nha-d', repeat('1', 64)), true, 'gắn được mã khôi phục');
select is(public.dung_ma_khoi_phuc('nha-d', repeat('2', 64), repeat('3', 64)), null, 'mã sai: không đổi gì');
select is(public.dung_ma_khoi_phuc('nha-b', repeat('1', 64), repeat('3', 64)), null, 'mã của nhà khác: không dùng được');
select is(public.dung_ma_khoi_phuc('nha-d', repeat('1', 64), repeat('3', 64)), tests.u(4), 'mã đúng: trả tài khoản');
select is(public.dung_ma_khoi_phuc('nha-d', repeat('1', 64), repeat('4', 64)), null, 'mã chỉ dùng một lần');
reset role;
select tests.nguoi(tests.u(4));
select throws_ok('select ma_bam from public.tai_khoan_cap', '42501', null, 'không đọc được bản băm của mã khôi phục');
select throws_ok($$select public.dat_ma_khoi_phuc('nha-d', repeat('5', 64))$$, '42501', null, 'người dùng không tự gắn mã');
select throws_ok($$select public.dung_ma_khoi_phuc('nha-d', repeat('3', 64), repeat('5', 64))$$, '42501', null, 'người dùng không gọi thẳng dung_ma_khoi_phuc');
select throws_ok($$select public.xin_dang_ky(repeat('c', 64), 'dang-ky')$$, '42501', null, 'người dùng không gọi thẳng xin_dang_ky');
select throws_ok(format($$select public.ghi_dang_ky(%L, 'ten-khac', '')$$, tests.u(4)), '42501', null, 'người dùng không tự đổi tên qua ghi_dang_ky');
select throws_ok('select * from public.luot_dang_ky', '42501', null, 'không đọc được lượt đăng ký');
select throws_ok('select ghi_chu from public.tai_khoan_cap', '42501', null, 'phụ huynh không đọc ghi chú của quản trị');
select is((select string_agg(ten || ':' || lien_he, ',') from public.tai_khoan_cap), 'nha-d:0912 345 678', 'phụ huynh chỉ đọc tên và số liên hệ của mình');
select tests.nguoi(tests.u(8), 'aal2');
select is((select (x ->> 'tuDangKy') || (x ->> 'coTen') || (x ->> 'lienHe') from jsonb_array_elements(public.quan_tri_ds_tai_khoan('{"tuKhoa":"0912 345"}') -> 'taiKhoan') x where x ->> 'ten' = 'nha-d'), 'truetrue0912 345 678', 'quản trị tìm được theo số liên hệ');
reset role;
delete from auth.users where id = tests.u(4);

-- ================================================================ VIP
select tests.nguoi(tests.u(2));
select is(public.quyen_dung_cua_toi(), '{"ok": true, "vip": true, "conGoi": true, "sapHet": false}'::jsonb, 'B được cấp kèm VIP: có quyền, không có ngày hết hạn');
select is(tests.thay_bai(), 1, 'B (VIP) đọc được bài trả phí');
select is((select count(*)::int from public.vip), 1, 'B chỉ thấy dòng VIP của nhà mình');
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.ten_ds(''), 'a@thu.local:false:false,nha-b:true:true', 'danh sách: có người tự đăng ký và người được cấp; không có quản trị, giáo viên, email chưa xác minh');
select is(tests.ten_ds('MẸ LAN'), 'nha-b:true:true', 'tìm theo ghi chú, không phân biệt chữ hoa');
select is(public.quan_tri_dat_vip(tests.gd(1), true) ->> 'ok', 'true', 'quản trị tích VIP cho A');
select is(public.quan_tri_dat_vip(tests.gd(1), true) ->> 'ok', 'true', 'tích lại lần nữa vẫn xong');
select is(tests.ma_loi(public.quan_tri_dat_vip(gen_random_uuid(), true)), 'DU_LIEU_SAI', 'gia đình không có thật thì từ chối');
select is(tests.ma_loi(public.quan_tri_dat_vip(tests.gd(1), null)), 'DU_LIEU_SAI', 'thiếu lựa chọn thì từ chối, không tự hiểu là bỏ tích');
reset role;
insert into public.quyen_dung (gia_dinh_id, goi_id, het_han_luc) select tests.gd(1), id, now() + interval '3 days' from public.goi where ma = 'thang';
select tests.nguoi(tests.u(1));
select is(public.quyen_dung_cua_toi() - 'hetHanLuc', '{"ok": true, "vip": true, "conGoi": true, "sapHet": false}'::jsonb, 'A vừa có gói vừa VIP: không bị nhắc sắp hết hạn');
select ok(public.quyen_dung_cua_toi() ? 'hetHanLuc', 'hạn của gói đã mua vẫn được giữ');
select tests.nguoi(tests.u(8), 'aal2');
select is(public.quan_tri_dat_vip(tests.gd(1), false) ->> 'ok', 'true', 'bỏ tích VIP của A');
select tests.nguoi(tests.u(1));
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'true', 'bỏ VIP: gói đã mua vẫn còn');
reset role;
delete from public.quyen_dung where gia_dinh_id = tests.gd(1);
select tests.nguoi(tests.u(1));
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'false', 'không VIP, không gói: hết quyền');
select is(tests.thay_bai(), 0, 'A lại không đọc được bài trả phí');
reset role;
select is((select string_agg(hanh_dong, ',' order by id) from public.nhat_ky_quan_tri where nguoi_id = tests.u(8) and hanh_dong <> 'xem-tai-khoan'),
  'cap-tai-khoan,bat-vip,dat-lai-mat-khau,bat-vip,tat-vip', 'nhật ký đủ từng việc, tích lặp không ghi hai lần');
delete from auth.users where id = tests.u(2);
select is((select count(*)::int from public.vip) + (select count(*)::int from public.tai_khoan_cap where ten = 'nha-b'), (select count(*)::int from public.vip where gia_dinh_id <> tests.gd(1)), 'xoá tài khoản B: mất VIP và dòng cấp sẵn');

select * from finish();
rollback;
