-- Chặng 6 (C14, C15): gói, đơn hàng, giao dịch, quyền dùng, quản trị.
-- Phủ: khách và người dùng không ghi thẳng được bảng tiền; không tự mở gói, không tự thành quản trị; số tiền do máy chủ quyết;
-- cùng khoá chống lặp trả cùng đơn; thông báo từ cổng (đúng, sai số tiền, gửi lặp, đến trễ, đơn lạ); hết hạn gói khoá bài trả phí
-- nhưng giữ nguyên tiến độ; giáo viên không cấp gói, không thấy đơn; nhật ký chỉ thêm.
--
-- Cần: docker đang chạy, `npx supabase db reset` rồi `npx supabase test db`.
-- Trong một giao dịch now() không đổi, nên mọi hạn gói so sánh chính xác với now() + khoảng ngày.
begin;
delete from auth.users;
create extension if not exists pgtap with schema extensions;
select plan(247);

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

-- Gói: a1 miễn phí, a2 tháng 69 000 đ 30 ngày, a3 năm 590 000 đ 365 ngày (từ migration chặng 6)
-- Người dùng: 1 = A (phụ huynh, trả đúng), 2 = B (trả sai số tiền), 3 = C (trả thừa), 4 = D (trả thiếu), 5 = E (đến trễ),
--             6 = F (đơn đã hết hạn rồi mới trả), 7 = G (nhà khác chỉ để thử xem chéo), 8 = QT (quản trị), 9 = GV (giáo viên), 10 = H (đơn lạ)
insert into auth.users (id, email) values
  (tests.u(1), 'a@thu.local'), (tests.u(2), 'b@thu.local'), (tests.u(3), 'c@thu.local'), (tests.u(4), 'd@thu.local'), (tests.u(5), 'e@thu.local'),
  (tests.u(6), 'f@thu.local'), (tests.u(7), 'g@thu.local'), (tests.u(8), 'qt@thu.local'), (tests.u(9), 'gv@thu.local'), (tests.u(10), 'h@thu.local');
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y) select id, '2026-12', true from public.gia_dinh;
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien');
-- SECURITY DEFINER: chỉ để test tra mã gia đình khi đang ở vai service_role, vai này cố ý không có quyền đọc gia_dinh
create function tests.gd(n int) returns uuid language sql stable security definer set search_path = '' as $$ select id from public.gia_dinh where chu_id = tests.u(n) $$;
grant execute on function tests.gd(int) to authenticated, anon, service_role;

-- Bé và tiến độ của A (để kiểm tra hết hạn gói không làm mất gì)
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) values (tests.u(101), tests.gd(1), 'BeA', 'meo', 3);
insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung) values
  (tests.u(1001), tests.u(101), 'T1-01', '2026-12-10 01:00+00', '2026-12-10 01:10+00', 10, 9);
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay) values
  (tests.u(2001), tests.u(101), tests.u(1001), 'T1-01', 'm1', 1, 1, '5', true, 1, '2026-12-10 01:01+00', '2026-12-10', 7);
insert into public.tien_do (be_id, ma_bai, trang_thai, on_lai) values (tests.u(101), 'T1-01', 'dang-luyen', '2026-12-11');

-- Bài: P1 trả phí đã duyệt, P2 trả phí chờ duyệt, P3 trả phí bị trả lại, F1 miễn phí đã duyệt
insert into public.bai_hoc (ma, phien_ban, trang_thai, noi_dung, mien_phi) values
  ('P1', 1, 'da-duyet', '{"ten":"Bai tra phi da duyet"}', false), ('P2', 1, 'cho-duyet', '{"ten":"Bai tra phi cho duyet"}', false),
  ('P3', 1, 'tra-lai', '{"ten":"Bai tra phi bi tra"}', false), ('F1', 1, 'da-duyet', '{"ten":"Bai mien phi"}', true);
insert into public.cau_hoi (ma, phien_ban, ma_bai, trang_thai, noi_dung, mien_phi) values
  ('cP1', 1, 'P1', 'da-duyet', '{}', false), ('cP2', 1, 'P2', 'cho-duyet', '{}', false), ('cF1', 1, 'F1', 'da-duyet', '{}', true);

-- ================================================================ Cấu trúc
select has_table('public', t, 'có bảng ' || t) from unnest(array['goi', 'don_hang', 'giao_dich', 'quyen_dung', 'vai_tro_quan_tri', 'nhat_ky_quan_tri']) t;
select is((select relrowsecurity from pg_class where oid = ('public.' || t)::regclass), true, 'bật RLS: ' || t)
  from unnest(array['goi', 'don_hang', 'giao_dich', 'quyen_dung', 'vai_tro_quan_tri', 'nhat_ky_quan_tri']) t;
select is((select count(*)::int from public.goi), 3, 'có đúng 3 gói mẫu');
select is((select array_agg(gia order by gia) from public.goi), array[0, 69000, 590000], 'giá gói là số nguyên đồng 0, 69 000, 590 000');
select is((select count(*)::int from information_schema.columns where table_schema = 'public' and table_name in ('don_hang', 'giao_dich', 'quyen_dung')
  and column_name ~* '(so_the|card|cvv|cvc|chu_the|ngan_hang|so_tai_khoan|mat_khau)'), 0, 'không có cột nào lưu số thẻ hay thông tin ngân hàng');

-- ================================================================ Khách (anon): không đọc, không gọi gì
select tests.khach();
select throws_ok('select * from public.' || t, '42501', null, 'anon không đọc ' || t)
  from unnest(array['goi', 'don_hang', 'giao_dich', 'quyen_dung', 'vai_tro_quan_tri', 'nhat_ky_quan_tri']) t;
select throws_ok($$select public.trang_thai_don('{"donId":"00000000-0000-4000-8000-000000000001"}'::jsonb)$$, '42501', null, 'anon không gọi trang_thai_don');
select throws_ok('select public.lich_su_don()', '42501', null, 'anon không gọi lich_su_don');
select throws_ok('select public.quyen_dung_cua_toi()', '42501', null, 'anon không gọi quyen_dung_cua_toi');
select throws_ok('select public.vai_tro_hien_tai()', '42501', null, 'anon không gọi vai_tro_hien_tai');
select throws_ok($$select public.quan_tri_ds_don('{}'::jsonb)$$, '42501', null, 'anon không gọi quan_tri_ds_don');
select throws_ok($$select public.quan_tri_ds_bai('{}'::jsonb)$$, '42501', null, 'anon không gọi quan_tri_ds_bai');
select throws_ok($$select public.quan_tri_duyet_bai('{}'::jsonb)$$, '42501', null, 'anon không gọi quan_tri_duyet_bai');
select throws_ok($$select public.tao_don('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a2', 'khoa-anon-0001')$$, '42501', null, 'anon không gọi tao_don');
select throws_ok($$select public.xu_ly_thong_bao_cong('GD-anon', 'KV-0000000000', 69000)$$, '42501', null, 'anon không gọi xu_ly_thong_bao_cong');
select throws_ok($$select public.quan_tri_cap_goi('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a2', 'khong duoc')$$, '42501', null, 'anon không gọi quan_tri_cap_goi');
reset role;

