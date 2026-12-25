-- Quản trị thêm (migration 20261224100000): ai được gọi, khoá, xoá, hoàn tiền, sửa gói, thông báo, nhật ký, chi tiết nhà, tổng quan.
-- Trong một giao dịch now() không đổi nên hạn gói so sánh chính xác.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();
create schema tests;
create function tests.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Test gọi quá 60 lần một phút: mỗi lần đổi người thì đếm lại từ đầu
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

-- 1 = A (gói, hoàn tiền), 2 = B (bị khoá), 3 = C (bị xoá), 4 = D (email), 5 = E (đơn chờ), 6 = F (đơn chờ, hai đơn), 8 = quản trị, 9 = giáo viên, 10 = quản trị thứ hai
insert into auth.users (id, email, email_confirmed_at) values (tests.u(1), 'nha-a@phu-huynh.invalid', now()), (tests.u(2), 'nha-b@phu-huynh.invalid', now()), (tests.u(3), 'nha-c@phu-huynh.invalid', now()),
  (tests.u(4), 'd@thu.local', now()), (tests.u(5), 'e@thu.local', now()), (tests.u(6), 'f@thu.local', now()),
  (tests.u(8), 'qt8@phu-huynh.invalid', now()), (tests.u(9), 'gv@thu.local', now()), (tests.u(10), 'qt2@thu.local', now());
insert into public.vai_tro_quan_tri (user_id, vai_tro) values (tests.u(8), 'quan-tri'), (tests.u(9), 'giao-vien'), (tests.u(10), 'quan-tri');
insert into public.tai_khoan_cap (user_id, ten, tu_dang_ky, ma_bam) values (tests.u(1), 'nha-a', true, null), (tests.u(2), 'nha-b', true, repeat('a', 64)), (tests.u(3), 'nha-c', false, null);
create function tests.gd(n int) returns uuid language sql stable security definer set search_path = '' as $$ select id from public.gia_dinh where chu_id = tests.u(n) $$;
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y) select tests.gd(n), '2026-12', true from generate_series(1, 6) n;
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) values (tests.u(101), tests.gd(1), 'BiMatA', 'meo', 3), (tests.u(102), tests.gd(2), 'BiMatB', 'tho', 1);
insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung) values
  (tests.u(1001), tests.u(101), 'T1-01', now() - interval '2 hours', now() - interval '1 hour', 10, 9), (tests.u(1002), tests.u(101), 'T1-01', now() - interval '41 days', now() - interval '40 days', 10, 9);
grant usage on schema tests to authenticated, anon, service_role;
grant execute on all functions in schema tests to authenticated, anon, service_role;
grant all on tests.luu to authenticated, anon, service_role;
-- Đơn đã trả bằng đúng đường của cổng
create function tests.tra(n int, p_ma text) returns uuid language plpgsql as $$
declare d jsonb := public.tao_don(tests.u(n), '00000000-0000-4000-8000-0000000000a2', 'khoa-thu-' || p_ma);
begin
  if d ->> 'ok' <> 'true' or public.xu_ly_thong_bao_cong('GD9-' || p_ma, d ->> 'maDon', (d -> 'don' ->> 'soTien')::bigint) <> 'da-mo-goi' then raise exception 'khong tra duoc %', d; end if;
  return (d -> 'don' ->> 'id')::uuid;
end $$;
create function tests.han(n int) returns timestamptz language sql stable security definer set search_path = '' as $$ select het_han_luc from public.quyen_dung where gia_dinh_id = tests.gd(n) $$;
create function tests.so_nk(p_viec text) returns int language sql stable security definer set search_path = '' as $$ select count(*)::int from public.nhat_ky_quan_tri where hanh_dong = p_viec and luc = now() $$;
grant execute on all functions in schema tests to authenticated, anon, service_role;

-- ================================================================ Ai được gọi
create table tests.goi_ham (cau text);
insert into tests.goi_ham values ('quan_tri_tong_quan()'), ('quan_tri_nhat_ky(''tat-ca'', null)'), ('quan_tri_ds_goi()'), ('quan_tri_ds_thong_bao()'),
  (format('quan_tri_chi_tiet_nha(%L)', tests.gd(1))), (format('quan_tri_sua_ghi_chu(%L, ''x'', ''y'')', tests.u(1))), (format('quan_tri_hoan_tien(%L, ''lý do đủ dài'')', tests.u(1))),
  ('quan_tri_sua_goi(''00000000-0000-4000-8000-0000000000a2'', ''{"gia":1000,"soNgay":1,"hoanTien":"x","moTa":["x"],"dangBan":true}'')'), ('quan_tri_dang_thong_bao(''Tin thử'', ''Nội dung'', 3)'),
  (format('quan_tri_go_thong_bao(%L)', tests.u(1))), ('quan_tri_ds_tai_khoan(''{"loc":"khoa"}'')'), ('quan_tri_bao_cao()');
