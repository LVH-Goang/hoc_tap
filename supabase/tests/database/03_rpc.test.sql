-- RPC dong_bo_hoc_tap, lay_thay_doi, bao_cao_be: đúng, khách, nhà khác, bé không tồn tại, chưa đồng ý, dữ liệu sai, gửi lặp, tần suất.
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
create function tests.luot(p_id uuid, p_bai text, p_cau int, p_dung int, p_ket text default '2026-12-10T01:10:00Z') returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'maBai', p_bai, 'batDau', '2026-12-10T01:00:00Z', 'ketThuc', p_ket, 'soCau', p_cau, 'soDung', p_dung) $$;
create function tests.tl(p_id uuid, p_luot uuid, p_bai text, p_lan int, p_dung boolean, p_giay int default 5, p_luc text default '2026-12-10T01:01:00Z', p_ngay text default '2026-12-10') returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'luotId', p_luot, 'maBai', p_bai, 'mau', 'm1', 'mucDo', 1, 'hatGiong', 7, 'dapAnBe', '12',
    'dung', p_dung, 'lanThu', p_lan, 'tuongTu', false, 'luc', p_luc, 'ngay', p_ngay, 'giay', p_giay) $$;
create function tests.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Gọi bao_cao_be và biến lỗi SQL thô thành chữ "EXC: ..." để test báo FAIL thật thay vì làm cả file chết
create function tests.ma_bao_cao(g jsonb) returns text language plpgsql as $$
begin return public.bao_cao_be(g) -> 'loi' ->> 'ma'; exception when others then return 'EXC: ' || sqlerrm; end $$;
grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;

-- Người dùng: A, B (đã đồng ý), C (chưa từng đồng ý), D (đồng ý rồi rút), R (thử giới hạn tần suất)
insert into auth.users (id, email) values
  (tests.u(1), 'a@thu.local'), (tests.u(2), 'b@thu.local'), (tests.u(3), 'c@thu.local'), (tests.u(4), 'd@thu.local'), (tests.u(5), 'r@thu.local');
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y)
  select id, '2026-12', true from public.gia_dinh where chu_id in (tests.u(1), tests.u(2), tests.u(4), tests.u(5));
insert into public.dong_y (gia_dinh_id, phien_ban, dong_y)
  select id, '2026-12', false from public.gia_dinh where chu_id = tests.u(4);
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop)
  select tests.u(100 + case g.chu_id when tests.u(1) then 1 when tests.u(2) then 2 when tests.u(3) then 3 when tests.u(4) then 4 else 5 end), g.id, 'be', 'meo', 3
  from public.gia_dinh g;
-- be A = u(101), B = u(102), C = u(103), D = u(104), R = u(105)

-- ================================================================ dong_bo_hoc_tap
select tests.nguoi(tests.u(1));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
    'luotHoc', jsonb_build_array(tests.luot(tests.u(1001), 'T1-01', 10, 9)),
    'traLoi', jsonb_build_array(tests.tl(tests.u(2001), tests.u(1001), 'T1-01', 1, true, 6), tests.tl(tests.u(2002), tests.u(1001), 'T1-01', 1, false, 4)))) - 'tienDo',
  '{"ok":true,"daNhan":3,"trung":0,"loi":[]}'::jsonb, 'đúng: nhận 1 lượt và 2 câu, không lỗi');
reset role;
select is((select count(*)::int from public.luot_hoc where be_id = tests.u(101)), 1, 'đã ghi 1 luot_hoc');
select is((select count(*)::int from public.tra_loi where be_id = tests.u(101)), 2, 'đã ghi 2 tra_loi');
select is((select trang_thai from public.tien_do where be_id = tests.u(101) and ma_bai = 'T1-01'), 'dang-luyen', 'tính lại tiến độ: một ngày đạt thì còn đang luyện');

select tests.nguoi(tests.u(1));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
    'luotHoc', jsonb_build_array(tests.luot(tests.u(1001), 'T1-01', 10, 9)),
    'traLoi', jsonb_build_array(tests.tl(tests.u(2001), tests.u(1001), 'T1-01', 1, true, 6), tests.tl(tests.u(2002), tests.u(1001), 'T1-01', 1, false, 4)))) - 'tienDo',
  '{"ok":true,"daNhan":0,"trung":3,"loi":[]}'::jsonb, 'gửi lặp cùng id: 0 nhận, 3 trùng');