-- ================================================================ Người dùng thường (A): không ghi thẳng, không tự mở gói, không tự thành quản trị
select tests.nguoi(tests.u(1));
select is((select count(*)::int from public.goi), 3, 'A đọc được 3 gói để so sánh');
select throws_ok($$insert into public.goi (ma, ten, gia, so_ngay, hoan_tien) values ('thang', 'Gia re', 1, 30, 'x')$$, '42501', null, 'A không thêm gói');
select throws_ok($$update public.goi set gia = 1$$, '42501', null, 'A không sửa giá gói');
select throws_ok($$delete from public.goi$$, '42501', null, 'A không xoá gói');
-- đơn
select throws_ok(format($$insert into public.don_hang (ma_don, gia_dinh_id, goi_id, so_tien, khoa_chong_lap, het_han_thanh_toan_luc)
  values ('KV-AAAAAAAAAA', %L, '00000000-0000-4000-8000-0000000000a2', 1, 'khoa-tu-tao-001', now() + interval '1 hour')$$, tests.gd(1)), '42501', null, 'A không tự tạo đơn (số tiền 1 đồng)');
select throws_ok($$update public.don_hang set trang_thai = 'da-tra'$$, '42501', null, 'A không tự đánh dấu đơn đã trả');
select throws_ok($$delete from public.don_hang$$, '42501', null, 'A không xoá đơn');
select throws_ok($$select khoa_chong_lap from public.don_hang$$, '42501', null, 'A không đọc cột khoa_chong_lap (cột nội bộ)');
select throws_ok($$select ly_do_cho_kiem_tra from public.don_hang$$, '42501', null, 'A không đọc lý do chờ kiểm tra (cột nội bộ)');
-- giao dịch, quyền dùng, vai trò, nhật ký
select throws_ok($$select * from public.giao_dich$$, '42501', null, 'A không đọc giao dịch');
select throws_ok($$insert into public.giao_dich (ma_giao_dich, ma_don_nhan, so_tien, ket_qua) values ('GD-tu-tao', 'KV-AAAAAAAAAA', 69000, 'da-mo-goi')$$, '42501', null, 'A không tự thêm giao dịch');
select throws_ok(format($$insert into public.quyen_dung (gia_dinh_id, goi_id, het_han_luc) values (%L, '00000000-0000-4000-8000-0000000000a3', now() + interval '10 years')$$, tests.gd(1)), '42501', null, 'A không tự cấp quyền dùng');
select throws_ok($$update public.quyen_dung set het_han_luc = now() + interval '10 years'$$, '42501', null, 'A không tự kéo dài quyền dùng');
select throws_ok($$delete from public.quyen_dung$$, '42501', null, 'A không xoá quyền dùng');
select throws_ok($$select * from public.vai_tro_quan_tri$$, '42501', null, 'A không đọc bảng vai trò');
select throws_ok(format($$insert into public.vai_tro_quan_tri (user_id, vai_tro) values (%L, 'quan-tri')$$, tests.u(1)), '42501', null, 'A không tự thành quản trị');
select throws_ok($$update public.vai_tro_quan_tri set vai_tro = 'quan-tri'$$, '42501', null, 'A không sửa vai trò');
select throws_ok($$select * from public.nhat_ky_quan_tri$$, '42501', null, 'A không đọc nhật ký quản trị');
select throws_ok($$insert into public.nhat_ky_quan_tri (nguoi_id, hanh_dong, doi_tuong) values (gen_random_uuid(), 'x', 'y')$$, '42501', null, 'A không ghi nhật ký');
-- hàm chỉ dành cho máy chủ
select throws_ok(format($$select public.tao_don(%L, '00000000-0000-4000-8000-0000000000a2', 'khoa-tu-goi-0001')$$, tests.u(1)), '42501', null, 'A không gọi trực tiếp tao_don');
select throws_ok($$select public.xu_ly_thong_bao_cong('GD-tu-bao', 'KV-AAAAAAAAAA', 69000)$$, '42501', null, 'A không tự báo đã trả (xu_ly_thong_bao_cong)');
select throws_ok(format($$select public.quan_tri_cap_goi(%L, %L, '00000000-0000-4000-8000-0000000000a2', 'tu cap goi cho minh')$$, tests.u(1), tests.gd(1)), '42501', null, 'A không gọi quan_tri_cap_goi');
select throws_ok($$select public.cong_han_goi(gen_random_uuid(), '00000000-0000-4000-8000-0000000000a2', 30)$$, '42501', null, 'A không gọi cong_han_goi');
select throws_ok($$select public.ghi_nhat_ky(gen_random_uuid(), 'x', 'y', '{}'::jsonb)$$, '42501', null, 'A không gọi ghi_nhat_ky');
-- không có vai trò thì mọi hàm quản trị từ chối, kể cả khi JWT tự khai aal2
select tests.nguoi(tests.u(1), 'aal2');
select is(tests.ma_loi(public.quan_tri_ds_don('{}'::jsonb)), 'KHONG_CO_QUYEN', 'A (aal2, không vai trò) không xem được đơn quản trị');
select is(tests.ma_loi(public.quan_tri_ds_bai('{}'::jsonb)), 'KHONG_CO_QUYEN', 'A (aal2, không vai trò) không xem được danh sách duyệt');
select is(tests.ma_loi(public.quan_tri_duyet_bai('{"maBai":"P2","phienBan":1,"quyetDinh":"duyet","ghiChu":""}'::jsonb)), 'KHONG_CO_QUYEN', 'A không duyệt bài');
select is(public.vai_tro_hien_tai(), null, 'A không có vai trò');
reset role;
select is((select count(*)::int from public.vai_tro_quan_tri), 2, 'sau mọi thử nghiệm vẫn chỉ có hai người có vai trò');
select is((select trang_thai from public.bai_hoc where ma = 'P2'), 'cho-duyet', 'bài P2 vẫn chờ duyệt (A không duyệt được)');

