-- Thưởng tháng (migration 20261224050000): ai được gọi, đếm ngày, mỗi khối một bé, không lộ dữ liệu nhà khác.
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
create function tests.ma_loi(p jsonb) returns text language sql immutable as $$ select p -> 'loi' ->> 'ma' $$;
create function tests.truoc() returns date language sql stable as $$ select (date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') - interval '1 month')::date $$;
create function tests.nay() returns date language sql stable as $$ select date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date $$;
grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;

-- 1 = nhà A (bé 1 lớp 3, bé 2 lớp 1), 2 = nhà B (bé 3 lớp 3 trùng tên, bé 4 lớp 3 chưa đủ ngày), 8 quản trị, 9 giáo viên
insert into auth.users (id, email, email_confirmed_at) values (tests.u(1), 'a@thu.local', now()), (tests.u(2), 'b@thu.local', now()), (tests.u(8), 'qt@thu.local', now()), (tests.u(9), 'gv@thu.local', now());
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien');
create function tests.gd(n int) returns uuid language sql stable security definer set search_path = '' as $$ select id from public.gia_dinh where chu_id = tests.u(n) $$;
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y) values (tests.gd(1), 'v1', true);
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) values
  (tests.b(1), tests.gd(1), 'Mèo Con', 'meo', 3), (tests.b(2), tests.gd(1), 'Tôm', 'ca', 1), (tests.b(3), tests.gd(2), 'Mèo Con', 'meo', 3), (tests.b(4), tests.gd(2), 'Na', 'tho', 3);
-- so_ngay ngày, mỗi ngày so_cau câu
create function tests.hoc(p_be uuid, p_thang date, so_ngay int, so_cau int, lan int default 1, tt boolean default false) returns void language sql as $$
  insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, tuong_tu, luc, ngay, giay)
  select gen_random_uuid(), p_be, gen_random_uuid(), 'T3-01', 'm', 1, c, '1', true, lan, tt, now(), p_thang + (d - 1), 5 from generate_series(1, so_ngay) d, generate_series(1, so_cau) c $$;
select tests.hoc(tests.b(1), tests.truoc(), 14, 10);
select tests.hoc(tests.b(2), tests.truoc(), 12, 10);
select tests.hoc(tests.b(3), tests.truoc(), 12, 11);
select tests.hoc(tests.b(4), tests.truoc(), 11, 10);
select tests.hoc(tests.b(4), tests.truoc(), 20, 9);            -- 11 ngày đủ câu, còn lại 9 câu một ngày thì không tính
select tests.hoc(tests.b(4), (tests.truoc() + 14), 3, 10, 2);  -- làm lại lần hai không tính
select tests.hoc(tests.b(4), (tests.truoc() + 17), 3, 10, 1, true); -- câu tương tự không tính
select is(public.so_ngay_hoc(tests.b(1), tests.truoc()), 14, 'đếm đúng 14 ngày');
select is(public.so_ngay_hoc(tests.b(4), tests.truoc()), 11, 'ngày 9 câu, câu làm lại, câu tương tự: không tính');
select is(public.so_ngay_hoc(tests.b(1), tests.nay()), 0, 'tháng khác không lẫn');

