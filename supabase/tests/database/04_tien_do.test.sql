-- Quy tắc "Vững" và lịch ôn của tinh_lai_tien_do (C7): vững khi đạt 8/10 ở hai lượt thuộc hai NGÀY khác nhau;
-- ôn sau 1, 3, 7, 14 ngày theo chuỗi ngày đạt liên tiếp; sai thì quay về 1 ngày.
-- Kỳ vọng viết theo tài liệu, không sao chép từ code.
begin;
-- Cô lập khỏi dữ liệu có sẵn trong máy (chạy trong giao dịch, cuối file rollback nên không mất gì)
delete from auth.users;
create extension if not exists pgtap with schema extensions;
select plan(22);

create function pg_temp.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Thêm một lượt vào ngày p_ngay (giờ trưa Hà Nội) có kèm 1 câu trả lời mang ngày đó
create function pg_temp.luot(p_be uuid, p_bai text, p_ngay date, p_cau int, p_dung int, p_co_cau boolean default true) returns void language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung)
  values (v_id, p_be, p_bai, (p_ngay + time '04:50') at time zone 'UTC', (p_ngay + time '05:00') at time zone 'UTC', p_cau, p_dung);
  if p_co_cau then
    insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay)
    values (gen_random_uuid(), p_be, v_id, p_bai, 'm', 1, 1, '1', true, 1, (p_ngay + time '04:55') at time zone 'UTC', p_ngay, 5);
  end if;
end $$;

insert into auth.users (id, email) values (pg_temp.u(1), 'a@thu.local');
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) select pg_temp.u(101), id, 'be', 'meo', 3 from public.gia_dinh;

-- B1: một ngày đạt 8/10
select pg_temp.luot(pg_temp.u(101), 'B1', '2026-12-01', 10, 8);
-- B2: hai lượt đạt trong CÙNG một ngày: chưa vững
select pg_temp.luot(pg_temp.u(101), 'B2', '2026-12-01', 10, 9);
select pg_temp.luot(pg_temp.u(101), 'B2', '2026-12-01', 10, 10);
-- B3: hai ngày khác nhau đều đạt: vững, chuỗi 2 -> ôn sau 3 ngày
select pg_temp.luot(pg_temp.u(101), 'B3', '2026-12-01', 10, 8);
select pg_temp.luot(pg_temp.u(101), 'B3', '2026-12-02', 10, 9);
-- B4: ngày 1 trượt (7/10), ngày 2 đạt: còn đang luyện, chuỗi 1 -> ôn sau 1 ngày
select pg_temp.luot(pg_temp.u(101), 'B4', '2026-12-01', 10, 7);
select pg_temp.luot(pg_temp.u(101), 'B4', '2026-12-02', 10, 10);
-- B5: ba ngày liên tiếp đạt: vững, ôn sau 7 ngày
select pg_temp.luot(pg_temp.u(101), 'B5', '2026-12-01', 10, 8);
select pg_temp.luot(pg_temp.u(101), 'B5', '2026-12-02', 10, 8);
select pg_temp.luot(pg_temp.u(101), 'B5', '2026-12-03', 10, 8);
-- B6: bốn ngày liên tiếp đạt: ôn sau 14 ngày; B6b: sáu ngày vẫn 14
select pg_temp.luot(pg_temp.u(101), 'B6', d::date, 10, 9) from generate_series('2026-12-01'::date, '2026-12-04'::date, '1 day') d;
select pg_temp.luot(pg_temp.u(101), 'B6B', d::date, 10, 9) from generate_series('2026-12-01'::date, '2026-12-06'::date, '1 day') d;
-- B7: đạt 3 ngày rồi SAI ngày thứ 4: vẫn vững (đã từng đạt hai ngày), ôn lại sau 1 ngày
select pg_temp.luot(pg_temp.u(101), 'B7', d::date, 10, 9) from generate_series('2026-12-01'::date, '2026-12-03'::date, '1 day') d;
select pg_temp.luot(pg_temp.u(101), 'B7', '2026-12-04', 10, 3);
-- B8: ngày đạt 1, ngày 2 sai, ngày 3 đạt: vững (hai ngày đạt), chuỗi bị cắt nên ôn sau 1 ngày
select pg_temp.luot(pg_temp.u(101), 'B8', '2026-12-01', 10, 9);
select pg_temp.luot(pg_temp.u(101), 'B8', '2026-12-02', 10, 2);
select pg_temp.luot(pg_temp.u(101), 'B8', '2026-12-03', 10, 9);
-- B9: trong cùng một ngày có lượt trượt rồi lượt đạt: ngày đó tính là đạt
select pg_temp.luot(pg_temp.u(101), 'B9', '2026-12-01', 10, 5);
select pg_temp.luot(pg_temp.u(101), 'B9', '2026-12-01', 10, 8);
-- B10: tỉ lệ 4/5 = 80% đạt; B11: 7/10 không đạt; B12: 0 câu không đạt
select pg_temp.luot(pg_temp.u(101), 'B10', '2026-12-01', 5, 4);
select pg_temp.luot(pg_temp.u(101), 'B11', '2026-12-01', 10, 7);
select pg_temp.luot(pg_temp.u(101), 'B12', '2026-12-01', 0, 0);
-- B13: không có câu trả lời, ngày tính theo giờ Việt Nam của ket_thuc. 16:59:59Z = 23:59:59 ngày 01; 17:00:00Z = 00:00 ngày 02
insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung) values
  (gen_random_uuid(), pg_temp.u(101), 'B13', '2026-12-01 16:00+00', '2026-12-01 16:59:59+00', 10, 9),
  (gen_random_uuid(), pg_temp.u(101), 'B13', '2026-12-01 17:00+00', '2026-12-01 17:00:00+00', 10, 9);