-- ================================================================ Tạo đơn (Edge gọi bằng khoá dịch vụ)
select tests.dich_vu();
insert into tests.luu values ('a1', public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'khoa-chong-lap-A1'));
select is((select v ->> 'ok' from tests.luu where k = 'a1'), 'true', 'tao_don đúng: ok');
select is((select (v -> 'don' ->> 'soTien')::int from tests.luu where k = 'a1'), 69000, 'số tiền do máy chủ lấy từ bảng goi: 69 000');
select matches((select v ->> 'maDon' from tests.luu where k = 'a1'), '^KV-[0-9A-F]{10}$', 'mã đơn đúng dạng KV-xxxxxxxxxx');
select is((select v -> 'don' ->> 'trangThai' from tests.luu where k = 'a1'), 'cho-tra', 'đơn mới chờ trả');
select is(public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'khoa-chong-lap-A1') ->> 'maDon', (select v ->> 'maDon' from tests.luu where k = 'a1'), 'cùng khoá chống lặp: trả đúng đơn cũ');
select is(public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'khoa-chong-lap-A1') -> 'don' ->> 'id', (select v -> 'don' ->> 'id' from tests.luu where k = 'a1'), 'cùng khoá chống lặp: cùng id đơn');
reset role;
select is((select count(*)::int from public.don_hang where gia_dinh_id = tests.gd(1)), 1, 'gọi lặp nhiều lần vẫn chỉ có một đơn');
select tests.dich_vu();
select is(tests.ma_loi(public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a3', 'khoa-chong-lap-A1')), 'DU_LIEU_SAI', 'cùng khoá nhưng đổi gói: bị từ chối');
select is(tests.ma_loi(public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a1', 'khoa-goi-mien-phi')), 'DU_LIEU_SAI', 'gói miễn phí không cần đơn');
select is(tests.ma_loi(public.tao_don(tests.u(1), 'ffffffff-ffff-4fff-8fff-ffffffffffff', 'khoa-goi-khong-co')), 'DU_LIEU_SAI', 'gói không tồn tại');
select is(tests.ma_loi(public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'ngan')), 'DU_LIEU_SAI', 'khoá chống lặp quá ngắn');
select is(tests.ma_loi(public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'khoa co dau cach xxx')), 'DU_LIEU_SAI', 'khoá chống lặp có ký tự lạ');
select is(tests.ma_loi(public.tao_don(null, '00000000-0000-4000-8000-0000000000a2', 'khoa-khong-nguoi-1')), 'HET_PHIEN', 'không có người dùng: HET_PHIEN');
select is(tests.ma_loi(public.tao_don(gen_random_uuid(), '00000000-0000-4000-8000-0000000000a2', 'khoa-nguoi-la-0001')), 'KHONG_CO_QUYEN', 'người dùng không có gia đình: KHONG_CO_QUYEN');
-- cùng khoá của hai nhà khác nhau là hai đơn khác nhau
insert into tests.luu values ('g1', public.tao_don(tests.u(7), '00000000-0000-4000-8000-0000000000a2', 'khoa-chong-lap-A1'));
select isnt((select v ->> 'maDon' from tests.luu where k = 'g1'), (select v ->> 'maDon' from tests.luu where k = 'a1'), 'cùng chuỗi khoá ở nhà khác: đơn khác, không đụng đơn của A');
-- tối đa 3 đơn chờ
select public.tao_don(tests.u(7), '00000000-0000-4000-8000-0000000000a3', 'khoa-chong-lap-G2');
select public.tao_don(tests.u(7), '00000000-0000-4000-8000-0000000000a3', 'khoa-chong-lap-G3');
select is(tests.ma_loi(public.tao_don(tests.u(7), '00000000-0000-4000-8000-0000000000a3', 'khoa-chong-lap-G4')), 'QUA_NHIEU', 'đơn thứ tư đang chờ: QUA_NHIEU');
reset role;
-- trigger giữ số tiền ở tầng bảng (kể cả chủ bảng cũng không đặt số tiền sai)
select throws_ok(format($$insert into public.don_hang (ma_don, gia_dinh_id, goi_id, so_tien, khoa_chong_lap, het_han_thanh_toan_luc)
  values ('KV-BBBBBBBBBB', %L, '00000000-0000-4000-8000-0000000000a2', 1000, 'khoa-so-tien-sai1', now() + interval '1 hour')$$, tests.gd(2)), 'PT400', null, 'tầng bảng: số tiền không bằng giá gói bị chặn');
select throws_ok(format($$update public.don_hang set so_tien = 1 where id = %L$$, (select v -> 'don' ->> 'id' from tests.luu where k = 'a1')::uuid), 'PT400', null, 'tầng bảng: không đổi số tiền sau khi tạo');
select throws_ok(format($$update public.don_hang set goi_id = '00000000-0000-4000-8000-0000000000a3' where id = %L$$, (select v -> 'don' ->> 'id' from tests.luu where k = 'a1')::uuid), 'PT400', null, 'tầng bảng: không đổi gói sau khi tạo');
select throws_ok(format($$update public.don_hang set trang_thai = 'da-tra' where id = %L$$, (select v -> 'don' ->> 'id' from tests.luu where k = 'a1')::uuid), '23514', null, 'tầng bảng: da-tra bắt buộc có ngày hết hạn gói');

-- ================================================================ Xem đơn của chính mình, không thấy nhà khác
select tests.nguoi(tests.u(1));
select is(public.trang_thai_don(jsonb_build_object('donId', (select v -> 'don' ->> 'id' from tests.luu where k = 'a1'))) -> 'don' ->> 'soTien', '69000', 'A xem được đơn của mình');
select is(tests.ma_loi(public.trang_thai_don(jsonb_build_object('donId', (select v -> 'don' ->> 'id' from tests.luu where k = 'g1')))), 'KHONG_CO_QUYEN', 'A xem đơn nhà G: KHONG_CO_QUYEN');
select is(public.trang_thai_don(jsonb_build_object('donId', (select v -> 'don' ->> 'id' from tests.luu where k = 'g1'))),
          public.trang_thai_don(jsonb_build_object('donId', 'ffffffff-ffff-4fff-8fff-ffffffffffff')), 'đơn của nhà khác và đơn không tồn tại trả đúng cùng một câu (không lộ tồn tại)');
select is(tests.ma_loi(public.trang_thai_don('{"donId":"khong-phai-uuid"}'::jsonb)), 'DU_LIEU_SAI', 'mã đơn sai kiểu: DU_LIEU_SAI');
select is(tests.ma_loi(public.trang_thai_don('{}'::jsonb)), 'DU_LIEU_SAI', 'thiếu mã đơn: DU_LIEU_SAI');
select is((select count(*)::int from public.don_hang), 1, 'bảng don_hang chỉ cho A thấy đơn của nhà A');
select is(jsonb_array_length(public.lich_su_don() -> 'don'), 1, 'lịch sử đơn của A có một đơn');
select is(public.lich_su_don() -> 'don' -> 0 ->> 'maDon', null, 'lịch sử không lộ trường lạ (maDon chỉ trong đơn vừa tạo)');
reset role;

-- ================================================================ Thông báo từ cổng thanh toán (xu_ly_thong_bao_cong)
-- Chuẩn bị đơn cho từng tình huống (mỗi nhà một đơn)
select tests.dich_vu();
insert into tests.luu select 'don_' || n, public.tao_don(tests.u(n), '00000000-0000-4000-8000-0000000000a2', 'khoa-tinh-huong-' || n) from generate_series(2, 6) n;
reset role;
-- E (5) đến trễ: lùi giờ tạo và hạn trả (tắt trigger bảo vệ chỉ để dựng dữ liệu)
alter table public.don_hang disable trigger don_hang_bao_ve;
update public.don_hang set tao_luc = now() - interval '1 hour', het_han_thanh_toan_luc = now() - interval '45 minutes' where gia_dinh_id in (tests.gd(5), tests.gd(6));
alter table public.don_hang enable trigger don_hang_bao_ve;
-- F (6): có người hỏi trạng thái trước nên đơn đã được đánh dấu het-han
select tests.nguoi(tests.u(6));
select is(public.trang_thai_don(jsonb_build_object('donId', (select v -> 'don' ->> 'id' from tests.luu where k = 'don_6'))) -> 'don' ->> 'trangThai', 'het-han', 'đơn quá hạn mà chưa trả: het-han');
reset role;

select tests.dich_vu();
-- A trả đúng
select is(public.xu_ly_thong_bao_cong('GD-A-1', (select v ->> 'maDon' from tests.luu where k = 'a1'), 69000), 'da-mo-goi', 'trả đúng số tiền, còn hạn: da-mo-goi');
reset role;
select is((select trang_thai from public.don_hang where ma_don = (select v ->> 'maDon' from tests.luu where k = 'a1')), 'da-tra', 'đơn của A thành da-tra');
select is((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(1)), now() + interval '30 days', 'gói tháng mở đúng 30 ngày');
select is((select goi_het_han_luc from public.don_hang where ma_don = (select v ->> 'maDon' from tests.luu where k = 'a1')), now() + interval '30 days', 'đơn ghi đúng ngày hết hạn gói');
select is((select count(*)::int from public.giao_dich where ma_giao_dich = 'GD-A-1' and ket_qua = 'da-mo-goi'), 1, 'giao dịch được ghi một dòng');
select tests.dich_vu();
-- gửi lặp
select is(public.xu_ly_thong_bao_cong('GD-A-1', (select v ->> 'maDon' from tests.luu where k = 'a1'), 69000), 'trung-lap', 'gửi lặp cùng mã giao dịch: trung-lap');
select is(public.xu_ly_thong_bao_cong('GD-A-1', (select v ->> 'maDon' from tests.luu where k = 'a1'), 69000), 'trung-lap', 'gửi lặp lần ba: trung-lap');
select is(public.xu_ly_thong_bao_cong('GD-A-1', (select v ->> 'maDon' from tests.luu where k = 'a1'), 1), 'trung-lap', 'gửi lại cùng mã giao dịch nhưng đổi số tiền: vẫn trung-lap, không ghi đè');
reset role;
select is((select count(*)::int from public.giao_dich where ma_giao_dich = 'GD-A-1'), 1, 'gửi lặp không tạo thêm giao dịch');
select is((select so_tien::int from public.giao_dich where ma_giao_dich = 'GD-A-1'), 69000, 'giao dịch đầu tiên không bị ghi đè số tiền');
select is((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(1)), now() + interval '30 days', 'gửi lặp không kéo dài gói');
select tests.dich_vu();
-- khoản thứ hai (mã giao dịch mới) cho đơn đã trả
select is(public.xu_ly_thong_bao_cong('GD-A-2', (select v ->> 'maDon' from tests.luu where k = 'a1'), 69000), 'cho-kiem-tra', 'khoản thứ hai cho đơn đã trả: cho-kiem-tra');
reset role;
select is((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(1)), now() + interval '30 days', 'khoản thứ hai không mở thêm gói');
select is((select trang_thai from public.don_hang where ma_don = (select v ->> 'maDon' from tests.luu where k = 'a1')), 'da-tra', 'đơn đã trả vẫn là da-tra');

select tests.dich_vu();
-- B: sai số tiền (60 000 thay vì 69 000)
select is(public.xu_ly_thong_bao_cong('GD-B-1', (select v ->> 'maDon' from tests.luu where k = 'don_2'), 60000), 'cho-kiem-tra', 'sai số tiền: cho-kiem-tra');
-- C: trả thừa
select is(public.xu_ly_thong_bao_cong('GD-C-1', (select v ->> 'maDon' from tests.luu where k = 'don_3'), 138000), 'cho-kiem-tra', 'trả thừa: cho-kiem-tra');
-- D: trả thiếu bằng 0 và lệch 1 đồng
select is(public.xu_ly_thong_bao_cong('GD-D-1', (select v ->> 'maDon' from tests.luu where k = 'don_4'), 68999), 'cho-kiem-tra', 'thiếu 1 đồng: cho-kiem-tra');
-- E: đến trễ đúng số tiền
select is(public.xu_ly_thong_bao_cong('GD-E-1', (select v ->> 'maDon' from tests.luu where k = 'don_5'), 69000), 'cho-kiem-tra', 'đến sau hạn 45 phút, đúng số tiền: cho-kiem-tra');
-- F: đơn đã het-han rồi mới trả
select is(public.xu_ly_thong_bao_cong('GD-F-1', (select v ->> 'maDon' from tests.luu where k = 'don_6'), 69000), 'cho-kiem-tra', 'đơn het-han rồi mới trả: cho-kiem-tra');
-- H: mã đơn lạ
select is(public.xu_ly_thong_bao_cong('GD-H-1', 'KV-FFFFFFFFFF', 69000), 'cho-kiem-tra', 'mã đơn không tồn tại: cho-kiem-tra');
-- Sau khi đã chờ kiểm tra, khoản đúng đến sau (mã giao dịch mới) vẫn không tự mở gói
select is(public.xu_ly_thong_bao_cong('GD-B-2', (select v ->> 'maDon' from tests.luu where k = 'don_2'), 69000), 'cho-kiem-tra', 'đơn đã chờ kiểm tra rồi nhận khoản đúng: vẫn cho-kiem-tra');
-- Gửi lại mã giao dịch cũ với số tiền đã sửa cho đúng: trung-lap, không mở gói
select is(public.xu_ly_thong_bao_cong('GD-C-1', (select v ->> 'maDon' from tests.luu where k = 'don_3'), 69000), 'trung-lap', 'gửi lại mã giao dịch sai tiền với số đã sửa: trung-lap');
-- dữ liệu sai
select throws_ok($$select public.xu_ly_thong_bao_cong('GD|lo', 'KV-0000000000', 1)$$, 'PT400', null, 'mã giao dịch có ký tự | bị từ chối');
select throws_ok($$select public.xu_ly_thong_bao_cong('', 'KV-0000000000', 1)$$, 'PT400', null, 'mã giao dịch rỗng bị từ chối');
select throws_ok($$select public.xu_ly_thong_bao_cong('GD-am', 'KV-0000000000', -5)$$, 'PT400', null, 'số tiền âm bị từ chối');
select throws_ok($$select public.xu_ly_thong_bao_cong('GD-null', null, 1)$$, 'PT400', null, 'mã đơn rỗng bị từ chối');
reset role;
select is((select count(*)::int from public.quyen_dung where gia_dinh_id in (tests.gd(2), tests.gd(3), tests.gd(4), tests.gd(5), tests.gd(6), tests.gd(10))), 0, 'sai tiền, thừa, thiếu, trễ, đơn lạ: KHÔNG nhà nào được mở gói');
select is((select count(*)::int from public.don_hang where gia_dinh_id in (tests.gd(2), tests.gd(3), tests.gd(4), tests.gd(5), tests.gd(6)) and trang_thai = 'cho-kiem-tra'), 5, 'cả 5 đơn đều chuyển sang cho-kiem-tra, chờ người xử lý');
select is((select count(*)::int from public.don_hang where trang_thai = 'da-tra'), 1, 'cả hệ thống chỉ có đúng một đơn da-tra');
select tests.dich_vu();
-- I: hết hạn 20 phút (đã đánh dấu het-han) mà tiền đúng số mới tới: vẫn mở gói, vì ngân hàng có thể báo chậm
insert into tests.luu select 'don_tre', public.tao_don(tests.u(10), '00000000-0000-4000-8000-0000000000a2', 'khoa-bao-cham-01');
reset role;
alter table public.don_hang disable trigger don_hang_bao_ve;
update public.don_hang set trang_thai = 'het-han', tao_luc = now() - interval '35 minutes', het_han_thanh_toan_luc = now() - interval '20 minutes' where ma_don = (select v ->> 'maDon' from tests.luu where k = 'don_tre');
alter table public.don_hang enable trigger don_hang_bao_ve;
select tests.dich_vu();
select is(public.xu_ly_thong_bao_cong('GD-I-1', (select v ->> 'maDon' from tests.luu where k = 'don_tre'), 69000), 'da-mo-goi', 'tiền tới 20 phút sau hạn: vẫn mở gói');
reset role;
select is((select trang_thai from public.don_hang where ma_don = (select v ->> 'maDon' from tests.luu where k = 'don_tre')), 'da-tra', 'đơn het-han chuyển được sang da-tra');
select tests.dich_vu();
select is(public.xu_ly_thong_bao_cong('GD-I-1', (select v ->> 'maDon' from tests.luu where k = 'don_tre'), 69000), 'trung-lap', 'báo chậm gửi lặp: trung-lap');
reset role;
select is((select don_id from public.giao_dich where ma_giao_dich = 'GD-H-1'), null, 'giao dịch cho mã đơn lạ được giữ lại, không gắn đơn nào');
select is((select count(*)::int from public.giao_dich where ma_giao_dich in ('GD-B-1', 'GD-C-1', 'GD-D-1', 'GD-E-1', 'GD-F-1') and ly_do is not null), 5, 'mỗi giao dịch chờ kiểm tra có ghi lý do');
select is((select count(*) from public.giao_dich), (select count(distinct ma_giao_dich) from public.giao_dich), 'mã giao dịch nào cũng chỉ một dòng');

-- ================================================================ Hết hạn gói: khoá bài trả phí, giữ nguyên tiến độ
select tests.nguoi(tests.u(1));
select is(public.con_goi_cua_toi(), true, 'A còn gói');
select is((select count(*)::int from public.bai_hoc where not mien_phi), 1, 'còn gói: A thấy đúng 1 bài trả phí (P1 đã duyệt; P2 chờ duyệt và P3 bị trả lại thì không)');
select is((select count(*)::int from public.bai_hoc where mien_phi), 1, 'bài miễn phí vẫn thấy');
select is((select count(*)::int from public.cau_hoi where not mien_phi), 1, 'còn gói: câu hỏi trả phí đã duyệt tải được');
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'true', 'quyen_dung_cua_toi: conGoi true');
select is(public.quyen_dung_cua_toi() ->> 'sapHet', 'false', 'mới trả 30 ngày thì chưa sắp hết');
reset role;
-- Còn dưới 7 ngày: sắp hết
update public.quyen_dung set het_han_luc = now() + interval '6 days' where gia_dinh_id = tests.gd(1);
select tests.nguoi(tests.u(1));
select is(public.quyen_dung_cua_toi() ->> 'sapHet', 'true', 'còn 6 ngày: sapHet true (nhắc phụ huynh)');
reset role;
-- Người chưa có gói không bao giờ thấy bài trả phí
select tests.nguoi(tests.u(2));
select is(public.con_goi_cua_toi(), false, 'B chưa có gói');
select is((select count(*)::int from public.bai_hoc where not mien_phi), 0, 'B không thấy bài trả phí');
select is((select count(*)::int from public.cau_hoi where not mien_phi), 0, 'B không tải được câu hỏi trả phí');
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'false', 'B: conGoi false');
reset role;
-- Gói hết hạn một giây trước
update public.quyen_dung set het_han_luc = now() - interval '1 second' where gia_dinh_id = tests.gd(1);
select tests.nguoi(tests.u(1));
select is(public.con_goi_cua_toi(), false, 'hết hạn: không còn gói');
select is((select count(*)::int from public.bai_hoc where not mien_phi), 0, 'hết hạn: bài trả phí bị khoá');
select is((select count(*)::int from public.cau_hoi where not mien_phi), 0, 'hết hạn: câu hỏi trả phí không tải được');
select is((select count(*)::int from public.bai_hoc where mien_phi), 1, 'hết hạn: bài miễn phí vẫn học được');
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'false', 'hết hạn: conGoi false');
-- Tiến độ của bé còn nguyên
select is((select count(*)::int from public.be where id = tests.u(101)), 1, 'hết hạn: hồ sơ bé còn');
select is((select count(*)::int from public.tien_do where be_id = tests.u(101)), 1, 'hết hạn: tiến độ còn');
select is((select trang_thai from public.tien_do where be_id = tests.u(101) and ma_bai = 'T1-01'), 'dang-luyen', 'hết hạn: tiến độ không đổi');
select is((select count(*)::int from public.luot_hoc where be_id = tests.u(101)), 1, 'hết hạn: lượt học còn');
select is((select count(*)::int from public.tra_loi where be_id = tests.u(101)), 1, 'hết hạn: câu trả lời còn');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'Asia/Ho_Chi_Minh')) ->> 'soCau', '1', 'hết hạn: vẫn xem được báo cáo cũ');
select is((public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900), 'luotHoc', '[]'::jsonb, 'traLoi', '[]'::jsonb)) ->> 'ok'), 'true', 'hết hạn: đồng bộ tiến độ vẫn chạy');
select is(jsonb_array_length(public.lich_su_don() -> 'don'), 1, 'hết hạn: lịch sử đơn vẫn xem được');
select is(public.lich_su_don() -> 'don' -> 0 ->> 'trangThai', 'da-tra', 'hết hạn: đơn vẫn là da-tra (lịch sử không đổi)');
reset role;
select is((select count(*)::int from public.tien_do where be_id = tests.u(101)), 1, 'chủ bảng thấy tiến độ vẫn còn sau khi hết hạn');