-- ================================================================ Phụ huynh
set local role anon;
select throws_ok('select public.thuong_cua_toi()', '42501', null, 'khách không gọi được thuong_cua_toi');
select throws_ok('select * from public.thuong_thang', '42501', null, 'khách không đọc được thuong_thang');
reset role;
select tests.nguoi(tests.u(1));
select is(jsonb_array_length(public.thuong_cua_toi() -> 'be'), 2, 'A chỉ thấy hai bé nhà mình');
select is((public.thuong_cua_toi() -> 'be' -> 0 ->> 'soNgayTruoc')::int, 14, 'A thấy số ngày tháng trước');
select is(public.thuong_cua_toi() -> 'be' -> 0 -> 'ma', null, 'mặc định không tham gia');
select ok((public.thuong_dat_tham_gia(tests.b(1), true) ->> 'ma')::int between 1000 and 9999, 'tham gia: có mã 4 số');
select is(public.thuong_dat_tham_gia(tests.b(1), true) -> 'ma', public.thuong_cua_toi() -> 'be' -> 0 -> 'ma', 'gọi lại vẫn một mã');
select is(tests.ma_loi(public.thuong_dat_tham_gia(tests.b(3), true)), 'KHONG_CO_QUYEN', 'A không đăng ký hộ bé nhà B');
select throws_ok(format('insert into public.thuong_tham_gia (be_id, ma) values (%L, 1234)', tests.b(2)), '42501', null, 'không ghi thẳng bảng');
select is((public.thuong_dat_tham_gia(tests.b(2), true) ->> 'ok')::boolean, true, 'bé thứ hai cũng tham gia được');
select throws_ok(format('select public.so_ngay_hoc(%L, current_date)', tests.b(3)), '42501', null, 'người dùng không gọi hàm nội bộ');
select is(tests.ma_loi(public.quan_tri_ds_thuong(tests.truoc())), 'KHONG_CO_QUYEN', 'phụ huynh không xem được danh sách');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(1))), 'KHONG_CO_QUYEN', 'phụ huynh không tự trao');
reset role;
select tests.nguoi(tests.u(2));
select is(tests.ma_loi(public.thuong_dat_tham_gia(tests.b(3), true)), 'CHUA_DONG_Y', 'chưa đồng ý lưu dữ liệu thì chưa tham gia được');
reset role;
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y) values (tests.gd(2), 'v1', true);
select tests.nguoi(tests.u(2));
select is((public.thuong_dat_tham_gia(tests.b(4), true) ->> 'ok')::boolean, true, 'B cho bé 4 tham gia');
reset role;

-- ================================================================ Quản trị
select tests.nguoi(tests.u(9), 'aal2');
select is(tests.ma_loi(public.quan_tri_ds_thuong(tests.truoc())), 'KHONG_CO_QUYEN', 'giáo viên không xem được');
reset role;
select tests.nguoi(tests.u(8));
select is(tests.ma_loi(public.quan_tri_ds_thuong(tests.truoc())), 'KHONG_CO_QUYEN', 'quản trị chưa qua hai lớp: từ chối');
reset role;
select tests.nguoi(tests.u(8), 'aal2');
select is((select string_agg(x ->> 'beId', ',' order by x ->> 'beId') from jsonb_array_elements(public.quan_tri_ds_thuong(tests.truoc()) -> 'ungVien') x where x ->> 'taiKhoan' in ('a@thu.local', 'b@thu.local')),
  tests.b(1) || ',' || tests.b(2), 'chỉ bé đủ 12 ngày VÀ có bật tham gia');
select is(tests.ma_loi(public.quan_tri_ds_thuong(tests.truoc() + 3)), 'DU_LIEU_SAI', 'tháng phải là ngày đầu tháng');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.nay(), tests.b(1))), 'DU_LIEU_SAI', 'tháng chưa hết: chưa trao được');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(4))), 'DU_LIEU_SAI', 'chưa đủ 12 ngày: không trao được');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(3))), 'DU_LIEU_SAI', 'không tham gia: không trao được');
select is((public.quan_tri_trao_thuong(tests.truoc(), tests.b(1)) ->> 'ok')::boolean, true, 'trao cho bé 1');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(1))), 'DU_LIEU_SAI', 'mỗi khối một lần mỗi tháng');
reset role;
select ok((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(1)) between now() + interval '29 days' and now() + interval '31 days', 'nhà A được 30 ngày');
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'trao-thuong' and doi_tuong = tests.gd(1)::text), 1, 'ghi nhật ký một lần');
-- Nhà đang có gói năm được cộng ngày, không bị đổi loại gói
update public.quyen_dung set goi_id = (select id from public.goi where ma = 'nam'), het_han_luc = now() + interval '100 days' where gia_dinh_id = tests.gd(1);
select tests.nguoi(tests.u(8), 'aal2');
select is((public.quan_tri_trao_thuong(tests.truoc(), tests.b(2)) ->> 'ok')::boolean, true, 'khối khác vẫn trao được');
reset role;
select ok((select q.het_han_luc > now() + interval '129 days' and g.ma = 'nam' from public.quyen_dung q join public.goi g on g.id = q.goi_id where q.gia_dinh_id = tests.gd(1)), 'cộng 30 ngày vào hạn cũ, giữ gói năm');

