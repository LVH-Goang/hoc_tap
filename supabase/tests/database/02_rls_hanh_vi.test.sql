-- Hành vi RLS thật: khách (anon), đúng chủ, nhà khác, trên MỌI bảng public.
-- Nhà A và nhà B đều có dữ liệu ở mọi bảng. Mỗi bảng thử đọc, thêm, sửa, xoá chéo nhà.
begin;
-- Cô lập khỏi dữ liệu có sẵn trong máy (chạy trong giao dịch, cuối file rollback nên không mất gì)
delete from auth.users;
create extension if not exists pgtap with schema extensions;
select plan(92);

create schema tests;
create function tests.nguoi(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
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
create function tests.chu() returns void language plpgsql as $$ begin reset role; end $$;

-- ---------------------------------------------------------------- Dữ liệu mẫu (chạy bằng quyền chủ)
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'a@thu.local'),
  ('00000000-0000-4000-8000-0000000000b1', 'b@thu.local');
-- gia_dinh được tạo bằng trigger; kiểm tra luôn ở dưới
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y)
  select id, '2026-12', true from public.gia_dinh;
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop)
  select (case g.chu_id when '00000000-0000-4000-8000-0000000000a1' then '10000000-0000-4000-8000-000000000001' else '10000000-0000-4000-8000-000000000002' end)::uuid,
         g.id, case g.chu_id when '00000000-0000-4000-8000-0000000000a1' then 'BeA' else 'BeB' end, 'meo', 3 from public.gia_dinh g;
insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'T1-01', '2026-12-10 01:00+00', '2026-12-10 01:10+00', 10, 9),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'T1-01', '2026-12-10 01:00+00', '2026-12-10 01:10+00', 10, 5);
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'T1-01', 'm1', 1, 1, '5', true, 1, '2026-12-10 01:01+00', '2026-12-10', 7),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'T1-01', 'm1', 1, 1, '6', false, 1, '2026-12-10 01:01+00', '2026-12-10', 9);
insert into public.tien_do (be_id, ma_bai, trang_thai, on_lai) values
  ('10000000-0000-4000-8000-000000000001', 'T1-01', 'dang-luyen', '2026-12-11'),
  ('10000000-0000-4000-8000-000000000002', 'T1-01', 'dang-luyen', '2026-12-11');
insert into public.tien_do_may (be_id, may_id, du_lieu) values
  ('10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '{"beId":"x","bi-mat-A":1}'),
  ('10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000002', '{"beId":"y","bi-mat-B":1}');
insert into public.khu_vuon (be_id, loai, so, ly_do) values
  ('10000000-0000-4000-8000-000000000001', 'nhan', 3, 'A'),
  ('10000000-0000-4000-8000-000000000002', 'nhan', 3, 'B');
insert into public.bai_hoc (ma, phien_ban, trang_thai, noi_dung, mien_phi) values
  ('T1-01', 1, 'da-duyet', '{}', true), ('T1-02', 1, 'da-duyet', '{}', false), ('T1-03', 1, 'cho-duyet', '{}', true), ('T1-04', 1, 'cho-duyet', '{}', false);
insert into public.cau_hoi (ma, phien_ban, ma_bai, trang_thai, noi_dung, mien_phi) values
  ('c1', 1, 'T1-01', 'da-duyet', '{}', true), ('c2', 1, 'T1-01', 'da-duyet', '{}', false), ('c3', 1, 'T1-01', 'cho-duyet', '{}', true), ('c4', 1, 'T1-01', 'cho-duyet', '{}', false);
select public.ap_gioi_han('dong_bo') where false;   -- chỉ để chắc hàm tồn tại
insert into public.gioi_han (user_id, khoa, so_lan) values ('00000000-0000-4000-8000-0000000000b1', 'dong_bo', 7);

select is((select count(*)::int from public.gia_dinh), 2, 'đăng ký tạo tự động một gia_dinh cho mỗi người dùng');

-- ---------------------------------------------------------------- Khách (anon)
select tests.khach();
select throws_ok('select * from public.gia_dinh', '42501', null, 'anon: không đọc gia_dinh');
select throws_ok('select * from public.dong_y', '42501', null, 'anon: không đọc dong_y');
select throws_ok('select * from public.be', '42501', null, 'anon: không đọc be');
select throws_ok('select * from public.luot_hoc', '42501', null, 'anon: không đọc luot_hoc');
select throws_ok('select * from public.tra_loi', '42501', null, 'anon: không đọc tra_loi');
select throws_ok('select * from public.tien_do', '42501', null, 'anon: không đọc tien_do');
select throws_ok('select * from public.tien_do_may', '42501', null, 'anon: không đọc tien_do_may');
select throws_ok('select * from public.khu_vuon', '42501', null, 'anon: không đọc khu_vuon');
select throws_ok('select * from public.gioi_han', '42501', null, 'anon: không đọc gioi_han');
select throws_ok($$insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) select gen_random_uuid(), id, 'x', 'meo', 1 from public.gia_dinh$$, '42501', null, 'anon: không thêm be');
select throws_ok($$insert into public.bai_hoc (ma, phien_ban, noi_dung) values ('Z', 1, '{}')$$, '42501', null, 'anon: không thêm bai_hoc');
select throws_ok($$delete from public.cau_hoi$$, '42501', null, 'anon: không xoá cau_hoi');
select throws_ok($$select public.dong_bo_hoc_tap('{}'::jsonb)$$, '42501', null, 'anon: không gọi dong_bo_hoc_tap');
select throws_ok($$select public.lay_thay_doi('{}'::jsonb)$$, '42501', null, 'anon: không gọi lay_thay_doi');
select throws_ok($$select public.bao_cao_be('{}'::jsonb)$$, '42501', null, 'anon: không gọi bao_cao_be');
select throws_ok($$select public.ap_gioi_han('dong_bo')$$, '42501', null, 'anon: không gọi ap_gioi_han');
select is((select count(*)::int from public.bai_hoc), 1, 'anon: chỉ thấy bai_hoc đã duyệt VÀ miễn phí (1 trong 4)');
select is((select count(*)::int from public.cau_hoi), 1, 'anon: chỉ thấy cau_hoi đã duyệt VÀ miễn phí (1 trong 4)');