-- Mua lại sau khi hết hạn: tính từ bây giờ; mua khi còn hạn: cộng dồn
select tests.dich_vu();
insert into tests.luu values ('a2', public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'khoa-chong-lap-A2'));
select is(public.xu_ly_thong_bao_cong('GD-A-3', (select v ->> 'maDon' from tests.luu where k = 'a2'), 69000), 'da-mo-goi', 'mua lại sau hết hạn: da-mo-goi');
reset role;
select is((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(1)), now() + interval '30 days', 'mua lại sau hết hạn: tính từ bây giờ, không cộng thời gian đã hết');
select tests.nguoi(tests.u(1));
select is((select count(*)::int from public.bai_hoc where not mien_phi), 1, 'mua lại: bài trả phí mở lại');
reset role;
update public.quyen_dung set het_han_luc = now() + interval '10 days' where gia_dinh_id = tests.gd(1);
select tests.dich_vu();
insert into tests.luu values ('a3', public.tao_don(tests.u(1), '00000000-0000-4000-8000-0000000000a2', 'khoa-chong-lap-A3'));
select is(public.xu_ly_thong_bao_cong('GD-A-4', (select v ->> 'maDon' from tests.luu where k = 'a3'), 69000), 'da-mo-goi', 'mua khi còn hạn: da-mo-goi');
reset role;
select is((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(1)), now() + interval '40 days', 'mua khi còn 10 ngày: cộng dồn thành 40 ngày');