-- B14: ngày của lượt lấy theo câu trả lời (lịch máy bé), không theo giờ UTC: ket_thuc 20:00Z ngày 01 nhưng câu ghi ngày 01
--      (máy ở múi giờ UTC-5 đang là 15:00 ngày 01; theo giờ Hà Nội đã là ngày 02)
do $$ declare v uuid := gen_random_uuid(); begin
  insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung) values (v, pg_temp.u(101), 'B14', '2026-12-01 19:50+00', '2026-12-01 20:00+00', 10, 9);
  insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay)
    values (gen_random_uuid(), pg_temp.u(101), v, 'B14', 'm', 1, 1, '1', true, 1, '2026-12-01 19:55+00', '2026-12-01', 5);
end $$;
-- B15: câu trả lời không có lượt học (bé bỏ dở): bài đang luyện, chưa có lịch ôn
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, luc, ngay, giay)
  values (gen_random_uuid(), pg_temp.u(101), gen_random_uuid(), 'B15', 'm', 1, 1, '1', false, 1, '2026-12-01 05:00+00', '2026-12-01', 5);

select public.tinh_lai_tien_do(pg_temp.u(101));

create function pg_temp.tt(p text) returns text language sql as $$
  select coalesce((select trang_thai || ' ' || coalesce(on_lai::text, 'khong') from public.tien_do where be_id = pg_temp.u(101) and ma_bai = p), 'khong-co-dong') $$;