-- gửi lặp cùng id nhưng khác nội dung: không ghi đè
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
    'luotHoc', jsonb_build_array(tests.luot(tests.u(1001), 'T1-01', 10, 10)),
    'traLoi', jsonb_build_array(tests.tl(tests.u(2002), tests.u(1001), 'T1-01', 1, true, 99)))) - 'tienDo',
  '{"ok":true,"daNhan":0,"trung":2,"loi":[]}'::jsonb, 'gửi lặp cùng id khác nội dung: tính là trùng');
reset role;
select is((select so_dung::int from public.luot_hoc where id = tests.u(1001)), 9, 'dòng trùng id khác nội dung KHÔNG ghi đè luot_hoc');
select is((select dung from public.tra_loi where id = tests.u(2002)), false, 'dòng trùng id khác nội dung KHÔNG ghi đè tra_loi (dung)');
select is((select giay::int from public.tra_loi where id = tests.u(2002)), 4, 'dòng trùng id khác nội dung KHÔNG ghi đè tra_loi (giay)');
select is((select count(*)::int from public.luot_hoc) + (select count(*)::int from public.tra_loi), 3, 'gửi lặp không nhân đôi: tổng 3 dòng');

-- Nhà B gửi dòng trùng id với dòng của bé A: không được ghi vào, không lộ
select tests.nguoi(tests.u(2));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(901),
    'luotHoc', jsonb_build_array(tests.luot(tests.u(1001), 'T1-01', 10, 10)),
    'traLoi', jsonb_build_array(tests.tl(tests.u(2001), tests.u(1001), 'T1-01', 1, true, 1)))) - 'tienDo',
  jsonb_build_object('ok', true, 'daNhan', 0, 'trung', 0, 'loi', jsonb_build_array(
    jsonb_build_object('id', tests.u(1001)::text, 'ma', 'DU_LIEU_SAI'), jsonb_build_object('id', tests.u(2001)::text, 'ma', 'DU_LIEU_SAI'))),
  'B gửi id trùng với dòng của bé A: bị từ chối là DU_LIEU_SAI, không báo "trùng" (không lộ dòng của nhà khác tồn tại)');
reset role;
select is((select count(*)::int from public.luot_hoc where be_id = tests.u(102)) + (select count(*)::int from public.tra_loi where be_id = tests.u(102)), 0, 'bé B không có dòng nào được chèn');
select is((select be_id from public.luot_hoc where id = tests.u(1001)), tests.u(101), 'luot_hoc của A vẫn thuộc A');

-- tra_loi của B trỏ tới luotId của A (không có khoá ngoại): không được ảnh hưởng tiến độ của A
select tests.nguoi(tests.u(2));
select is((public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(901),
    'traLoi', jsonb_build_array(tests.tl(tests.u(2101), tests.u(1001), 'T1-01', 1, false, 3))))) ->> 'daNhan', '1', 'B gửi câu trả lời có luotId của nhà A: nhận vào bé B');
reset role;
select is((select trang_thai from public.tien_do where be_id = tests.u(101) and ma_bai = 'T1-01'), 'dang-luyen', 'tiến độ A không đổi sau khi B tham chiếu luotId của A');
select is((select on_lai from public.tien_do where be_id = tests.u(101) and ma_bai = 'T1-01'), '2026-12-11'::date, 'lịch ôn của A không đổi sau khi B tham chiếu luotId của A');

-- Bé nhà khác và bé không tồn tại: CÙNG một kết quả
select tests.nguoi(tests.u(1));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(900))),
          public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(777), 'mayId', tests.u(900))),
          'dong_bo: bé nhà khác và bé không tồn tại cho cùng một kết quả');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(900))) -> 'loi' ->> 'ma', 'KHONG_CO_QUYEN', 'dong_bo: bé nhà khác -> KHONG_CO_QUYEN');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(900))) -> 'loi' -> 'thuLai', 'false'::jsonb, 'lỗi có thuLai là boolean');
select is(jsonb_typeof(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(900))) -> 'loi' -> 'thongBao'), 'string', 'lỗi có thongBao là chuỗi');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(102), 'mayId', tests.u(900))) -> 'ok', 'false'::jsonb, 'lỗi có ok = false');
reset role;
select is((select count(*)::int from public.luot_hoc) + (select count(*)::int from public.tra_loi), 4, 'gọi vào bé nhà khác không ghi thêm gì');