-- ---------------------------------------------------------------- authenticated nhưng không có sub (token hỏng)
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true), set_config('request.jwt.claim.sub', '', true);
select is((select count(*)::int from public.be), 0, 'authenticated không có sub: không thấy bé nào');
select is((select count(*)::int from public.gia_dinh), 0, 'authenticated không có sub: không thấy gia_dinh nào');
select is((public.dong_bo_hoc_tap('{"beId":"10000000-0000-4000-8000-000000000001","mayId":"40000000-0000-4000-8000-000000000009"}'::jsonb))->'loi'->>'ma', 'HET_PHIEN', 'không có sub: RPC trả HET_PHIEN');

-- ---------------------------------------------------------------- Nhà A (đúng chủ, rồi chéo sang nhà B)
reset role;
select tests.nguoi('00000000-0000-4000-8000-0000000000a1');
select is((select count(*)::int from public.gia_dinh), 1, 'A: chỉ thấy gia_dinh của mình');
select is((select count(*)::int from public.be), 1, 'A: chỉ thấy bé của mình');
select is((select biet_danh from public.be), 'BeA', 'A: bé thấy được là bé của A');
select is((select count(*)::int from public.dong_y), 1, 'A: chỉ thấy dòng đồng ý của mình');
select is((select count(*)::int from public.luot_hoc), 1, 'A: chỉ thấy luot_hoc của bé mình');
select is((select count(*)::int from public.tra_loi), 1, 'A: chỉ thấy tra_loi của bé mình');
select is((select count(*)::int from public.tien_do), 1, 'A: chỉ thấy tien_do của bé mình');
select is((select count(*)::int from public.tien_do_may), 1, 'A: chỉ thấy tien_do_may của bé mình');
select is((select count(*)::int from public.khu_vuon), 1, 'A: chỉ thấy khu_vuon của bé mình');
select is((select count(*)::int from public.bai_hoc), 1, 'A: bai_hoc chỉ da-duyet và mien_phi');
select is((select count(*)::int from public.cau_hoi), 1, 'A: cau_hoi chỉ da-duyet và mien_phi');
select is((select count(*)::int from public.luot_hoc where be_id = '10000000-0000-4000-8000-000000000002'), 0, 'A: lọc thẳng theo mã bé B vẫn không ra dòng nào (luot_hoc)');
select is((select count(*)::int from public.tra_loi where be_id = '10000000-0000-4000-8000-000000000002'), 0, 'A: lọc thẳng theo mã bé B vẫn không ra dòng nào (tra_loi)');
select throws_ok('select * from public.gioi_han', '42501', null, 'A: không đọc gioi_han');
select throws_ok($$insert into public.gioi_han (user_id, khoa) values ('00000000-0000-4000-8000-0000000000a1', 'xuat')$$, '42501', null, 'A: không ghi gioi_han');