-- Đổi lớp sau khi được thưởng: không được thưởng lần hai cùng tháng
update public.be set lop = 5 where id = tests.b(1);
select tests.nguoi(tests.u(8), 'aal2');
select ok(not (public.quan_tri_ds_thuong(tests.truoc()) -> 'ungVien' @> jsonb_build_array(jsonb_build_object('beId', tests.b(1)))), 'bé đã được thưởng tháng đó không còn trong danh sách chọn');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(1))), 'DU_LIEU_SAI', 'đổi lớp rồi cũng không được thưởng lần hai');
reset role;
update public.be set lop = 3 where id = tests.b(1);
-- Rút đồng ý: không được xét
select tests.hoc(tests.b(4), (tests.truoc() + 24), 1, 10);
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y, luc) values (tests.gd(2), 'v1', false, clock_timestamp() + interval '1 second');
update public.be set lop = 4 where id = tests.b(4);
select tests.nguoi(tests.u(8), 'aal2');
select ok(not (public.quan_tri_ds_thuong(tests.truoc()) -> 'ungVien' @> jsonb_build_array(jsonb_build_object('beId', tests.b(4)))), 'nhà đã rút đồng ý không hiện với quản trị');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(4))), 'DU_LIEU_SAI', 'nhà đã rút đồng ý không được trao');
reset role;

-- ================================================================ Công bố
select tests.nguoi(tests.u(2));
select is((select x - 'ma' from jsonb_array_elements(public.thuong_cua_toi() -> 'daTrao') x where x ->> 'ten' = 'Mèo Con' and (x ->> 'lop')::int = 3 and x ->> 'thang' = to_char(tests.truoc(), 'YYYY-MM')),
  jsonb_build_object('thang', to_char(tests.truoc(), 'YYYY-MM'), 'lop', 3, 'ten', 'Mèo Con', 'cuaToi', false, 'moi', true), 'B chỉ thấy tháng, lớp, biệt danh, mã của bé nhà A');
select is_empty('select 1 from public.thuong_thang', 'B không đọc được dòng của nhà A trong bảng');
reset role;
select tests.nguoi(tests.u(1));
select is((select count(*)::int from jsonb_array_elements(public.thuong_cua_toi() -> 'daTrao') x where (x ->> 'cuaToi')::boolean), 2, 'A thấy hai bé nhà mình được thưởng');
reset role;
update public.be set biet_danh = 'Tên Mới' where id = tests.b(1);
select tests.nguoi(tests.u(2));
select ok(public.thuong_cua_toi() -> 'daTrao' @> '[{"ten":"Tên Mới"}]', 'đổi biệt danh thì nhà khác thấy tên mới');
reset role;
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y, luc) values (tests.gd(1), 'v1', false, clock_timestamp() + interval '2 seconds');
select tests.nguoi(tests.u(2));
select ok(not (public.thuong_cua_toi() -> 'daTrao' @> '[{"ten":"Tên Mới"}]'), 'A dừng đồng bộ thì nhà khác không thấy bé nữa');
reset role;
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y, luc) values (tests.gd(1), 'v1', true, clock_timestamp() + interval '3 seconds');
update public.be set biet_danh = 'Mèo Con' where id = tests.b(1);
select tests.nguoi(tests.u(1));
select lives_ok(format('select public.thuong_dat_tham_gia(%L, false)', tests.b(1)), 'A rút cho bé 1');
reset role;
select tests.nguoi(tests.u(2));
select is((select count(*)::int from jsonb_array_elements(public.thuong_cua_toi() -> 'daTrao') x where x ->> 'ten' = 'Mèo Con' and (x ->> 'lop')::int = 3), 0, 'rút rồi thì nhà khác không thấy nữa');
reset role;
delete from public.be where id = tests.b(1);
select is_empty(format('select 1 from public.thuong_thang where be_id = %L', tests.b(1)), 'xoá bé là xoá luôn dữ liệu thưởng');
update public.be set lop = 3 where id = tests.b(4);
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y, luc) values (tests.gd(2), 'v1', true, clock_timestamp() + interval '4 seconds');
select tests.nguoi(tests.u(8), 'aal2');
select ok(public.quan_tri_ds_thuong(tests.truoc()) -> 'daTrao' @> '[{"lop":3,"beId":"","ten":"Bé đã xoá hồ sơ"}]', 'khối 3 vẫn hiện là đã trao');
select ok(public.quan_tri_ds_thuong(tests.truoc()) -> 'ungVien' @> jsonb_build_array(jsonb_build_object('beId', tests.b(4))), 'bé 4 đồng ý lại, đủ 12 ngày: là ứng viên khối 3');
select is(tests.ma_loi(public.quan_tri_trao_thuong(tests.truoc(), tests.b(4))), 'DU_LIEU_SAI', 'nhưng khối 3 không trao lại được');
reset role;
select * from finish();
rollback;