-- Chưa đồng ý
select tests.nguoi(tests.u(3));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(103), 'mayId', tests.u(902), 'luotHoc', jsonb_build_array(tests.luot(tests.u(1301), 'T1-01', 10, 9)))) -> 'loi' ->> 'ma', 'CHUA_DONG_Y', 'chưa từng đồng ý: dong_bo -> CHUA_DONG_Y');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(103), 'conTro', null, 'mayId', tests.u(902))) -> 'loi' ->> 'ma', 'CHUA_DONG_Y', 'chưa từng đồng ý: lay_thay_doi -> CHUA_DONG_Y');
select tests.nguoi(tests.u(4));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(104), 'mayId', tests.u(903), 'luotHoc', jsonb_build_array(tests.luot(tests.u(1401), 'T1-01', 10, 9)))) -> 'loi' ->> 'ma', 'CHUA_DONG_Y', 'đã rút đồng ý: dong_bo -> CHUA_DONG_Y');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(104), 'conTro', null, 'mayId', tests.u(903))) -> 'loi' ->> 'ma', 'CHUA_DONG_Y', 'rút đồng ý: lay_thay_doi bị chặn');
reset role;
select is((select count(*)::int from public.luot_hoc where be_id in (tests.u(103), tests.u(104))), 0, 'không dữ liệu nào được ghi khi chưa đồng ý hoặc đã rút');
-- đồng ý lại thì dùng được
select tests.nguoi(tests.u(4));
select lives_ok($$insert into public.dong_y (phien_ban, dong_y) values ('2026-12', true)$$, 'D đồng ý lại');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(104), 'mayId', tests.u(903), 'luotHoc', jsonb_build_array(tests.luot(tests.u(1401), 'T1-01', 10, 9)))) ->> 'ok', 'true', 'đồng ý lại: dong_bo chạy');
select lives_ok($$insert into public.dong_y (phien_ban, dong_y) values ('2026-12', false)$$, 'D rút đồng ý lần nữa');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(104), 'conTro', null, 'mayId', tests.u(903))) -> 'loi' ->> 'ma', 'CHUA_DONG_Y', 'rút lần nữa: lay_thay_doi lại bị chặn');

-- Gói sai hình dạng
select tests.nguoi(tests.u(1));
select is(public.dong_bo_hoc_tap(null) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'goi null');
select is(public.dong_bo_hoc_tap('[]'::jsonb) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'goi là mảng');
select is(public.dong_bo_hoc_tap('{"beId":"khong-phai-uuid","mayId":"x"}'::jsonb) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'beId không phải uuid');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101))) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'thiếu mayId');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900), 'luotHoc', '{"a":1}'::jsonb)) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'luotHoc không phải mảng');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
  'luotHoc', (select jsonb_agg(tests.luot(tests.u(5000 + g), 'T1-01', 10, 5)) from generate_series(1, 201) g))) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', '201 lượt học: DU_LIEU_SAI');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
  'traLoi', (select jsonb_agg(tests.tl(tests.u(6000 + g), tests.u(1001), 'T1-01', 1, true)) from generate_series(1, 201) g))) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', '201 câu trả lời: DU_LIEU_SAI');
reset role;
select is((select count(*)::int from public.tra_loi where be_id = tests.u(101)), 2, 'gói quá 200 mục không ghi dòng nào');
select tests.nguoi(tests.u(1));
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
  'traLoi', (select jsonb_agg(tests.tl(tests.u(6000 + g), tests.u(1001), 'T1-02', 1, true)) from generate_series(1, 200) g))) ->> 'daNhan', '200', 'đúng 200 câu: nhận đủ 200');