grant select on tests.goi_ham to authenticated, anon;
create function tests.thu(p text) returns text language plpgsql as $$ declare r jsonb; begin execute 'select public.' || p into r; return tests.ma_loi(r); end $$;
grant execute on function tests.thu(text) to authenticated, anon;
select tests.nguoi(tests.u(1), 'aal2');
select is(tests.thu(cau), 'KHONG_CO_QUYEN', 'phụ huynh: ' || cau) from tests.goi_ham;
select tests.nguoi(tests.u(9), 'aal2');
select is(tests.thu(cau), 'KHONG_CO_QUYEN', 'giáo viên: ' || cau) from tests.goi_ham;
select tests.nguoi(tests.u(8), 'aal1');
select is(tests.thu(cau), 'KHONG_CO_QUYEN', 'quản trị chưa qua hai lớp: ' || cau) from tests.goi_ham;
reset role;
set local role anon;
select throws_ok(format('select tests.thu(%L)', cau), '42501', null, 'khách: ' || cau) from tests.goi_ham;
reset role;
select is((select gia from public.goi where ma = 'thang'), 69000, 'các lần bị từ chối không đổi giá gói');
select tests.nguoi(tests.u(1));
select throws_ok($$insert into public.thong_bao (tieu_de, noi_dung, het_han_luc) values ('Tin giả', 'Nội dung', now() + interval '1 day')$$, '42501', null, 'phụ huynh không ghi thẳng thong_bao');
select throws_ok('update public.thong_bao set go_luc = now()', '42501', null, 'phụ huynh không sửa thong_bao');
select throws_ok('select het_han_luc from public.thong_bao', '42501', null, 'phụ huynh không đọc cột nội bộ của thong_bao');
select throws_ok(format('select public.quan_tri_ghi_xoa(%L, %L, ''nha-c'', ''lý do đủ dài'')', tests.u(8), tests.u(3)), '42501', null, 'phụ huynh không gọi quan_tri_ghi_xoa');
select throws_ok(format('select public.quan_tri_ghi_khoa(%L, %L, true, ''lý do đủ dài'')', tests.u(8), tests.u(3)), '42501', null, 'phụ huynh không gọi quan_tri_ghi_khoa');
reset role;