-- ================================================================ Quản trị và giáo viên
select tests.nguoi(tests.u(8), 'aal1');
select is(public.vai_tro_hien_tai(), null, 'quản trị chưa qua lớp hai (aal1): không có vai trò');
select is(tests.ma_loi(public.quan_tri_ds_don('{}'::jsonb)), 'KHONG_CO_QUYEN', 'quản trị aal1: không xem được đơn');
select is(tests.ma_loi(public.quan_tri_ds_bai('{}'::jsonb)), 'KHONG_CO_QUYEN', 'quản trị aal1: không xem danh sách bài');
select is(tests.ma_loi(public.quan_tri_duyet_bai('{"maBai":"P2","phienBan":1,"quyetDinh":"duyet","ghiChu":""}'::jsonb)), 'KHONG_CO_QUYEN', 'quản trị aal1: không duyệt bài');
select tests.nguoi(tests.u(9), 'aal1');
select is(public.vai_tro_hien_tai(), null, 'giáo viên aal1: không có vai trò');
select is(tests.ma_loi(public.quan_tri_ds_bai('{}'::jsonb)), 'KHONG_CO_QUYEN', 'giáo viên aal1: không xem danh sách bài');
reset role;

select tests.nguoi(tests.u(8), 'aal2');
select is(public.vai_tro_hien_tai(), 'quan-tri', 'quản trị aal2: vai trò quan-tri');
select is(public.quan_tri_ds_don('{}'::jsonb) ->> 'ok', 'true', 'quản trị xem được đơn');
select ok(jsonb_array_length(public.quan_tri_ds_don('{}'::jsonb) -> 'don') >= 7, 'quản trị thấy đơn của nhiều nhà');
select is(jsonb_array_length(public.quan_tri_ds_don('{"chiChoXuLy":true}'::jsonb) -> 'don'), 6, 'danh sách chờ xử lý: 5 đơn chờ kiểm tra cộng đơn A đã trả có khoản thứ hai chưa xử lý');
-- Tên bé so đúng hoa thường: mã đơn là hệ 16 ngẫu nhiên, thỉnh thoảng có chuỗi "bea" làm test hỏng oan.
select ok((select x !~* '(bietDanh|tienDo|traLoi|dapAn)' and x !~ 'BeA' from (select public.quan_tri_ds_don('{"chiChoXuLy":true}'::jsonb)::text) t(x)), 'danh sách đơn không có kết quả học của bé');
select is(public.quan_tri_ds_bai('{}'::jsonb) ->> 'ok', 'true', 'quản trị xem được danh sách bài');
reset role;
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'xem-don' and nguoi_id = tests.u(8)), 4, 'mỗi lần xem đơn (4 lần thành công, các lần bị từ chối không tính) đều được ghi nhật ký');