-- Một dòng sai không làm hỏng cả gói
select is((public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
    'luotHoc', jsonb_build_array(
        tests.luot(tests.u(1101), 'T1-03', 10, 8),
        tests.luot(tests.u(1102), 'T1-03', 10, 11),
        tests.luot(tests.u(1103), 'khong hop le!!', 10, 8),
        tests.luot(tests.u(1104), 'T1-03', 10, 8, '2999-01-01T00:00:00Z'),
        jsonb_build_object('id', tests.u(1105), 'maBai', 'T1-03', 'batDau', 'khong phai gio', 'ketThuc', '2026-12-10T01:00:00Z', 'soCau', 10, 'soDung', 5),
        jsonb_build_object('id', tests.u(1106), 'maBai', 'T1-03', 'batDau', '2026-12-10T01:00:00Z', 'ketThuc', '2026-12-10T01:10:00Z', 'soCau', '10', 'soDung', 5),
        to_jsonb(5), 'null'::jsonb,
        tests.luot(tests.u(1107), 'T1-03', 10, 9)),
    'traLoi', jsonb_build_array(
        tests.tl(tests.u(2201), tests.u(1101), 'T1-03', 1, true),
        jsonb_set(tests.tl(tests.u(2202), tests.u(1101), 'T1-03', 1, true), '{mucDo}', '4'),
        jsonb_set(tests.tl(tests.u(2203), tests.u(1101), 'T1-03', 1, true), '{dapAnBe}', to_jsonb(repeat('x', 201))),
        jsonb_set(tests.tl(tests.u(2204), tests.u(1101), 'T1-03', 1, true), '{ngay}', '"2999-01-01"'),
        jsonb_set(tests.tl(tests.u(2205), tests.u(1101), 'T1-03', 1, true), '{lanThu}', '0'),
        jsonb_set(tests.tl(tests.u(2206), tests.u(1101), 'T1-03', 1, true), '{dung}', '"true"'),
        jsonb_set(tests.tl(tests.u(2207), tests.u(1101), 'T1-03', 1, true), '{giay}', '-3'),
        tests.tl(tests.u(2208), tests.u(1101), 'T1-03', 1, false))))) - 'tienDo' - 'loi',
  '{"ok":true,"daNhan":4,"trung":0}'::jsonb, 'gói lẫn dòng sai: các dòng đúng (2 lượt, 2 câu) vẫn được nhận');
reset role;
select is((select count(*)::int from public.luot_hoc where ma_bai = 'T1-03'), 2, 'chỉ 2 lượt đúng được ghi');
select is((select count(*)::int from public.tra_loi where ma_bai = 'T1-03'), 2, 'chỉ 2 câu đúng được ghi');
select tests.nguoi(tests.u(1));
select is(jsonb_array_length(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
    'luotHoc', jsonb_build_array(tests.luot(tests.u(1102), 'T1-03', 10, 11), to_jsonb(5), tests.luot(tests.u(1004), 'khong hop le', 10, 8)))) -> 'loi'), 3, 'mỗi dòng sai được báo trong "loi" (kể cả dòng không phải đối tượng)');

-- tienDo của bé khác bị từ chối riêng, không làm hỏng gói
select is((public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900), 'tienDo', jsonb_build_object('beId', tests.u(102)))) -> 'loi' -> 0 ->> 'id'), 'tienDo', 'tienDo mang beId khác bị báo lỗi tienDo');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900), 'tienDo', jsonb_build_object('beId', tests.u(101), 'cauHinh', 1))) ->> 'ok', 'true', 'tienDo đúng beId được nhận');
reset role;
select is((select count(*)::int from public.tien_do_may where be_id = tests.u(102)), 0, 'A không ghi được tien_do_may cho bé B');
select is((select count(*)::int from public.tien_do_may where be_id = tests.u(101)), 1, 'tien_do_may của A có 1 dòng');

-- ================================================================ lay_thay_doi
select tests.nguoi(tests.u(1));
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', null, 'mayId', tests.u(901))) ->> 'ok', 'true', 'lay_thay_doi: A kéo dữ liệu bé mình');
select is(jsonb_array_length(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(901))) -> 'luotHoc'), 3, 'lay_thay_doi: đủ 3 lượt học của bé A (T1-01, T1-03 x2)');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(901))) -> 'luotHoc' -> 0 ->> 'ketThuc', '2026-12-10T01:10:00.000Z', 'giờ trả về dạng ISO UTC có .000Z');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(901))) -> 'traLoi' -> 0 ->> 'ngay', '2026-12-10', 'ngày trả về dạng YYYY-MM-DD');
select is(jsonb_array_length(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(901))) -> 'tienDoMay'), 1, 'tienDoMay: thấy bản chụp của máy 900 khi hỏi từ máy 901');
select is(jsonb_array_length(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(900))) -> 'tienDoMay'), 0, 'tienDoMay: không trả lại bản chụp của chính máy hỏi');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(102), 'conTro', null, 'mayId', tests.u(900))),
          public.lay_thay_doi(jsonb_build_object('beId', tests.u(778), 'conTro', null, 'mayId', tests.u(900))),
          'lay_thay_doi: bé nhà khác và bé không tồn tại cho cùng một kết quả');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(102), 'conTro', null, 'mayId', tests.u(900))) -> 'loi' ->> 'ma', 'KHONG_CO_QUYEN', 'lay_thay_doi: bé nhà khác -> KHONG_CO_QUYEN');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', -1, 'mayId', tests.u(900))) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'conTro âm');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 'abc', 'mayId', tests.u(900))) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'conTro là chuỗi');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 99999999999999999999, 'mayId', tests.u(900))) ->> 'ok', 'false', 'conTro quá lớn: trả lỗi đúng dạng chứ không ném lỗi SQL');