select is(pg_temp.tt('B1'),  'dang-luyen 2026-12-02', 'một ngày đạt: đang luyện, ôn sau 1 ngày');
select is(pg_temp.tt('B2'),  'dang-luyen 2026-12-02', 'hai lượt đạt cùng một ngày: CHƯA vững');
select is(pg_temp.tt('B3'),  'vung 2026-12-05',       'đạt ở hai ngày: vững, chuỗi 2 nên ôn sau 3 ngày (02 + 3)');
select is(pg_temp.tt('B4'),  'dang-luyen 2026-12-03', 'ngày 1 trượt, ngày 2 đạt: còn đang luyện, ôn sau 1 ngày');
select is(pg_temp.tt('B5'),  'vung 2026-12-10',       'ba ngày liên tiếp: ôn sau 7 ngày (03 + 7)');
select is(pg_temp.tt('B6'),  'vung 2026-12-18',       'bốn ngày liên tiếp: ôn sau 14 ngày (04 + 14)');
select is(pg_temp.tt('B6B'), 'vung 2026-12-20',       'sáu ngày liên tiếp: vẫn 14 ngày (06 + 14)');
select is(pg_temp.tt('B7'),  'vung 2026-12-05',       'đang vững mà sai: giữ trạng thái vững, ôn lại sau 1 ngày (04 + 1)');
select is(pg_temp.tt('B8'),  'vung 2026-12-04',       'đạt, trượt, đạt: vững (hai ngày đạt), chuỗi bị cắt nên ôn sau 1 ngày (03 + 1)');
select is(pg_temp.tt('B9'),  'dang-luyen 2026-12-02', 'một ngày có lượt trượt rồi lượt đạt: ngày đó đạt, mới một ngày nên đang luyện');
select is(pg_temp.tt('B10'), 'dang-luyen 2026-12-02', '4/5 = 80% tính là đạt (theo tỉ lệ), chuỗi 1 nên ôn sau 1 ngày');
select is(pg_temp.tt('B11'), 'dang-luyen 2026-12-02', '7/10 không đạt: chuỗi 0, ôn sau 1 ngày');
select is(pg_temp.tt('B12'), 'dang-luyen 2026-12-02', '0 câu không bao giờ tính là đạt');
-- B13: hai lượt cùng "ngày dương lịch UTC" nhưng khác ngày Việt Nam: tính là hai ngày đạt khác nhau => vững
select is(pg_temp.tt('B13'), 'vung 2026-12-05',       'không có câu trả lời: ngày theo giờ Hà Nội của ket_thuc; 23:59:59 và 00:00:00 là hai ngày khác nhau => vững, chuỗi 2 (02 + 3)');
select is(pg_temp.tt('B14'), 'dang-luyen 2026-12-02', 'ngày của lượt lấy theo lịch máy bé ghi trong câu trả lời (ngày 01), không theo giờ UTC hay Hà Nội');
select is(pg_temp.tt('B15'), 'dang-luyen khong',      'chỉ có câu trả lời, chưa có lượt: đang luyện, chưa có lịch ôn');

-- Tính lại hai lần cho cùng kết quả (idempotent), và tính lại một bài không đụng bài khác
create temp table truoc as select ma_bai, trang_thai, on_lai from public.tien_do;
select public.tinh_lai_tien_do(pg_temp.u(101));
select is((select count(*)::int from public.tien_do t join truoc x using (ma_bai) where t.trang_thai = x.trang_thai and t.on_lai is not distinct from x.on_lai), (select count(*)::int from truoc), 'tính lại lần hai cho cùng kết quả');
select is((select count(*)::int from public.tien_do), 16, 'có đúng 16 bài có dòng tiến độ (B1..B15 và B6B)');
select public.tinh_lai_tien_do(pg_temp.u(101), array['B1']);
select is(pg_temp.tt('B3'), 'vung 2026-12-05', 'tính lại riêng B1 không đụng B3');

-- Xoá hết dữ liệu của một bài: dòng tiến độ của bài đó biến mất, bài khác còn
delete from public.tra_loi where ma_bai = 'B15';
select public.tinh_lai_tien_do(pg_temp.u(101), array['B15']);
select is(pg_temp.tt('B15'), 'khong-co-dong', 'bài không còn dữ liệu: bỏ dòng tiến độ (quay về Mới)');
-- Dữ liệu bé khác không bị lẫn: thêm bé thứ hai cùng mã bài, kết quả của bé 1 không đổi
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) select pg_temp.u(102), id, 'be2', 'meo', 3 from public.gia_dinh;
select pg_temp.luot(pg_temp.u(102), 'B1', '2026-12-09', 10, 10);
select pg_temp.luot(pg_temp.u(102), 'B1', '2026-12-10', 10, 10);
select public.tinh_lai_tien_do(pg_temp.u(102));
select is((select trang_thai || ' ' || on_lai from public.tien_do where be_id = pg_temp.u(102) and ma_bai = 'B1'), 'vung 2026-12-13', 'bé 2: vững ở B1 độc lập với bé 1');
select is(pg_temp.tt('B1'), 'dang-luyen 2026-12-02', 'bé 1 vẫn chưa vững ở B1 (không lẫn dữ liệu giữa hai bé)');

select * from finish();
rollback;