select tests.nguoi(tests.u(9), 'aal2');
select is(public.vai_tro_hien_tai(), 'giao-vien', 'giáo viên aal2: vai trò giao-vien');
select is(tests.ma_loi(public.quan_tri_ds_don('{}'::jsonb)), 'KHONG_CO_QUYEN', 'giáo viên KHÔNG xem được đơn hàng');
select is(tests.ma_loi(public.quan_tri_ds_don('{"chiChoXuLy":true}'::jsonb)), 'KHONG_CO_QUYEN', 'giáo viên KHÔNG xem được cả danh sách chờ xử lý');
select is((select count(*)::int from public.don_hang), 0, 'giáo viên đọc bảng don_hang trực tiếp: không thấy đơn nhà nào (chỉ nhà mình, nhà mình chưa có đơn)');
select throws_ok($$select * from public.giao_dich$$, '42501', null, 'giáo viên không đọc giao dịch');
select throws_ok($$select * from public.nhat_ky_quan_tri$$, '42501', null, 'giáo viên không đọc nhật ký');
select throws_ok($$select * from public.vai_tro_quan_tri$$, '42501', null, 'giáo viên không đọc bảng vai trò');
select is((select count(*)::int from public.quyen_dung), 0, 'giáo viên không thấy quyền dùng của nhà nào');
select is((select count(*)::int from public.be), 0, 'giáo viên không thấy bé nào (không thấy dữ liệu gia đình)');
select is((select count(*)::int from public.tien_do), 0, 'giáo viên không thấy tiến độ của bé nào');
select is(public.quan_tri_ds_bai('{"tuKhoa":"P"}'::jsonb) ->> 'ok', 'true', 'giáo viên xem được danh sách bài');
select ok(public.quan_tri_ds_bai('{}'::jsonb)::text !~* '(giaDinh|soTien|maDon|bietDanh|email)', 'danh sách bài không chứa dữ liệu gia đình');
select is(tests.ma_loi(public.quan_tri_duyet_bai('{"maBai":"P2","phienBan":1,"quyetDinh":"tra-lai","ghiChu":""}'::jsonb)), 'DU_LIEU_SAI', 'trả lại bài mà không ghi chú: DU_LIEU_SAI');
select is(tests.ma_loi(public.quan_tri_duyet_bai('{"maBai":"P2","phienBan":1,"quyetDinh":"xoa","ghiChu":""}'::jsonb)), 'DU_LIEU_SAI', 'quyết định lạ: DU_LIEU_SAI');
select is(tests.ma_loi(public.quan_tri_duyet_bai('{"maBai":"KHONGCO","phienBan":1,"quyetDinh":"duyet","ghiChu":""}'::jsonb)), 'DU_LIEU_SAI', 'bài không tồn tại: DU_LIEU_SAI');
select is(public.quan_tri_duyet_bai('{"maBai":"P2","phienBan":1,"quyetDinh":"tra-lai","ghiChu":"Câu 3 chưa rõ"}'::jsonb) -> 'bai' ->> 'trangThai', 'tra-lai', 'giáo viên trả lại bài kèm ghi chú');
reset role;
select is((select trang_thai from public.bai_hoc where ma = 'P2'), 'tra-lai', 'bài P2 đã đổi sang tra-lai');
select is((select trang_thai from public.cau_hoi where ma = 'cP2'), 'tra-lai', 'câu hỏi chờ duyệt của bài P2 đi theo quyết định');
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'duyet-bai' and nguoi_id = tests.u(9) and chi_tiet ->> 'vaiTro' = 'giao-vien'), 1, 'duyệt bài được ghi nhật ký kèm vai trò giáo viên');

-- Giáo viên và người thường không cấp được gói
select tests.dich_vu();
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(9), tests.gd(2), '00000000-0000-4000-8000-0000000000a2', 'Giáo viên thử cấp gói')), 'KHONG_CO_QUYEN', 'giáo viên KHÔNG cấp được gói');
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(1), tests.gd(2), '00000000-0000-4000-8000-0000000000a2', 'Phụ huynh thử cấp gói')), 'KHONG_CO_QUYEN', 'người không có vai trò KHÔNG cấp được gói');
select is(tests.ma_loi(public.quan_tri_cap_goi(null, tests.gd(2), '00000000-0000-4000-8000-0000000000a2', 'Không có người gọi')), 'HET_PHIEN', 'không có người gọi: HET_PHIEN');
reset role;
select is((select count(*)::int from public.quyen_dung where gia_dinh_id = tests.gd(2)), 0, 'nhà B vẫn chưa có gói sau các lần cấp bị từ chối');
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'cap-goi-bi-tu-choi' and nguoi_id = tests.u(9)), 1, 'giáo viên cấp gói bị từ chối: được ghi nhật ký');
-- Nhật ký chỉ thêm, không xoá được, nên máy đã chạy thu-edge-chang-6.mjs còn dòng cũ. luc = now() chỉ lấy dòng của giao dịch test này.
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'cap-goi' and luc = now()), 0, 'chưa có lần cấp gói thật nào');