-- ================================================================ Khoá
set local role service_role;
select is(tests.ma_loi(public.quan_tri_xet_tai_khoan(tests.u(9), tests.u(2))), 'KHONG_CO_QUYEN', 'giáo viên không khoá được');
select is(tests.ma_loi(public.quan_tri_xet_tai_khoan(tests.u(8), tests.u(8))), 'KHONG_CO_QUYEN', 'không khoá chính mình');
select is(tests.ma_loi(public.quan_tri_xet_tai_khoan(tests.u(8), tests.u(10))), 'KHONG_CO_QUYEN', 'không khoá quản trị khác');
select is(tests.ma_loi(public.quan_tri_xet_tai_khoan(tests.u(8), tests.u(9))), 'KHONG_CO_QUYEN', 'không khoá giáo viên');
select is(tests.ma_loi(public.quan_tri_xet_tai_khoan(tests.u(8), tests.u(77))), 'DU_LIEU_SAI', 'tài khoản không có');
select is(tests.ma_loi(public.quan_tri_ghi_khoa(tests.u(8), tests.u(2), true, 'lý do đủ dài')), 'LOI_MAY_CHU', 'Auth chưa khoá thì không ghi là đã khoá');
reset role;
insert into auth.sessions (id, user_id, created_at, updated_at) values (tests.u(502), tests.u(2), now(), now()), (tests.u(501), tests.u(1), now(), now());
select tests.nguoi(tests.u(2));
select is((select count(*)::int from public.be), 1, 'trước khi khoá: B thấy bé của mình');
reset role;
insert into public.vip (gia_dinh_id) values (tests.gd(2));
update auth.users set banned_until = now() + interval '100 years' where id = tests.u(2);
set local role service_role;
select is(tests.ma_loi(public.quan_tri_ghi_khoa(tests.u(8), tests.u(2), true, 'ngan')), 'DU_LIEU_SAI', 'khoá phải có lý do');
select is(public.quan_tri_ghi_khoa(tests.u(8), tests.u(2), true, 'Dùng chung tài khoản') ->> 'ok', 'true', 'khoá được');
select is(public.quan_tri_ghi_khoa(tests.u(8), tests.u(2), true, 'Dùng chung tài khoản') ->> 'ok', 'true', 'khoá lặp vẫn xong');
select is(public.dung_ma_khoi_phuc('nha-b', repeat('a', 64), repeat('b', 64)), null, 'đang khoá: mã khôi phục đúng cũng không dùng được');
reset role;
select is(tests.so_nk('khoa-tai-khoan'), 1, 'khoá lặp chỉ một dòng nhật ký');
select is((select count(*)::int from auth.sessions where user_id in (tests.u(1), tests.u(2))), 1, 'khoá xoá phiên của đúng tài khoản đó');
select is((select ma_bam from public.tai_khoan_cap where ten = 'nha-b'), repeat('a', 64), 'mã khôi phục còn nguyên để dùng sau khi mở');
-- Token truy cập cũ còn chữ ký hợp lệ: cơ sở dữ liệu vẫn phải chặn
select tests.nguoi(tests.u(2));
select is((select count(*)::int from public.be), 0, 'token cũ của người bị khoá: không đọc được bé');
select is((select count(*)::int from public.gia_dinh) + (select count(*)::int from public.dong_y) + (select count(*)::int from public.vip), 0, 'token cũ: không đọc được nhà, đồng ý, VIP');
select throws_ok(format($$insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) values (%L, %L, 'x', 'meo', 1)$$, tests.u(199), tests.gd(2)), '42501', null, 'token cũ: không thêm được bé');
delete from public.be where id = tests.u(102);
select is(public.con_goi_cua_toi(), false, 'token cũ: không còn quyền bài trả phí dù có VIP');
select is(public.quyen_dung_cua_toi() ->> 'conGoi', 'false', 'token cũ: quyen_dung_cua_toi báo không còn gói');
select is(tests.ma_loi(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(900), 'luotHoc', '[]'::jsonb, 'traLoi', '[]'::jsonb))), 'HET_PHIEN', 'token cũ: không đồng bộ được');
select is(tests.ma_loi(public.lich_su_don()), 'HET_PHIEN', 'token cũ: không xem được đơn');
select is(tests.ma_loi(public.thuong_cua_toi()), 'HET_PHIEN', 'token cũ: không xem được thưởng');
reset role;
select is((select count(*)::int from public.be where id = tests.u(102)), 1, 'token cũ không xoá được bé, dữ liệu còn nguyên');
select tests.nguoi(tests.u(1));
select is((select count(*)::int from public.be), 1, 'nhà khác không bị ảnh hưởng');
select tests.nguoi(tests.u(8), 'aal2');
select is((select string_agg(x ->> 'ten' || ':' || (x ->> 'khoa'), ',') from jsonb_array_elements(public.quan_tri_ds_tai_khoan('{"loc":"khoa","tuKhoa":"nha-"}') -> 'taiKhoan') x), 'nha-b:true', 'lọc tài khoản đang khoá');
reset role;
update auth.users set banned_until = null where id = tests.u(2);
set local role service_role;
select is(public.quan_tri_ghi_khoa(tests.u(8), tests.u(2), false, '') ->> 'ok', 'true', 'mở khoá không cần lý do');
reset role;
select is(tests.so_nk('mo-khoa'), 1, 'mở khoá được ghi nhật ký');
select tests.nguoi(tests.u(2));
select is((select count(*)::int from public.be), 1, 'mở khoá: B lại thấy bé của mình');
reset role;