-- bảng chỉ đọc: không ghi được dù là dữ liệu của chính mình
select throws_ok($$insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung) values (gen_random_uuid(), '10000000-0000-4000-8000-000000000001', 'T1-09', now(), now(), 10, 10)$$, '42501', null, 'A: không thêm thẳng luot_hoc (kể cả bé mình)');
select throws_ok($$insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay) values (gen_random_uuid(), '10000000-0000-4000-8000-000000000001', gen_random_uuid(), 'T1-09', 'm', 1, 1, '1', true, 1, now(), current_date, 1)$$, '42501', null, 'A: không thêm thẳng tra_loi');
select throws_ok($$update public.luot_hoc set so_dung = 10$$, '42501', null, 'A: không sửa luot_hoc của mình');
select throws_ok($$update public.tra_loi set dung = true$$, '42501', null, 'A: không sửa tra_loi của mình');
select throws_ok($$delete from public.tra_loi$$, '42501', null, 'A: không xoá tra_loi của mình');
select throws_ok($$update public.tien_do set trang_thai = 'vung'$$, '42501', null, 'A: không tự sửa tien_do thành vững');
select throws_ok($$insert into public.tien_do (be_id, ma_bai, trang_thai) values ('10000000-0000-4000-8000-000000000001', 'T1-05', 'vung')$$, '42501', null, 'A: không tự thêm tien_do');
select throws_ok($$insert into public.tien_do_may (be_id, may_id, du_lieu) values ('10000000-0000-4000-8000-000000000001', gen_random_uuid(), '{}')$$, '42501', null, 'A: không ghi thẳng tien_do_may');
select throws_ok($$insert into public.khu_vuon (be_id, loai, so, ly_do) values ('10000000-0000-4000-8000-000000000001', 'nhan', 999, 'gian')$$, '42501', null, 'A: không tự thêm sao vào khu_vuon');
select throws_ok($$update public.khu_vuon set so = 999$$, '42501', null, 'A: không sửa khu_vuon');
select throws_ok($$insert into public.bai_hoc (ma, phien_ban, noi_dung, trang_thai, mien_phi) values ('Z', 1, '{}', 'da-duyet', true)$$, '42501', null, 'A: không thêm bai_hoc đã duyệt');
select throws_ok($$update public.bai_hoc set trang_thai = 'da-duyet'$$, '42501', null, 'A: không duyệt bai_hoc');
select throws_ok($$delete from public.cau_hoi$$, '42501', null, 'A: không xoá cau_hoi');
select throws_ok($$update public.gia_dinh set chu_id = chu_id$$, '42501', null, 'A: không sửa gia_dinh');
select throws_ok($$delete from public.gia_dinh$$, '42501', null, 'A: không xoá gia_dinh');
select throws_ok($$insert into public.gia_dinh (chu_id) values ('00000000-0000-4000-8000-0000000000a1')$$, '42501', null, 'A: không tự tạo gia_dinh');
select throws_ok($$update public.dong_y set dong_y = false$$, '42501', null, 'A: không sửa dòng đồng ý');
select throws_ok($$delete from public.dong_y$$, '42501', null, 'A: không xoá dòng đồng ý');
select throws_ok($$insert into public.dong_y (id, gia_dinh_id, phien_ban, dong_y) values (999, public.gia_dinh_cua_toi(), 'x', true)$$, '428C9', null, 'A: không tự đặt id dòng đồng ý (cột identity always)');
select throws_ok($$insert into public.dong_y (gia_dinh_id, phien_ban, dong_y, luc) values (public.gia_dinh_cua_toi(), 'x', true, now())$$, '42501', null, 'A: không tự đặt luc dòng đồng ý (không có quyền cột luc)');