-- Quản trị cấp gói
select tests.dich_vu();
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(8), tests.gd(2), '00000000-0000-4000-8000-0000000000a2', '')), 'DU_LIEU_SAI', 'cấp gói không có lý do: DU_LIEU_SAI');
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(8), tests.gd(2), '00000000-0000-4000-8000-0000000000a2', 'ngan')), 'DU_LIEU_SAI', 'lý do quá ngắn: DU_LIEU_SAI');
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(8), tests.gd(2), '00000000-0000-4000-8000-0000000000a2', repeat('x', 501))), 'DU_LIEU_SAI', 'lý do quá dài: DU_LIEU_SAI');
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(8), tests.gd(2), '00000000-0000-4000-8000-0000000000a1', 'Cấp gói miễn phí là vô nghĩa')), 'DU_LIEU_SAI', 'cấp gói miễn phí: DU_LIEU_SAI');
select is(tests.ma_loi(public.quan_tri_cap_goi(tests.u(8), 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-0000000000a2', 'Gia đình không tồn tại')), 'DU_LIEU_SAI', 'gia đình không tồn tại: DU_LIEU_SAI');
reset role;
select is((select count(*)::int from public.quyen_dung where gia_dinh_id = tests.gd(2)), 0, 'lỗi dữ liệu không cấp gói');
select tests.dich_vu();
select is(public.quan_tri_cap_goi(tests.u(8), tests.gd(2), '00000000-0000-4000-8000-0000000000a2', 'Đã đối chiếu sao kê, khách chuyển thiếu 9 000 đồng') ->> 'ok', 'true', 'quản trị cấp gói kèm lý do: ok');
reset role;
select is((select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(2)), now() + interval '30 days', 'gói cấp có hạn đúng 30 ngày');
select is((select trang_thai from public.don_hang where ma_don = (select v ->> 'maDon' from tests.luu where k = 'don_2')), 'da-tra', 'cấp gói xử lý luôn đơn chờ kiểm tra của nhà đó');
select is((select count(*)::int from public.giao_dich where da_xu_ly = false and don_id in (select id from public.don_hang where gia_dinh_id = tests.gd(2))), 0, 'giao dịch của nhà đó được đánh dấu đã xử lý');
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'cap-goi' and nguoi_id = tests.u(8) and chi_tiet ->> 'lyDo' like '%sao kê%'), 1, 'nhật ký ghi người cấp và lý do');
select is((select count(*)::int from public.nhat_ky_quan_tri where chi_tiet::text like '%thu.local%' or doi_tuong like '%thu.local%'), 0, 'nhật ký không chứa email');
select tests.nguoi(tests.u(2));
select is(public.con_goi_cua_toi(), true, 'nhà B có gói sau khi được cấp');
reset role;

-- Nhật ký chỉ thêm
select throws_ok($$update public.nhat_ky_quan_tri set hanh_dong = 'sua-lai'$$, 'PT403', null, 'nhật ký không sửa được (kể cả chủ bảng)');
select throws_ok($$delete from public.nhat_ky_quan_tri$$, 'PT403', null, 'nhật ký không xoá được (kể cả chủ bảng)');

-- ================================================================ Câu hỏi đi theo trạng thái của CHÍNH bài đó (cùng mã, cùng phiên bản)
-- N1 bản 1 đã duyệt (2 câu đã duyệt), bản 2 đang chờ duyệt (1 câu chờ, 1 câu lỡ da-duyet trước bài); P1 là bài trả phí đã duyệt có câu cP1.
insert into public.bai_hoc (ma, phien_ban, trang_thai, noi_dung, mien_phi) values
  ('N1', 1, 'da-duyet', '{"ten":"Bai N1"}', true), ('N1', 2, 'cho-duyet', '{"ten":"Bai N1 ban moi"}', true);
insert into public.cau_hoi (ma, phien_ban, ma_bai, trang_thai, noi_dung, mien_phi) values
  ('n1a', 1, 'N1', 'da-duyet', '{}', true), ('n1b', 1, 'N1', 'da-duyet', '{}', true), ('n1c', 1, 'N1', 'cho-duyet', '{}', true),
  ('n2a', 2, 'N1', 'cho-duyet', '{}', true), ('n2b', 2, 'N1', 'da-duyet', '{}', true), ('nmo', 1, 'KHONGBAI', 'da-duyet', '{}', true);
create function tests.cau_n1() returns text language sql stable as $$ select coalesce(string_agg(ma, ',' order by ma), '') from public.cau_hoi where ma like 'n%' $$;
create function tests.duyet(p_ma text, p_pb int, p_qd text) returns text language sql as $$
  select public.quan_tri_duyet_bai(jsonb_build_object('maBai', p_ma, 'phienBan', p_pb, 'quyetDinh', p_qd, 'ghiChu', 'Ghi chú thử')) -> 'bai' ->> 'trangThai' $$;
grant execute on function tests.cau_n1(), tests.duyet(text, int, text) to authenticated, anon;

select tests.khach();
select is(tests.cau_n1(), 'n1a,n1b', 'khách chỉ thấy câu đã duyệt của bài đã duyệt: không thấy câu của bản 2 chờ duyệt, không thấy câu mồ côi');
reset role;
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.duyet('N1', 1, 'tra-lai'), 'tra-lai', 'trả lại N1 bản 1 (bài đã duyệt)');
reset role;
select tests.khach();
select is(tests.cau_n1(), '', 'bài bị trả lại: khách không đọc được câu nào của bài, kể cả câu đã duyệt');
reset role;
select tests.nguoi(tests.u(2));
select is(tests.cau_n1(), '', 'bài bị trả lại: phụ huynh còn gói cũng không đọc được câu nào');
select is((select count(*)::int from public.cau_hoi where ma = 'cP1'), 1, 'nhà còn gói đọc được câu của bài trả phí đã duyệt P1');
reset role;
select is((select string_agg(ma || ':' || trang_thai, ',' order by ma) from public.cau_hoi where ma_bai = 'N1' and phien_ban = 1),
  'n1a:da-duyet,n1b:da-duyet,n1c:tra-lai', 'trả lại bài: câu đã duyệt giữ nguyên trạng thái, câu chờ duyệt đi theo bài');