select is(public.lay_thay_doi('[]'::jsonb) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'lay_thay_doi: goi là mảng');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900))) ->> 'ok', 'true', 'lay_thay_doi: bỏ conTro là kéo từ đầu');
select is((select (public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro',
    (public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(901))) ->> 'conTroMoi')::bigint, 'mayId', tests.u(901))) -> 'traLoi')::text), '[]', 'kéo tiếp từ conTroMoi: không còn gì (không lặp lại)');

-- phân trang: thêm cho A đủ trên 500 dòng rồi kéo hết, không sót, không lặp
select public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
  'traLoi', (select jsonb_agg(tests.tl(tests.u(7000 + g), tests.u(1001), 'T1-04', 1, true)) from generate_series(1, 200) g)));
select public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(101), 'mayId', tests.u(900),
  'traLoi', (select jsonb_agg(tests.tl(tests.u(8000 + g), tests.u(1001), 'T1-04', 1, true)) from generate_series(1, 200) g)));
reset role;
select is((select count(*)::int from public.tra_loi where be_id = tests.u(101)), 604, 'A có 604 câu trả lời trên máy chủ (2 + 200 + 2 + 400)');
select tests.nguoi(tests.u(1));
create temp table keo (id uuid, loai text);
grant all on keo to authenticated;
do $$
declare ct bigint := 0; r jsonb; vong int := 0; con boolean := true;
begin
  while con and vong < 20 loop
    r := public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', ct, 'mayId', tests.u(901)));
    insert into keo select (x ->> 'id')::uuid, 'tl' from jsonb_array_elements(r -> 'traLoi') x;
    insert into keo select (x ->> 'id')::uuid, 'luot' from jsonb_array_elements(r -> 'luotHoc') x;
    if jsonb_array_length(r -> 'traLoi') + jsonb_array_length(r -> 'luotHoc') > 500 then raise exception 'một lần trả quá 500 dòng'; end if;
    ct := (r ->> 'conTroMoi')::bigint; con := (r ->> 'conCon')::boolean; vong := vong + 1;
  end loop;
end $$;
select is((select count(*)::int from keo where loai = 'tl'), 604, 'phân trang: kéo đủ 604 câu trả lời');
select is((select count(distinct id)::int from keo), (select count(*)::int from keo), 'phân trang: không dòng nào bị lặp');
select is((select count(*)::int from keo where loai = 'luot'), 3, 'phân trang: kéo đủ 3 lượt học');

-- ================================================================ bao_cao_be
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(102), 'tuNgay', '2026-12-01', 'denNgay', '2026-12-31', 'muiGio', 'Asia/Ho_Chi_Minh')),
          public.bao_cao_be(jsonb_build_object('beId', tests.u(779), 'tuNgay', '2026-12-01', 'denNgay', '2026-12-31', 'muiGio', 'Asia/Ho_Chi_Minh')),
          'bao_cao: bé nhà khác và bé không tồn tại cho cùng một kết quả');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(102), 'tuNgay', '2026-12-01', 'denNgay', '2026-12-31', 'muiGio', 'Asia/Ho_Chi_Minh')) -> 'loi' ->> 'ma', 'KHONG_CO_QUYEN', 'bao_cao: bé nhà khác -> KHONG_CO_QUYEN');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'Asia/Ho_Chi_Minh')) ->> 'soCau', '604', 'bao_cao: soCau đếm câu lần thử đầu (lan_thu = 1)');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'Asia/Ho_Chi_Minh')) ->> 'soDung', '602', 'bao_cao: soDung đếm câu đúng ở lần thử đầu');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'Asia/Ho_Chi_Minh')) ->> 'gioHoc', '3020', 'bao_cao: gioHoc là tổng giây của mọi câu');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-09', 'denNgay', '2026-12-09', 'muiGio', 'America/Los_Angeles')) ->> 'soCau', '604', 'bao_cao: ngày 09 theo giờ Los_Angeles chứa các câu 01:01 UTC ngày 10');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'America/Los_Angeles')) ->> 'soCau', '0', 'bao_cao: ngày 10 theo giờ Los_Angeles không có câu nào');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-11', 'denNgay', '2026-12-31', 'muiGio', 'UTC')) ->> 'soCau', '0', 'bao_cao: khoảng ngày sau đó rỗng');