-- ================================================================ Hoàn tiền
insert into tests.luu values ('a1', to_jsonb(tests.tra(1, 'A1'))), ('a2', to_jsonb(tests.tra(1, 'A2')));
select is(tests.han(1), now() + interval '60 days', 'A trả hai đơn: 60 ngày');
-- Như thể đơn 1 đã trả từ 10 ngày trước, rồi được cộng 30 ngày thưởng xếp sau cùng
update public.quyen_dung set het_han_luc = het_han_luc - interval '10 days' + interval '30 days' where gia_dinh_id = tests.gd(1);
update public.don_hang set goi_het_han_luc = goi_het_han_luc - interval '10 days' where gia_dinh_id = tests.gd(1);
select tests.nguoi(tests.u(8), 'aal2');
insert into tests.luu values ('bc1', public.quan_tri_bao_cao()), ('tq1', public.quan_tri_tong_quan());
select is(tests.ma_loi(public.quan_tri_hoan_tien((tests.v('a1') #>> '{}')::uuid, 'ngan')), 'DU_LIEU_SAI', 'hoàn tiền phải có lý do');
select is(tests.ma_loi(public.quan_tri_hoan_tien(tests.u(999), 'lý do đủ dài')), 'DU_LIEU_SAI', 'đơn không có');
select is((public.quan_tri_hoan_tien((tests.v('a1') #>> '{}')::uuid, 'Phụ huynh đổi ý') ->> 'hetHanLuc')::timestamptz, date_trunc('milliseconds', now() + interval '60 days'), 'hoàn đơn 1: chỉ trừ 20 ngày chưa dùng, giữ đủ 30 ngày của đơn 2 và 30 ngày thưởng');
select is((public.quan_tri_hoan_tien((tests.v('a1') #>> '{}')::uuid, 'Phụ huynh đổi ý') ->> 'hetHanLuc')::timestamptz, date_trunc('milliseconds', now() + interval '60 days'), 'gọi lặp: không trừ lần hai');
select is((public.quan_tri_hoan_tien((tests.v('a2') #>> '{}')::uuid, 'Phụ huynh đổi ý') ->> 'hetHanLuc')::timestamptz, date_trunc('milliseconds', now() + interval '30 days'), 'hoàn đơn 2: trừ đúng 30 ngày, ngày thưởng còn nguyên');
insert into tests.luu values ('bc2', public.quan_tri_bao_cao()), ('tq2', public.quan_tri_tong_quan());
select is((tests.v('bc1') #>> '{thu,5,tien}')::bigint - (tests.v('bc2') #>> '{thu,5,tien}')::bigint, 138000::bigint, 'báo cáo không tính đơn đã hoàn');
select is((tests.v('tq1') ->> 'thuThangNay')::bigint - (tests.v('tq2') ->> 'thuThangNay')::bigint, 138000::bigint, 'tổng quan không tính đơn đã hoàn');
select is(tests.v('tq2') ->> 'thuThangNay', tests.v('bc2') #>> '{thu,5,tien}', 'tổng quan và báo cáo cùng một số tiền tháng này');
select ok((select bool_and(x ? 'hoanLuc') from jsonb_array_elements(public.quan_tri_ds_don('{}') -> 'don') x where x ->> 'giaDinhId' = tests.gd(1)::text), 'danh sách đơn quản trị có hoanLuc');
reset role;
select is(tests.so_nk('hoan-tien'), 2, 'mỗi đơn hoàn một dòng nhật ký');
select is(public.xu_ly_thong_bao_cong('GD9-A1', (select ma_don from public.don_hang where id = (tests.v('a1') #>> '{}')::uuid), 69000), 'trung-lap', 'cổng báo lại cùng giao dịch: trùng lặp');
select is(public.xu_ly_thong_bao_cong('GD9-A1-moi', (select ma_don from public.don_hang where id = (tests.v('a1') #>> '{}')::uuid), 69000), 'cho-kiem-tra', 'giao dịch khác cho đơn đã hoàn: chờ kiểm tra');
select is(tests.han(1), now() + interval '30 days', 'không lần nào mở lại gói');
select throws_ok(format('update public.don_hang set hoan_luc = null where id = %L', tests.v('a1') #>> '{}'), 'PT400', null, 'không gỡ được dấu đã hoàn');
select tests.nguoi(tests.u(1));
select ok((select bool_and(x ? 'hoanLuc' and x ->> 'trangThai' = 'da-tra') from jsonb_array_elements(public.lich_su_don() -> 'don') x), 'lịch sử đơn của phụ huynh có hoanLuc');
reset role;
-- Chỉ còn đúng một đơn vừa trả: hoàn là hết gói ngay, không lùi quá hiện tại; VIP giữ nguyên
insert into tests.luu values ('b1', to_jsonb(tests.tra(2, 'B1')));
update public.quyen_dung set het_han_luc = now() + interval '5 days' where gia_dinh_id = tests.gd(2);
select tests.nguoi(tests.u(8), 'aal2');
select is(public.quan_tri_hoan_tien((tests.v('b1') #>> '{}')::uuid, 'Phụ huynh đổi ý'), '{"ok":true}'::jsonb, 'hết gói thì không trả hetHanLuc');
select is(tests.han(2), now(), 'không trừ quá hiện tại');
reset role;
select is((select count(*)::int from public.vip where gia_dinh_id = tests.gd(2)), 1, 'hoàn tiền không đụng VIP');
-- Một lần cấp gói xử lý hai đơn chờ: hoàn cả hai chỉ lấy lại số ngày đã cấp
insert into tests.luu select 'f' || n, public.tao_don(tests.u(6), '00000000-0000-4000-8000-0000000000a2', 'khoa-thu-F' || n) from generate_series(1, 2) n;
select is(public.xu_ly_thong_bao_cong('GD9-F' || n, tests.v('f' || n) ->> 'maDon', 1000), 'cho-kiem-tra', 'F trả thiếu') from generate_series(1, 2) n;

-- ================================================================ Sửa gói; đơn đang chờ giữ giá và số ngày cũ
insert into tests.luu values ('e1', public.tao_don(tests.u(5), '00000000-0000-4000-8000-0000000000a2', 'khoa-thu-E1'));
select tests.nguoi(tests.u(8), 'aal2');
create function pg_temp.sua(p jsonb) returns jsonb language sql as $$ select public.quan_tri_sua_goi('00000000-0000-4000-8000-0000000000a2', '{"gia":80000,"soNgay":45,"hoanTien":" Hoàn trong 3 ngày ","moTa":[" Một ","Hai"],"dangBan":true}'::jsonb || p) $$;
select is(tests.ma_loi(pg_temp.sua(p::jsonb)), 'DU_LIEU_SAI', 'sửa gói sai: ' || left(p, 60)) from unnest(array['{"gia":999}', '{"gia":10000001}', '{"gia":1000.5}', '{"gia":"80000"}', '{"gia":null}', '{"soNgay":0}', '{"soNgay":3651}',
  '{"hoanTien":"  "}', '{"moTa":[]}', '{"moTa":["1","2","3","4","5","6","7"]}', '{"moTa":["x",5]}', '{"moTa":["  "]}', '{"dangBan":"co"}', '{"hoanTien":"' || repeat('x', 501) || '"}', '{"moTa":["' || repeat('x', 121) || '"]}']) p;
select is(tests.ma_loi(public.quan_tri_sua_goi('00000000-0000-4000-8000-0000000000a1', '{"gia":80000,"soNgay":45,"hoanTien":"x","moTa":["x"],"dangBan":true}')), 'DU_LIEU_SAI', 'không sửa gói miễn phí');
select is((pg_temp.sua('{}') -> 'goi') - 'daBan' - 'id', '{"ma":"thang","ten":"Gói tháng","gia":80000,"soNgay":45,"hoanTien":"Hoàn trong 3 ngày","moTa":["Một","Hai"],"dangBan":true}'::jsonb, 'sửa gói trả bản mới');
select is(pg_temp.sua('{}') ->> 'ok', 'true', 'lưu lại không đổi gì vẫn xong');
select is(tests.so_nk('sua-goi'), 1, 'chỉ lần có thay đổi mới ghi nhật ký');
select is(pg_temp.sua('{"dangBan":false}') -> 'goi' ->> 'dangBan', 'false', 'ngừng bán');
select is(jsonb_array_length(public.quan_tri_ds_goi() -> 'goi'), 2, 'quản trị thấy cả gói ngừng bán, không có gói miễn phí');
reset role;
select is(tests.ma_loi(public.tao_don(tests.u(4), '00000000-0000-4000-8000-0000000000a2', 'khoa-thu-D1')), 'DU_LIEU_SAI', 'gói ngừng bán: không tạo đơn mới');
select is(public.xu_ly_thong_bao_cong('GD9-E1', tests.v('e1') ->> 'maDon', 69000), 'da-mo-goi', 'đơn đã tạo vẫn trả được đúng giá cũ');
select is(tests.han(5), now() + interval '30 days', 'và được đúng số ngày cũ');
select tests.nguoi(tests.u(5));
select is(public.lich_su_don() -> 'don' -> 0 ->> 'tenGoi', 'Gói tháng', 'lịch sử đơn vẫn có tên gói đã ngừng bán');
select is((select count(*)::int from public.goi where ma = 'thang'), 0, 'phụ huynh không thấy gói ngừng bán');
select tests.nguoi(tests.u(8), 'aal2');
select is(pg_temp.sua('{}') -> 'goi' ->> 'dangBan', 'true', 'bán lại');
reset role;
select is(public.quan_tri_cap_goi(tests.u(8), tests.gd(6), '00000000-0000-4000-8000-0000000000a2', 'Đã nhận đủ tiền') ->> 'ok', 'true', 'cấp gói cho F');
select is(tests.han(6), now() + interval '30 days', 'cấp gói cho đơn chờ: đúng số ngày lúc tạo đơn, không phải 45');
select is((select array_agg(so_ngay_cong order by so_ngay_cong) from public.don_hang where gia_dinh_id = tests.gd(6)), array[0, 30], 'chỉ một đơn được tính ngày');
select is(public.quan_tri_cap_goi(tests.u(8), tests.gd(6), '00000000-0000-4000-8000-0000000000a2', 'Tặng thêm') ->> 'ok', 'true', 'cấp thêm');
select tests.nguoi(tests.u(8), 'aal2');
select public.quan_tri_hoan_tien((tests.v('f' || n) -> 'don' ->> 'id')::uuid, 'Hoàn cả hai đơn') from generate_series(1, 2) n;
select is(tests.han(6), now() + interval '45 days', 'hoàn cả hai đơn chỉ trừ 30 ngày, phần cấp thêm còn nguyên');
reset role;

-- ================================================================ Ghi chú, bộ lọc
select tests.nguoi(tests.u(8), 'aal2');
select is(public.quan_tri_sua_ghi_chu(tests.u(3), ' Mẹ Lan ', repeat('9', 120)) ->> 'ok', 'true', 'sửa ghi chú và liên hệ');
select is(public.quan_tri_sua_ghi_chu(tests.u(3), 'Mẹ Lan', repeat('9', 120)) ->> 'ok', 'true', 'sửa lặp vẫn xong');
select is(tests.so_nk('sua-ghi-chu'), 1, 'sửa lặp chỉ một dòng nhật ký');
select is(tests.ma_loi(public.quan_tri_sua_ghi_chu(tests.u(3), repeat('x', 121), '')), 'DU_LIEU_SAI', 'ghi chú quá dài');
select is(tests.ma_loi(public.quan_tri_sua_ghi_chu(tests.u(4), 'x', '')), 'DU_LIEU_SAI', 'tài khoản email không có ghi chú');
select is(tests.ma_loi(public.quan_tri_ds_tai_khoan('{"loc":"la"}')), 'DU_LIEU_SAI', 'bộ lọc lạ');
reset role;
update public.quyen_dung set het_han_luc = now() + interval '3 days' where gia_dinh_id = tests.gd(5);
update public.quyen_dung set het_han_luc = now() - interval '3 days' where gia_dinh_id = tests.gd(6);
create function tests.loc(p text) returns text language sql as $$ select string_agg(x ->> 'ten', ',' order by x ->> 'ten') from jsonb_array_elements(public.quan_tri_ds_tai_khoan(jsonb_build_object('loc', p)) -> 'taiKhoan') x
  where x ->> 'ten' in ('nha-a', 'nha-b', 'nha-c', 'd@thu.local', 'e@thu.local', 'f@thu.local', 'qt8', 'gv@thu.local') $$;
grant execute on function tests.loc(text) to authenticated;
select tests.nguoi(tests.u(8), 'aal2');
select is(tests.loc('tat-ca'), 'd@thu.local,e@thu.local,f@thu.local,nha-a,nha-b,nha-c', 'tất cả: không có quản trị, giáo viên');
select is(tests.loc('con-goi'), 'e@thu.local,nha-a', 'còn gói');
select is(tests.loc('sap-het'), 'e@thu.local', 'sắp hết');
select is(tests.loc('het-goi'), 'f@thu.local,nha-b', 'hết gói');
select is(tests.loc('chua-mua'), 'd@thu.local,nha-c', 'chưa mua, không tính VIP');
select is(tests.loc('vip'), 'nha-b', 'VIP');
select is(tests.loc('khoa'), null, 'không còn ai bị khoá');

-- ================================================================ Chi tiết nhà
insert into tests.luu values ('ct', public.quan_tri_chi_tiet_nha(tests.gd(1)));
select is((tests.v('ct') -> 'be' -> 0) - 'hocLuc', '{"lop":3,"luot30":1}'::jsonb, 'bé chỉ có lớp và số lượt 30 ngày');
select is((tests.v('ct') -> 'be' -> 0 ->> 'hocLuc')::timestamptz, date_trunc('milliseconds', now() - interval '1 hour'), 'lần học gần nhất');
select unalike(tests.v('ct')::text, '%BiMat%', 'không có biệt danh');
select unalike(tests.v('ct')::text, '%' || tests.u(101) || '%', 'không có mã bé');
select is(jsonb_array_length(tests.v('ct') -> 'don'), 2, 'đủ đơn của nhà');
select is((select count(*)::int from jsonb_array_elements(tests.v('ct') -> 'nhatKy') x where x ->> 'hanhDong' = 'hoan-tien' and x ->> 've' like 'KV-%' and x ->> 'ten' = 'qt8' and x ->> 'lyDo' = 'Phụ huynh đổi ý'), 2, 'nhật ký của nhà có hai lần hoàn tiền, ghi mã đơn, người làm và lý do');
select is(tests.ma_loi(public.quan_tri_chi_tiet_nha(tests.gd(9))), 'DU_LIEU_SAI', 'không mở nhà của giáo viên hay quản trị');
select is(tests.so_nk('xem-nha'), 1, 'xem chi tiết được ghi nhật ký');

-- ================================================================ Thông báo
insert into tests.luu select 't' || n, public.quan_tri_dang_thong_bao(' Tin số ' || n || ' ', 'Nội dung tin', 5) from generate_series(1, 3) n;
select is(tests.v('t1') -> 'thongBao' ->> 'tieuDe', 'Tin số 1', 'đăng tin');
select is(tests.ma_loi(public.quan_tri_dang_thong_bao('Tin số 4', 'Nội dung', 5)), 'DU_LIEU_SAI', 'không quá 3 tin đang hiện');
select is(public.quan_tri_go_thong_bao((tests.v('t1') -> 'thongBao' ->> 'id')::uuid) ->> 'ok', 'true', 'gỡ tin');
select is(public.quan_tri_go_thong_bao((tests.v('t1') -> 'thongBao' ->> 'id')::uuid) ->> 'ok', 'true', 'gỡ lặp vẫn xong');
select is(tests.ma_loi(public.quan_tri_go_thong_bao(tests.u(1))), 'DU_LIEU_SAI', 'gỡ tin không có');
select is(tests.ma_loi(public.quan_tri_dang_thong_bao(a, b, c)), 'DU_LIEU_SAI', 'tin sai giới hạn') from (values ('ab', 'Nội dung', 5), ('Tin thử', 'x', 5), ('Tin thử', 'Nội dung', 0), ('Tin thử', 'Nội dung', 91), (repeat('x', 81), 'Nội dung', 5), (null, 'Nội dung', 5)) x(a, b, c);
select is(tests.so_nk('dang-thong-bao') * 10 + tests.so_nk('go-thong-bao'), 31, 'nhật ký: ba lần đăng, một lần gỡ');
reset role;
update public.thong_bao set dang_luc = now() - interval '9 days', het_han_luc = now() - interval '1 second' where id = (tests.v('t2') -> 'thongBao' ->> 'id')::uuid;
select tests.nguoi(tests.u(1));
select is((select string_agg(tieu_de, ',') from public.thong_bao where tieu_de like 'Tin số %'), 'Tin số 3', 'phụ huynh chỉ thấy tin còn hạn, chưa gỡ');
reset role;
set local role anon;
select throws_ok('select id from public.thong_bao', '42501', null, 'khách không đọc được tin');
reset role;
select tests.nguoi(tests.u(8), 'aal2');
select is((select string_agg(x ->> 'daNgung', ',' order by x ->> 'tieuDe') from jsonb_array_elements(public.quan_tri_ds_thong_bao() -> 'thongBao') x where x ->> 'tieuDe' like 'Tin số %'), 'true,true,false', 'quản trị thấy cả tin đã ngừng');
reset role;

-- ================================================================ Xoá
insert into tests.luu values ('c1', to_jsonb(tests.tra(3, 'C1'))), ('c2', to_jsonb(tests.tra(3, 'C2')));
set local role service_role;
select is(tests.ma_loi(public.quan_tri_ghi_xoa(tests.u(9), tests.u(3), 'nha-c', 'lý do đủ dài')), 'KHONG_CO_QUYEN', 'giáo viên không xoá được');
select is(tests.ma_loi(public.quan_tri_ghi_xoa(tests.u(8), tests.u(10), 'qt2@thu.local', 'lý do đủ dài')), 'KHONG_CO_QUYEN', 'không xoá được quản trị');
select is(tests.ma_loi(public.quan_tri_ghi_xoa(tests.u(8), tests.u(3), 'Nha-c', 'lý do đủ dài')), 'DU_LIEU_SAI', 'tên xác nhận sai');
select is(tests.ma_loi(public.quan_tri_ghi_xoa(tests.u(8), tests.u(3), null, 'lý do đủ dài')), 'DU_LIEU_SAI', 'thiếu tên xác nhận');
select is(tests.ma_loi(public.quan_tri_ghi_xoa(tests.u(8), tests.u(3), 'nha-c', 'ngan')), 'DU_LIEU_SAI', 'thiếu lý do');
reset role;
select is(tests.so_nk('xoa-tai-khoan'), 0, 'bị từ chối thì chưa ghi nhật ký xoá');
set local role service_role;
select is(public.quan_tri_ghi_xoa(tests.u(8), tests.u(3), 'nha-c', 'Phụ huynh nhờ xoá') ->> 'ok', 'true', 'đúng tên: được xoá');
reset role;
delete from auth.users where id = tests.u(3);
select is((select count(*)::int from public.don_hang where id in ((tests.v('c1') #>> '{}')::uuid, (tests.v('c2') #>> '{}')::uuid)), 0, 'đơn mất theo tài khoản');
select is((select chi_tiet - 'giaDinhId' - 'lyDo' from public.nhat_ky_quan_tri where hanh_dong = 'xoa-tai-khoan' and luc = now()),
  '{"ten":"nha-c","soDonDaTra":2,"tongTien":160000,"soDonDaHoan":0,"soKhoanCho":0,"tienCho":0}'::jsonb, 'nhật ký còn tên, số đơn và tổng tiền để đối chiếu');

-- ================================================================ Nhật ký
select tests.nguoi(tests.u(8), 'aal2');
insert into tests.luu values ('nk', public.quan_tri_nhat_ky('tat-ca'));
select ok(not exists (select 1 from jsonb_array_elements(tests.v('nk') -> 'dong') x where x ->> 'hanhDong' like 'xem-%'), 'bỏ các dòng chỉ xem');
select is((tests.v('nk') -> 'dong' -> 0) - 'id' - 'luc', '{"hanhDong":"xoa-tai-khoan","ten":"qt8","ve":"nha-c","lyDo":"Phụ huynh nhờ xoá"}'::jsonb, 'dòng mới nhất đọc được sau khi tài khoản đã mất');
select is((select x ->> 've' from jsonb_array_elements(tests.v('nk') -> 'dong') x where x ->> 'hanhDong' = 'khoa-tai-khoan' limit 1), 'nha-b', 've là tên tài khoản, không phải uuid');
select is((select x ->> 've' from jsonb_array_elements(tests.v('nk') -> 'dong') x where x ->> 'hanhDong' = 'sua-goi' limit 1), 'Gói tháng', 've là tên gói');
select is((select x ->> 've' from jsonb_array_elements(tests.v('nk') -> 'dong') x where x ->> 'hanhDong' = 'sua-ghi-chu' limit 1), '', 'tài khoản không còn: rỗng');
select ok(not exists (select 1 from jsonb_array_elements(public.quan_tri_nhat_ky('thong-bao') -> 'dong') x where x ->> 'hanhDong' not in ('dang-thong-bao', 'go-thong-bao')), 'lọc nhóm thông báo');
select ok(not exists (select 1 from jsonb_array_elements(public.quan_tri_nhat_ky('tien') -> 'dong') x where x ->> 'hanhDong' not in ('cap-goi', 'cap-goi-bi-tu-choi', 'xu-ly-khoan', 'hoan-tien', 'sua-goi', 'trao-thuong')), 'lọc nhóm tiền');
select is(tests.ma_loi(public.quan_tri_nhat_ky('la')), 'DU_LIEU_SAI', 'nhóm lạ');
reset role;
select public.ghi_nhat_ky(tests.u(8), 'duyet-bai', 'ZZ' || n, '{}') from generate_series(1, 60) n;
select tests.nguoi(tests.u(8), 'aal2');
insert into tests.luu values ('nk1', public.quan_tri_nhat_ky('noi-dung'));
insert into tests.luu values ('nk2', public.quan_tri_nhat_ky('noi-dung', (tests.v('nk1') -> 'dong' -> 49 ->> 'id')::bigint));
select is(tests.v('nk1') -> 'dong' -> 0 ->> 've' || ',' || (tests.v('nk1') -> 'dong' -> 49 ->> 've') || ',' || jsonb_array_length(tests.v('nk1') -> 'dong') || ',' || (tests.v('nk1') ->> 'con'), 'ZZ60,ZZ11,50,true', 'trang đầu: 50 dòng mới nhất, còn nữa');
select is(tests.v('nk2') -> 'dong' -> 0 ->> 've', 'ZZ10', 'trang sau nối tiếp, không trùng không sót');
reset role;

-- ================================================================ Tổng quan
select tests.nguoi(tests.u(8), 'aal2');
insert into tests.luu values ('q1', public.quan_tri_tong_quan());
reset role;
insert into public.bai_hoc (ma, phien_ban, trang_thai, noi_dung) values ('ZZ1', 1, 'cho-duyet', '{}'), ('ZZ1', 2, 'da-duyet', '{}'), ('ZZ2', 1, 'da-duyet', '{}'), ('ZZ2', 2, 'cho-duyet', '{}');
insert into public.giao_dich (ma_giao_dich, ma_don_nhan, so_tien, ket_qua) values ('GD9-la', 'x', 5000, 'cho-kiem-tra');
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay)
  select gen_random_uuid(), tests.u(102), gen_random_uuid(), 'T1-01', 'm', 1, 1, '1', true, 1, now(), (now() at time zone 'Asia/Ho_Chi_Minh')::date, 5;
-- Bé lớp 1 của B học đủ 12 ngày tháng trước
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay)
  select gen_random_uuid(), tests.u(102), gen_random_uuid(), 'T1-01', 'm', 1, k, '1', true, 1, now(), (public.thang_nay() - interval '1 month')::date + d, 5 from generate_series(0, 11) d, generate_series(1, 10) k;
insert into public.thuong_tham_gia (be_id, ma) values (tests.u(102), 987654);
select tests.nguoi(tests.u(8), 'aal2');
insert into tests.luu values ('q2', public.quan_tri_tong_quan());
create function pg_temp.tang(k text) returns int language sql as $$ select (tests.v('q2') ->> k)::int - (tests.v('q1') ->> k)::int $$;
select is(pg_temp.tang('baiCho'), 1, 'chỉ đếm bài mà bản mới nhất đang chờ duyệt');
select is(pg_temp.tang('tienCho'), 1, 'khoản không khớp đơn');
select is(pg_temp.tang('beHocHomNay'), 1, 'bé học hôm nay');
select is((tests.v('q2') ->> 'tienCho')::int, (select jsonb_array_length(d -> 'don') + jsonb_array_length(d -> 'khoanKhongGanDon') from (select public.quan_tri_ds_don('{"chiChoXuLy":true}') d) x), 'tienCho bằng đúng danh sách chờ xử lý');
select is((tests.v('q2') ->> 'sapHet')::int, jsonb_array_length(public.quan_tri_ds_tai_khoan('{"loc":"sap-het"}') -> 'taiKhoan'), 'sapHet bằng đúng bộ lọc sắp hết');
select ok(tests.v('q2') -> 'thuong' -> 'khoiCho' @> '[1]', 'khối 1 có bé chờ trao thưởng');
select is(public.quan_tri_trao_thuong((tests.v('q2') -> 'thuong' ->> 'thang' || '-01')::date, tests.u(102)) ->> 'ok', 'true', 'trao được đúng tháng đó');
select ok(not (public.quan_tri_tong_quan() -> 'thuong' -> 'khoiCho' @> '[1]'), 'trao xong thì khối 1 không còn chờ');
select unalike(tests.v('q2')::text, '%BiMat%', 'tổng quan không có biệt danh');
select ok(jsonb_array_length(tests.v('q2') -> 'moiNhat') = 5, 'năm tài khoản mới nhất');
reset role;
select * from finish();
rollback;