-- đồng ý: thêm cho nhà mình được, cho nhà B thì không
select lives_ok($$insert into public.dong_y (phien_ban, dong_y) values ('2026-12', false)$$, 'A: thêm dòng rút đồng ý cho nhà mình (gia_dinh_id mặc định)');
reset role;
select is((select count(*)::int from public.dong_y where gia_dinh_id = (select id from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000b1')), 1, 'B vẫn đúng 1 dòng đồng ý sau khi A thử thêm');
select tests.nguoi('00000000-0000-4000-8000-0000000000a1');
select throws_ok(format($$insert into public.dong_y (gia_dinh_id, phien_ban, dong_y) values (%L, 'x', false)$$, (select id from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000b1')), '42501', null, 'A: thêm dòng đồng ý với gia_dinh_id của nhà B bị RLS từ chối');

-- bé: thêm, sửa, xoá
select throws_ok(format($$insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) values (gen_random_uuid(), %L, 'x', 'meo', 1)$$, (select id from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000b1')), '42501', null, 'A: không thêm bé vào nhà B');
select lives_ok($$insert into public.be (id, biet_danh, con_vat, lop) values ('10000000-0000-4000-8000-000000000011', 'BeA2', 'meo', 2)$$, 'A: thêm bé nhà mình');
select throws_ok($$insert into public.be (id, biet_danh, con_vat, lop) values ('10000000-0000-4000-8000-000000000002', 'cuop', 'meo', 2) on conflict (id) do update set biet_danh = excluded.biet_danh$$, '42501', null, 'A: upsert đè lên mã bé của nhà B bị chặn');
select lives_ok($$update public.be set biet_danh = 'Sua' where id = '10000000-0000-4000-8000-000000000002'$$, 'A: update bé B không lỗi nhưng không đụng dòng nào');
select lives_ok($$delete from public.be where id = '10000000-0000-4000-8000-000000000002'$$, 'A: delete bé B không lỗi nhưng không đụng dòng nào');
select throws_ok($$update public.be set gia_dinh_id = gen_random_uuid() where id = '10000000-0000-4000-8000-000000000001'$$, '42501', null, 'A: không đổi gia_dinh_id của bé mình (không có quyền cột)');
select throws_ok($$update public.be set id = gen_random_uuid() where id = '10000000-0000-4000-8000-000000000001'$$, 'PT400', null, 'A: không đổi mã id của bé mình (trigger bao_ve_be)');
select throws_ok($$update public.be set tao_luc = now() where id = '10000000-0000-4000-8000-000000000001'$$, '42501', null, 'A: không sửa tao_luc');
select throws_ok($$insert into public.be (id, biet_danh, con_vat, lop) values (gen_random_uuid(), '   ', 'meo', 2)$$, '23514', null, 'A: biệt danh toàn khoảng trắng bị từ chối');
select throws_ok($$insert into public.be (id, biet_danh, con_vat, lop) values (gen_random_uuid(), 'x', 'meo', 6)$$, '23514', null, 'A: lớp 6 bị từ chối');
reset role;
select is((select biet_danh from public.be where id = '10000000-0000-4000-8000-000000000002'), 'BeB', 'bé B không bị đổi tên bởi A');
select is((select gia_dinh_id from public.be where id = '10000000-0000-4000-8000-000000000002'), (select id from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000b1'), 'bé B vẫn thuộc nhà B');
select is((select count(*)::int from public.be where gia_dinh_id = (select id from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000b1')), 1, 'nhà B vẫn đúng 1 bé');
select tests.nguoi('00000000-0000-4000-8000-0000000000a1');
select lives_ok($$update public.be set biet_danh = 'BeA-moi', lop = 4 where id = '10000000-0000-4000-8000-000000000001'$$, 'A: sửa bé của mình');
select lives_ok($$insert into public.be (id, biet_danh, con_vat, lop) select gen_random_uuid(), 'n' || g, 'meo', 1 from generate_series(1, 1) g$$, 'A: thêm đến 3 bé');
select throws_ok($$insert into public.be (id, biet_danh, con_vat, lop) values (gen_random_uuid(), 'thu4', 'meo', 1)$$, 'PT400', null, 'A: bé thứ 4 bị chặn');
-- V1: nhà đủ 3 bé vẫn sửa được bé có sẵn bằng upsert (INSERT ... ON CONFLICT DO UPDATE chạy trigger BEFORE INSERT), bé thứ 4 thì không
select is((select count(*)::int from public.be), 3, 'A: đang đủ 3 bé');
select lives_ok($$insert into public.be (id, biet_danh, con_vat, lop) values ('10000000-0000-4000-8000-000000000001', 'BeA-upsert', 'gau', 5)
  on conflict (id) do update set biet_danh = excluded.biet_danh, con_vat = excluded.con_vat, lop = excluded.lop$$, 'A đủ 3 bé: sửa bé có sẵn bằng upsert được');
select is((select biet_danh || '/' || lop from public.be where id = '10000000-0000-4000-8000-000000000001'), 'BeA-upsert/5', 'A: upsert đã sửa đúng bé');
select throws_ok($$insert into public.be (id, biet_danh, con_vat, lop) values ('10000000-0000-4000-8000-0000000000ff', 'thu4', 'meo', 1)
  on conflict (id) do update set biet_danh = excluded.biet_danh$$, 'PT400', null, 'A: bé thứ 4 bằng upsert (mã mới) vẫn bị chặn');
select is((select count(*)::int from public.be), 3, 'A: vẫn đúng 3 bé sau thử thêm bé thứ 4');
-- Nhà có từ trước khi giảm giới hạn: đang có 4 bé thì vẫn sửa và đồng bộ được bé cũ
reset role;
alter table public.be disable trigger user;
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) values ('10000000-0000-4000-8000-0000000000f4', (select id from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000a1'), 'cu4', 'meo', 1);
alter table public.be enable trigger user;
select tests.nguoi('00000000-0000-4000-8000-0000000000a1');
select lives_ok($$insert into public.be (id, biet_danh, con_vat, lop) values ('10000000-0000-4000-8000-0000000000f4', 'cu4-sua', 'gau', 2)
  on conflict (id) do update set biet_danh = excluded.biet_danh$$, 'A có sẵn 4 bé từ trước: vẫn sửa được bé cũ bằng upsert');
select lives_ok($$delete from public.be where id = '10000000-0000-4000-8000-0000000000f4'$$, 'A: xoá được bé thừa');

-- xoá bé của mình: dữ liệu học cascade, dữ liệu nhà B còn nguyên
select lives_ok($$delete from public.be where id = '10000000-0000-4000-8000-000000000001'$$, 'A: xoá bé của mình');
reset role;
select is((select count(*)::int from public.luot_hoc where be_id = '10000000-0000-4000-8000-000000000001')
        + (select count(*)::int from public.tra_loi where be_id = '10000000-0000-4000-8000-000000000001')
        + (select count(*)::int from public.tien_do where be_id = '10000000-0000-4000-8000-000000000001')
        + (select count(*)::int from public.tien_do_may where be_id = '10000000-0000-4000-8000-000000000001')
        + (select count(*)::int from public.khu_vuon where be_id = '10000000-0000-4000-8000-000000000001'), 0, 'xoá bé: luot_hoc, tra_loi, tien_do, tien_do_may, khu_vuon của bé đó mất hết (cascade)');
select is((select count(*)::int from public.luot_hoc where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.tra_loi where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.tien_do where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.tien_do_may where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.khu_vuon where be_id = '10000000-0000-4000-8000-000000000002'), 5, 'xoá bé A không làm mất dữ liệu bé B');

-- ---------------------------------------------------------------- Nhà B nhìn sang A, và hàm nội bộ
select tests.nguoi('00000000-0000-4000-8000-0000000000b1');
select is((select count(*)::int from public.be where biet_danh like 'n%' or biet_danh like 'Be A%' or biet_danh = 'BeA2'), 0, 'B: không thấy bé nào của A');
select throws_ok($$select public.tinh_lai_tien_do('10000000-0000-4000-8000-000000000002')$$, '42501', null, 'B: không gọi trực tiếp tinh_lai_tien_do');
select throws_ok($$select public.tao_gia_dinh_moi()$$, '42501', null, 'B: không gọi trực tiếp hàm trigger tao_gia_dinh_moi');
select is(public.gia_dinh_cua_toi(), (select id from public.gia_dinh), 'B: gia_dinh_cua_toi trả đúng nhà B');

-- ---------------------------------------------------------------- Xoá người dùng: cascade cả gia đình
reset role;
delete from auth.users where id = '00000000-0000-4000-8000-0000000000b1';
select is((select count(*)::int from public.gia_dinh where chu_id = '00000000-0000-4000-8000-0000000000b1')
        + (select count(*)::int from public.be where id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.luot_hoc where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.tra_loi where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.tien_do where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.tien_do_may where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.khu_vuon where be_id = '10000000-0000-4000-8000-000000000002')
        + (select count(*)::int from public.dong_y where gia_dinh_id not in (select id from public.gia_dinh))
        + (select count(*)::int from public.gioi_han where user_id = '00000000-0000-4000-8000-0000000000b1'), 0,
  'xoá người dùng B: gia_dinh, be, luot_hoc, tra_loi, tien_do, tien_do_may, khu_vuon, dong_y, gioi_han của B mất hết');
select is((select count(*)::int from public.gia_dinh), 1, 'xoá người dùng B không đụng nhà A');

select * from finish();
rollback;