select is(tests.ma_bao_cao(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'Khong/Co_That')), 'DU_LIEU_SAI', 'bao_cao: múi giờ không có thật (không được ném lỗi SQL thô)');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', '''; drop table public.be; --')) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'bao_cao: múi giờ chứa mã SQL chỉ bị từ chối');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-09', 'muiGio', 'UTC')) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'bao_cao: đến ngày trước từ ngày');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2024-01-01', 'denNgay', '2024-12-31', 'muiGio', 'UTC')) ->> 'ok', 'true', 'bao_cao: đúng 366 ngày (2024 nhuận, gồm cả hai đầu) được nhận');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2024-01-01', 'denNgay', '2025-01-01', 'muiGio', 'UTC')) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'bao_cao: 367 ngày (gồm cả hai đầu) phải bị từ chối');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2024-01-01', 'denNgay', '2026-12-31', 'muiGio', 'UTC')) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'bao_cao: nhiều năm bị từ chối');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', 'hôm qua', 'denNgay', '2026-12-10', 'muiGio', 'UTC')) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'bao_cao: ngày không đọc được');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10')) -> 'loi' ->> 'ma', 'DU_LIEU_SAI', 'bao_cao: thiếu múi giờ');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'UTC')) -> 'baiVung', '[]'::jsonb, 'bao_cao: chưa bài nào vững');
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(101), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'UTC')) -> 'baiCanLuyen' @> '"T1-01"'::jsonb, true, 'bao_cao: bài chưa vững có lịch ôn đã tới hạn (T1-01 ôn 11/12) nằm trong baiCanLuyen');

-- ================================================================ Giới hạn tần suất
select tests.nguoi(tests.u(5));
do $$ begin for i in 1..60 loop perform public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(105), 'mayId', tests.u(905))); end loop; end $$;
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(105), 'mayId', tests.u(905))) -> 'loi' ->> 'ma', 'QUA_NHIEU', 'dong_bo: lần thứ 61 trong một phút -> QUA_NHIEU');
select is(public.dong_bo_hoc_tap(jsonb_build_object('beId', tests.u(105), 'mayId', tests.u(905))) -> 'loi' -> 'thuLai', 'true'::jsonb, 'QUA_NHIEU có thuLai = true');
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(105), 'conTro', null, 'mayId', tests.u(905))) ->> 'ok', 'true', 'bộ đếm của lay_thay_doi tách riêng bộ đếm dong_bo');
do $$ begin for i in 1..30 loop perform public.bao_cao_be(jsonb_build_object('beId', tests.u(105), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'UTC')); end loop; end $$;
select is(public.bao_cao_be(jsonb_build_object('beId', tests.u(105), 'tuNgay', '2026-12-10', 'denNgay', '2026-12-10', 'muiGio', 'UTC')) -> 'loi' ->> 'ma', 'QUA_NHIEU', 'bao_cao: lần thứ 31 trong một phút -> QUA_NHIEU');
do $$ begin for i in 1..120 loop perform public.lay_thay_doi(jsonb_build_object('beId', tests.u(105), 'conTro', null, 'mayId', tests.u(905))); end loop; end $$;
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(105), 'conTro', null, 'mayId', tests.u(905))) -> 'loi' ->> 'ma', 'QUA_NHIEU', 'lay_thay_doi: vượt 120 lần/phút -> QUA_NHIEU');
select tests.nguoi(tests.u(1));
select is(public.lay_thay_doi(jsonb_build_object('beId', tests.u(101), 'conTro', 0, 'mayId', tests.u(901))) ->> 'ok', 'true', 'bộ đếm là theo người dùng: R vượt hạn mức không làm A bị chặn');
reset role;
select cmp_ok((select so_lan from public.gioi_han where user_id = tests.u(5) and khoa = 'dong_bo'), '>=', 61, 'bộ đếm không bị quay lui khi trả QUA_NHIEU (lưu lại sau lỗi)');
select is((select count(*)::int from public.gioi_han where user_id = tests.u(2) and khoa = 'dong_bo'), 1, 'mỗi người dùng một dòng đếm riêng');

select * from finish();
rollback;