select is((select string_agg(ma || ':' || trang_thai, ',' order by ma) from public.cau_hoi where ma_bai = 'N1' and phien_ban = 2),
  'n2a:cho-duyet,n2b:da-duyet', 'trả lại bản 1 không đụng câu của bản 2');
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.duyet('N1', 1, 'duyet'), 'da-duyet', 'duyệt lại N1 bản 1');
reset role;
select tests.khach();
select is(tests.cau_n1(), 'n1a,n1b,n1c', 'duyệt lại: câu đã duyệt trước hiện lại, câu bị trả lại cùng bài cũng trở về');
reset role;
select is((select trang_thai from public.cau_hoi where ma = 'n2a'), 'cho-duyet', 'duyệt bản 1 không tự duyệt câu của bản 2');
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.duyet('P1', 1, 'tra-lai'), 'tra-lai', 'trả lại bài trả phí P1');
reset role;
select tests.nguoi(tests.u(2));
select is((select count(*)::int from public.cau_hoi where ma = 'cP1'), 0, 'bài trả phí bị trả lại: nhà còn gói cũng không đọc được câu cP1');
reset role;

-- ================================================================ Khoản tiền không khớp đơn nào phải tới được người xử lý
-- C14: "Trả thiếu, trả thừa hoặc sai nội dung thì đưa vào danh sách chờ người xử lý". GD-H-1 báo mã đơn không có thật.
select tests.nguoi(tests.u(8), 'aal2');
select matches(public.quan_tri_ds_don('{"chiChoXuLy":true}'::jsonb)::text, '(GD-H-1|KV-FFFFFFFFFF)',
  'quản trị thấy khoản tiền sai nội dung chuyển khoản (mã đơn lạ) trong danh sách chờ xử lý');
reset role;

-- Đánh dấu khoản không gắn đơn đã xử lý (quan_tri_xu_ly_khoan)
create function tests.xu_ly(p_ma text, p_ly text) returns text language sql as $$
  select coalesce(k -> 'loi' ->> 'ma', 'ok') from public.quan_tri_xu_ly_khoan(p_ma, p_ly) k $$;
create function tests.co_khoan_h(p_cho boolean) returns text language sql as $$
  select coalesce((select x ->> 'daXuLy' from jsonb_array_elements(public.quan_tri_ds_don(jsonb_build_object('chiChoXuLy', p_cho)) -> 'khoanKhongGanDon') x
                   where x ->> 'maGiaoDich' = 'GD-H-1'), 'khong-thay') $$;
grant execute on function tests.xu_ly(text, text), tests.co_khoan_h(boolean) to authenticated;
select tests.khach();
select throws_ok($$select public.quan_tri_xu_ly_khoan('GD-H-1', 'Khách thử xử lý')$$, '42501', null, 'anon không gọi quan_tri_xu_ly_khoan');
reset role;
select tests.nguoi(tests.u(2), 'aal2');
select is(tests.xu_ly('GD-H-1', 'Phụ huynh thử xử lý'), 'KHONG_CO_QUYEN', 'phụ huynh không xử lý được khoản tiền, kể cả tự khai aal2');
select tests.nguoi(tests.u(9), 'aal2');
select is(tests.xu_ly('GD-H-1', 'Giáo viên thử xử lý'), 'KHONG_CO_QUYEN', 'giáo viên aal2 không xử lý được khoản tiền');
select tests.nguoi(tests.u(8), 'aal1');
select is(tests.xu_ly('GD-H-1', 'Quản trị chưa qua lớp hai'), 'KHONG_CO_QUYEN', 'quản trị aal1 không xử lý được khoản tiền');
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.xu_ly('GD-H-1', null), 'DU_LIEU_SAI', 'xử lý khoản không có lý do: DU_LIEU_SAI');
select is(tests.xu_ly('GD-H-1', '   ngan   '), 'DU_LIEU_SAI', 'lý do dưới 5 ký tự (không tính khoảng trắng hai đầu): DU_LIEU_SAI');
select is(tests.xu_ly('GD-H-1', repeat('x', 501)), 'DU_LIEU_SAI', 'lý do quá 500 ký tự: DU_LIEU_SAI');
select is(tests.xu_ly('GD-C-1', 'Khoản này có đơn của nhà C'), 'DU_LIEU_SAI', 'khoản có gắn đơn bị từ chối');
select is(tests.xu_ly('GD-khong-co', 'Khoản không tồn tại'), 'DU_LIEU_SAI', 'khoản không tồn tại bị từ chối');
select is(tests.co_khoan_h(true), 'false', 'sau mọi lần bị từ chối, khoản GD-H-1 vẫn chờ xử lý');
reset role;
select is((select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = 'xu-ly-khoan' and luc = now()), 0, 'bị từ chối thì chưa có dòng nhật ký xử lý nào');
select is((select da_xu_ly from public.giao_dich where ma_giao_dich = 'GD-C-1'), false, 'khoản của nhà C không bị đánh dấu');
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.xu_ly('GD-H-1', 'Đã hoàn tiền theo sao kê'), 'ok', 'quản trị aal2 kèm lý do: xử lý được');
select is(tests.xu_ly('GD-H-1', 'Bấm lần thứ hai'), 'ok', 'gọi lặp: vẫn ok');
select is(tests.co_khoan_h(true), 'khong-thay', 'đã xử lý: không còn trong danh sách chờ');
select is(tests.co_khoan_h(false), 'true', 'đã xử lý: vẫn hiện khi xem tất cả, có daXuLy');
reset role;
select is((select string_agg(doi_tuong || '|' || (chi_tiet ->> 'lyDo') || '|' || (nguoi_id = tests.u(8))::text, ';') from public.nhat_ky_quan_tri where hanh_dong = 'xu-ly-khoan' and luc = now()),
  'GD-H-1|Đã hoàn tiền theo sao kê|true', 'gọi lặp chỉ có một dòng nhật ký, giữ người và lý do lần đầu');

-- ================================================================ Xoá: gói đang có đơn thì chặn; tài khoản thì xoá thật, nhật ký còn
select throws_ok($$delete from public.goi where ma = 'thang'$$, '23503', null, 'không xoá được gói đã có đơn (kể cả chủ bảng)');
insert into tests.luu values ('gd_a', to_jsonb(tests.gd(1)::text));
select cmp_ok((select count(*)::int from public.giao_dich where ma_giao_dich like 'GD-A-%'), '=', 4, 'trước khi xoá: A có 4 giao dịch');
delete from auth.users where id in (tests.u(1), tests.u(9));
select is((select count(*)::int from public.don_hang where gia_dinh_id = (select (v #>> '{}')::uuid from tests.luu where k = 'gd_a')), 0, 'xoá tài khoản A: đơn hàng của A mất');
select is((select count(*)::int from public.giao_dich where ma_giao_dich like 'GD-A-%'), 0, 'xoá tài khoản A: giao dịch của A mất');
select is((select count(*)::int from public.quyen_dung where gia_dinh_id = (select (v #>> '{}')::uuid from tests.luu where k = 'gd_a')), 0, 'xoá tài khoản A: quyền dùng của A mất');
select is((select count(*)::int from public.quyen_dung where gia_dinh_id = tests.gd(2)), 1, 'xoá tài khoản A: quyền dùng của nhà B còn nguyên');
select is((select count(*)::int from public.vai_tro_quan_tri where user_id = tests.u(9)), 0, 'xoá tài khoản giáo viên: mất luôn vai trò');
select is((select count(*)::int from public.nhat_ky_quan_tri where nguoi_id = tests.u(9)), 2, 'xoá tài khoản giáo viên: nhật ký thao tác vẫn còn');

select * from finish();
rollback;
