-- Quản trị thêm (24/12/2026): khoá, xoá tài khoản, sửa ghi chú, chi tiết một nhà, hoàn tiền, sửa gói, thông báo cho phụ huynh, nhật ký, tổng quan.
-- Mọi việc quản trị: chỉ vai trò quan-tri đã qua hai lớp (kiem_quan_tri). Mọi thay đổi ghi nhật ký; việc chỉ xem thì không, trừ xem chi tiết một nhà.
-- Hợp đồng: src/luu-tru/thanh-toan.ts. Kiểm: supabase/tests/database/09_quan_tri_them.test.sql và scripts/thu-edge-chang-6.mjs.

-- ---------------------------------------------------------------------------------------------
-- Khoá tài khoản. Nguồn duy nhất là auth.users.banned_until (Edge quan-tri-tai-khoan đặt bằng API quản trị của Auth):
-- Auth không cho đăng nhập hay làm mới phiên. Token truy cập cũ còn chữ ký hợp lệ tới một giờ, nên cơ sở dữ liệu tự chặn thêm ở hai chỗ:
--   1. chính sách đọc gia_dinh: mọi chính sách khác (bé, lượt học, đồng ý, đơn, gói, VIP, bài trả phí) đều tra nhà qua bảng này;
--   2. ap_gioi_han: mọi RPC và Edge Function của phụ huynh đều gọi trước, null nghĩa là HET_PHIEN.
-- ---------------------------------------------------------------------------------------------
-- SECURITY DEFINER vì auth.users không mở cho người dùng. Không nhận tham số, chỉ nói về chính người gọi.
create function public.bi_khoa() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from auth.users u where u.id = (select auth.uid()) and u.banned_until > now())
$$;
revoke execute on function public.bi_khoa() from public, anon;
grant execute on function public.bi_khoa() to authenticated;

alter policy gia_dinh_doc on public.gia_dinh
  using (chu_id = (select auth.uid()) and not (select public.bi_khoa()));

create or replace function public.ap_gioi_han(p_khoa text) returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_toi_da integer;
  v_giay integer;
  v_so integer;
begin
  if v_uid is null or public.bi_khoa() then
    return null;
  end if;
  case p_khoa
    when 'dong_bo' then v_toi_da := 60; v_giay := 60;
    when 'lay_thay_doi' then v_toi_da := 120; v_giay := 60;
    when 'bao_cao' then v_toi_da := 30; v_giay := 60;
    when 'xuat' then v_toi_da := 5; v_giay := 600;
    when 'xoa' then v_toi_da := 5; v_giay := 600;
    when 'tao_don' then v_toi_da := 10; v_giay := 600;
    when 'xem_don' then v_toi_da := 120; v_giay := 60;
    when 'quan_tri' then v_toi_da := 60; v_giay := 60;
    else
      return false;
  end case;
  begin
    insert into public.gioi_han as g (user_id, khoa, cua_so, so_lan)
    values (v_uid, p_khoa, now(), 1)
    on conflict (user_id, khoa) do update
      set so_lan = case when g.cua_so < now() - make_interval(secs => v_giay) then 1 else g.so_lan + 1 end,
          cua_so = case when g.cua_so < now() - make_interval(secs => v_giay) then now() else g.cua_so end
    returning g.so_lan into v_so;
  exception when foreign_key_violation then
    return null;
  end;
  return v_so <= v_toi_da;
end
$$;

-- Mã khôi phục của tài khoản đang bị khoá: không đổi mật khẩu được và không mất mã. Trả null như gõ sai mã.
create or replace function public.dung_ma_khoi_phuc(p_ten text, p_bam_cu text, p_bam_moi text) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  update public.tai_khoan_cap c set ma_bam = p_bam_moi
   where c.ten = p_ten and c.ma_bam = p_bam_cu
     and not exists (select 1 from auth.users u where u.id = c.user_id and u.banned_until > now())
   returning c.user_id into v_id;
  if v_id is not null then delete from auth.sessions where user_id = v_id; end if;
  return v_id;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Đơn hàng: giữ số ngày lúc tạo, số ngày thật sự đã cộng, và lúc hoàn tiền
-- ---------------------------------------------------------------------------------------------
alter table public.don_hang
  add column so_ngay integer,
  -- Trống khi chưa trả. Khác so_ngay khi quản trị cấp một gói để xử lý nhiều đơn chờ cùng lúc: chỉ một đơn được tính ngày.
  add column so_ngay_cong integer check (so_ngay_cong >= 0),
  add column hoan_luc timestamptz;
update public.don_hang d set so_ngay = g.so_ngay, so_ngay_cong = case when d.trang_thai = 'da-tra' then g.so_ngay end from public.goi g where g.id = d.goi_id;
alter table public.don_hang alter column so_ngay set not null;
alter table public.don_hang add constraint don_hang_so_ngay_check check (so_ngay > 0);
alter table public.don_hang add constraint don_hang_hoan_check check (hoan_luc is null or trang_thai = 'da-tra');

create or replace function public.bao_ve_don() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_goi public.goi;
begin
  if tg_op = 'INSERT' then
    select g.* into v_goi from public.goi g where g.id = new.goi_id;
    if v_goi.gia is null or v_goi.gia <= 0 or new.so_tien <> v_goi.gia then
      raise exception 'SAI_SO_TIEN' using errcode = 'PT400', detail = 'Số tiền phải bằng giá gói.';
    end if;
    if new.trang_thai <> 'cho-tra' or new.goi_het_han_luc is not null or new.so_ngay_cong is not null or new.hoan_luc is not null then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Đơn mới phải ở trạng thái chờ trả.';
    end if;
    new.so_ngay := v_goi.so_ngay;
    return new;
  end if;
  if new.id is distinct from old.id or new.ma_don is distinct from old.ma_don
     or new.gia_dinh_id is distinct from old.gia_dinh_id or new.goi_id is distinct from old.goi_id
     or new.so_tien is distinct from old.so_tien or new.khoa_chong_lap is distinct from old.khoa_chong_lap
     or new.so_ngay is distinct from old.so_ngay
     or new.tao_luc is distinct from old.tao_luc or new.het_han_thanh_toan_luc is distinct from old.het_han_thanh_toan_luc then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không đổi được thông tin gốc của đơn.';
  end if;
  if (old.hoan_luc is not null and new.hoan_luc is distinct from old.hoan_luc)
     or (old.so_ngay_cong is not null and new.so_ngay_cong is distinct from old.so_ngay_cong) then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không đổi được số ngày đã cộng hay lần hoàn tiền của đơn.';
  end if;
  if new.trang_thai is distinct from old.trang_thai and not (
       (old.trang_thai = 'cho-tra' and new.trang_thai in ('da-tra', 'het-han', 'cho-kiem-tra'))
    or (old.trang_thai = 'het-han' and new.trang_thai in ('da-tra', 'cho-kiem-tra'))
    or (old.trang_thai = 'cho-kiem-tra' and new.trang_thai = 'da-tra')) then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không chuyển được trạng thái đơn như vậy.';
  end if;
  if new.trang_thai = 'da-tra' and new.so_ngay_cong is null then new.so_ngay_cong := new.so_ngay; end if;
  return new;
end
$$;

create or replace function public.don_json(d public.don_hang, p_ten text) returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', d.id,
    'goiId', d.goi_id,
    'tenGoi', p_ten,
    'soTien', d.so_tien,
    'trangThai', case when d.trang_thai = 'cho-tra' and d.het_han_thanh_toan_luc < now() then 'het-han' else d.trang_thai end,
    'taoLuc', public.gio_iso(d.tao_luc),
    'hetHanThanhToanLuc', public.gio_iso(d.het_han_thanh_toan_luc),
    'goiHetHanLuc', public.gio_iso(d.goi_het_han_luc),
    'hoanLuc', public.gio_iso(d.hoan_luc)))
$$;

-- Như bản trước, chỉ khác: cộng số ngày ghi trong đơn, không đọc lại bảng goi (gói có thể đã đổi hoặc ngừng bán).
-- Đơn đã hoàn vẫn là da-tra: báo lại cùng giao dịch là trung-lap, giao dịch khác là cho-kiem-tra, không lần nào mở lại gói.
create or replace function public.xu_ly_thong_bao_cong(p_ma_giao_dich text, p_ma_don text, p_so_tien bigint) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_don public.don_hang;
  v_dong integer;
  v_ket text;
  v_ly text;
  v_het timestamptz;
begin
  if p_ma_giao_dich is null or p_ma_giao_dich !~ '^[A-Za-z0-9_.:-]{1,64}$'
     or p_ma_don is null or char_length(p_ma_don) > 40 or p_so_tien is null or p_so_tien < 0 then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400';
  end if;

  select d.* into v_don from public.don_hang d where d.ma_don = p_ma_don for update;

  insert into public.giao_dich (ma_giao_dich, don_id, ma_don_nhan, so_tien, ket_qua)
  values (p_ma_giao_dich, v_don.id, p_ma_don, p_so_tien, 'cho-kiem-tra')
  on conflict (ma_giao_dich) do nothing;
  get diagnostics v_dong = row_count;
  if v_dong = 0 then
    return 'trung-lap';
  end if;

  if v_don.id is null then
    v_ket := 'cho-kiem-tra'; v_ly := 'Không tìm thấy mã đơn.';
  elsif v_don.trang_thai in ('da-tra', 'cho-kiem-tra') then
    v_ket := 'cho-kiem-tra'; v_ly := 'Đơn đã được trả hoặc đang chờ kiểm tra, nhận thêm một khoản.';
  elsif p_so_tien <> v_don.so_tien then
    v_ket := 'cho-kiem-tra'; v_ly := 'Số tiền nhận ' || public.tien_viet(p_so_tien) || ' khác số tiền đơn ' || public.tien_viet(v_don.so_tien) || '.';
  elsif now() > v_don.het_han_thanh_toan_luc + interval '30 minutes' then
    v_ket := 'cho-kiem-tra'; v_ly := 'Tiền đến sau khi đơn hết hạn.';
  else
    v_ket := 'da-mo-goi';
  end if;

  if v_ket = 'da-mo-goi' then
    v_het := public.cong_han_goi(v_don.gia_dinh_id, v_don.goi_id, v_don.so_ngay);
    update public.don_hang set trang_thai = 'da-tra', goi_het_han_luc = v_het where id = v_don.id;
    update public.giao_dich set ket_qua = 'da-mo-goi', da_xu_ly = true where ma_giao_dich = p_ma_giao_dich;
  else
    if v_don.id is not null and v_don.trang_thai in ('cho-tra', 'het-han') then
      update public.don_hang set trang_thai = 'cho-kiem-tra', ly_do_cho_kiem_tra = v_ly where id = v_don.id;
    end if;
    update public.giao_dich set ly_do = v_ly where ma_giao_dich = p_ma_giao_dich;
  end if;
  return v_ket;
end
$$;

-- Như bản trước, chỉ khác: nhà có đơn chờ kiểm tra của đúng gói đó thì cộng số ngày lúc tạo đơn; ngày cộng chỉ ghi vào một đơn
-- (ưu tiên đơn đúng gói, rồi đơn mới nhất) để hoàn tiền không trừ nhiều hơn số ngày đã cấp. Khoá đơn trước quyen_dung, cùng thứ tự với xu_ly_thong_bao_cong.
create or replace function public.quan_tri_cap_goi(p_nguoi uuid, p_gia_dinh uuid, p_goi uuid, p_ly_do text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_goi public.goi;
  v_cho public.don_hang;
  v_het timestamptz;
  v_ly text := btrim(coalesce(p_ly_do, ''));
  v_ngay integer;
  v_don integer;
begin
  if p_nguoi is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  if public.vai_tro_cua(p_nguoi) is distinct from 'quan-tri' then
    if public.vai_tro_cua(p_nguoi) is not null then
      perform public.ghi_nhat_ky(p_nguoi, 'cap-goi-bi-tu-choi', coalesce(p_gia_dinh::text, ''), '{}'::jsonb);
    end if;
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  if char_length(v_ly) < 5 or char_length(v_ly) > 500 then
    return public.loi_api('DU_LIEU_SAI', 'Cần ghi lý do cấp gói (5 đến 500 ký tự).', false);
  end if;
  select g.* into v_goi from public.goi g where g.id = p_goi and g.dang_ban and g.gia > 0;
  if not found or not exists (select 1 from public.gia_dinh gd where gd.id = p_gia_dinh) then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;

  perform 1 from public.don_hang d where d.gia_dinh_id = p_gia_dinh order by d.id for update;
  select d.* into v_cho from public.don_hang d where d.gia_dinh_id = p_gia_dinh and d.trang_thai = 'cho-kiem-tra'
   order by (d.goi_id = p_goi) desc, d.tao_luc desc, d.id limit 1;
  v_ngay := case when v_cho.goi_id = p_goi then v_cho.so_ngay else v_goi.so_ngay end;
  v_het := public.cong_han_goi(p_gia_dinh, p_goi, v_ngay);
  update public.giao_dich t set da_xu_ly = true
   where not t.da_xu_ly and t.don_id in (select d.id from public.don_hang d where d.gia_dinh_id = p_gia_dinh);
  update public.don_hang d set trang_thai = 'da-tra', goi_het_han_luc = v_het, so_ngay_cong = case when d.id = v_cho.id then v_ngay else 0 end
   where d.gia_dinh_id = p_gia_dinh and d.trang_thai = 'cho-kiem-tra';
  get diagnostics v_don = row_count;

  perform public.ghi_nhat_ky(p_nguoi, 'cap-goi', p_gia_dinh::text,
    jsonb_build_object('goiMa', v_goi.ma, 'lyDo', v_ly, 'hetHanLuc', public.gio_iso(v_het), 'soDonXuLy', v_don));
  return jsonb_build_object('ok', true, 'hetHanLuc', public.gio_iso(v_het));
end
$$;

-- quan_tri_hoan_tien (RPC): đánh dấu đã trả lại tiền cho một đơn da-tra và lấy lại số ngày của đơn. Không chuyển tiền.
-- SECURITY DEFINER vì don_hang, quyen_dung không ghi được từ trình duyệt.
-- Phần của đơn là khoảng [hạn gói sau khi trả − số ngày đã cộng, hạn gói sau khi trả]. Chỉ trừ phần chưa dùng tới của khoảng đó: ngày đơn này
-- đã dùng rồi mà trừ tiếp thì lấy nhầm vào ngày thưởng hay đơn khác xếp sau. Các đơn xếp sau được dời lên đúng bằng phần đã trừ, để lần hoàn sau tính vẫn đúng.
create function public.quan_tri_hoan_tien(p_don uuid, p_ly_do text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_ly text := btrim(coalesce(p_ly_do, ''));
  v_gd uuid;
  v_don public.don_hang;
  v_het timestamptz;
  v_tru interval;
begin
  if v_loi is not null then return v_loi; end if;
  if char_length(v_ly) not between 5 and 500 then return public.loi_api('DU_LIEU_SAI', 'Cần ghi lý do (5 đến 500 ký tự).', false); end if;
  select d.gia_dinh_id into v_gd from public.don_hang d where d.id = p_don;
  perform 1 from public.don_hang d where d.gia_dinh_id = v_gd order by d.id for update;
  select d.* into v_don from public.don_hang d where d.id = p_don;
  if v_don.id is null or v_don.trang_thai <> 'da-tra' then return public.loi_api('DU_LIEU_SAI', 'Chỉ hoàn được đơn đã thanh toán.', false); end if;
  select q.het_han_luc into v_het from public.quyen_dung q where q.gia_dinh_id = v_gd for update;
  if v_don.hoan_luc is null then
    v_tru := greatest(interval '0', v_don.goi_het_han_luc - greatest(now(), v_don.goi_het_han_luc - make_interval(days => v_don.so_ngay_cong)));
    if v_het > now() and v_tru > interval '0' then
      update public.quyen_dung q set het_han_luc = greatest(now(), q.het_han_luc - v_tru), cap_nhat = now()
       where q.gia_dinh_id = v_gd returning q.het_han_luc into v_het;
      update public.don_hang d set goi_het_han_luc = d.goi_het_han_luc - v_tru
       where d.gia_dinh_id = v_gd and d.trang_thai = 'da-tra' and d.hoan_luc is null and d.goi_het_han_luc > v_don.goi_het_han_luc;
    end if;
    update public.don_hang set hoan_luc = now() where id = p_don;
    perform public.ghi_nhat_ky(auth.uid(), 'hoan-tien', v_don.ma_don, jsonb_build_object('giaDinhId', v_gd, 'soTien', v_don.so_tien,
      'soNgayTru', round((extract(epoch from v_tru) / 86400)::numeric, 1), 'lyDo', v_ly));
  end if;
  return jsonb_strip_nulls(jsonb_build_object('ok', true, 'hetHanLuc', case when v_het > now() then public.gio_iso(v_het) end));
end
$$;

-- khoan_thu (nội bộ): tiền đã nhận và đã mở gói, dùng chung cho báo cáo và tổng quan. Đơn đã hoàn thì bỏ khoản đã trả cho đơn đó;
-- khoản chuyển thừa sau (đơn đã có một khoản mở gói) là tiền khác nên vẫn tính.
create function public.khoan_thu() returns table (so_tien bigint, luc timestamptz)
language sql stable
set search_path = ''
as $$
  select g.so_tien, g.luc from public.giao_dich g left join public.don_hang d on d.id = g.don_id
  where (g.ket_qua = 'da-mo-goi' or (g.da_xu_ly and d.trang_thai = 'da-tra'))
    and not (d.hoan_luc is not null and (g.ket_qua = 'da-mo-goi'
             or not exists (select 1 from public.giao_dich k where k.don_id = d.id and k.ket_qua = 'da-mo-goi')))
$$;

create or replace function public.quan_tri_bao_cao() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_tu timestamptz := (v_nay - 29)::timestamp at time zone 'Asia/Ho_Chi_Minh';
  v_ra jsonb;
begin
  if v_loi is not null then return v_loi; end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-bao-cao', '', '{}'::jsonb);
  with
  thu as (select k.so_tien, to_char(k.luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') as thang from public.khoan_thu() k),
  luot as (select l.be_id, l.ma_bai, l.so_cau, l.so_dung, l.ket_thuc, (l.ket_thuc at time zone 'Asia/Ho_Chi_Minh')::date as ngay
           from public.luot_hoc l where l.ket_thuc >= v_tu and l.ket_thuc < (v_nay + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'),
  hoc as (select distinct t.be_id, t.ngay from public.tra_loi t where t.ngay between v_nay - 29 and v_nay),
  bai as (select ma_bai, count(*)::int as luot, sum(so_cau)::int as cau, sum(so_dung)::int as dung from luot group by ma_bai)
  select jsonb_build_object('ok', true,
    'soNha', (select count(*) from public.gia_dinh g where not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'nhaMoi', (select count(*) from public.gia_dinh g where g.tao_luc >= v_tu and not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'beTheoLop', (select jsonb_agg(jsonb_build_object('lop', k, 'so', (select count(*) from public.be b where b.lop = k),
        'dangHoc', (select count(distinct h.be_id) from hoc h join public.be b on b.id = h.be_id where b.lop = k and h.ngay > v_nay - 7)) order by k) from generate_series(1, 5) k),
    'theoNgay', (select jsonb_agg(jsonb_build_object('ngay', to_char(d, 'YYYY-MM-DD'), 'be', (select count(*) from hoc where ngay = d::date),
        'luot', (select count(*) from luot where ngay = d::date)) order by d) from generate_series(v_nay - 29, v_nay, interval '1 day') d),
    'baiNhieu', coalesce((select jsonb_agg(jsonb_build_object('ma', x.ma_bai, 'luot', x.luot, 'dung', x.dung, 'cau', x.cau) order by x.luot desc, x.ma_bai) from (select * from bai order by luot desc, ma_bai limit 5) x), '[]'::jsonb),
    'baiKho', coalesce((select jsonb_agg(jsonb_build_object('ma', x.ma_bai, 'luot', x.luot, 'dung', x.dung, 'cau', x.cau) order by x.dung::numeric / x.cau, x.ma_bai)
        from (select * from bai where luot >= 5 and cau > 0 and dung < cau * 0.8 order by dung::numeric / cau, ma_bai limit 5) x), '[]'::jsonb),
    'vip', (select count(*) from public.vip),
    'conGoi', (select count(*) from public.quyen_dung where het_han_luc > now()),
    'sapHet', (select count(*) from public.quyen_dung where het_han_luc > now() and het_han_luc <= now() + interval '7 days'),
    'choXuLy', (select count(*) from public.giao_dich where ket_qua = 'cho-kiem-tra' and not da_xu_ly),
    'thu', (select jsonb_agg(jsonb_build_object('thang', to_char(t, 'YYYY-MM'),
        'tien', (select coalesce(sum(so_tien), 0) from thu where thu.thang = to_char(t, 'YYYY-MM')),
        'don', (select count(*) from thu where thu.thang = to_char(t, 'YYYY-MM'))) order by t)
        from generate_series(date_trunc('month', v_nay::timestamp) - interval '5 months', date_trunc('month', v_nay::timestamp), interval '1 month') t)
  ) into v_ra;
  return v_ra;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Tài khoản phụ huynh
-- ---------------------------------------------------------------------------------------------
alter table public.tai_khoan_cap drop constraint tai_khoan_cap_lien_he_check;
alter table public.tai_khoan_cap add constraint tai_khoan_cap_lien_he_check check (char_length(lien_he) <= 120);

-- tai_khoan_ph (nội bộ): mọi tài khoản phụ huynh ở trang quản trị, một nơi duy nhất quyết định ai có trong danh sách và j là kiểu TaiKhoanPh.
-- Không có người giữ vai trò quản trị hay giáo viên, không có email chưa xác minh.
create function public.tai_khoan_ph() returns table (id uuid, gia_dinh_id uuid, ten text, co_ten boolean, ghi_chu text, lien_he text, tao_luc timestamptz,
  dang_nhap_luc timestamptz, het_han_luc timestamptz, vip boolean, khoa boolean, j jsonb)
language sql stable
set search_path = ''
as $$
  select t.id, t.gia_dinh_id, t.ten, t.co_ten, t.ghi_chu, t.lien_he, t.tao_luc, t.dang_nhap_luc, t.het_han_luc, t.vip, t.khoa, jsonb_strip_nulls(jsonb_build_object('id', t.id, 'ten', t.ten, 'ghiChu', t.ghi_chu, 'lienHe', t.lien_he, 'giaDinhId', t.gia_dinh_id,
           'coTen', t.co_ten, 'tuDangKy', t.tu_dang_ky, 'vip', t.vip, 'khoa', t.khoa,
           'taoLuc', public.gio_iso(t.tao_luc), 'goiHetHanLuc', public.gio_iso(t.het_han_luc)))
  from (
    select u.id, g.id as gia_dinh_id, coalesce(c.ten, u.email::text, '') as ten, c.user_id is not null as co_ten, coalesce(c.ghi_chu, '') as ghi_chu,
           coalesce(c.lien_he, '') as lien_he, coalesce(c.tao_luc, u.created_at) as tao_luc, u.last_sign_in_at as dang_nhap_luc, q.het_han_luc,
           v.gia_dinh_id is not null as vip, coalesce(u.banned_until > now(), false) as khoa, coalesce(c.tu_dang_ky, true) as tu_dang_ky
    from auth.users u join public.gia_dinh g on g.chu_id = u.id
    left join public.tai_khoan_cap c on c.user_id = u.id
    left join public.quyen_dung q on q.gia_dinh_id = g.id
    left join public.vip v on v.gia_dinh_id = g.id
    where u.email_confirmed_at is not null and not exists (select 1 from public.vai_tro_quan_tri r where r.user_id = u.id)) t
$$;

-- quan_tri_ds_tai_khoan: thêm bộ lọc. goi = { tuKhoa, loc }.
create or replace function public.quan_tri_ds_tai_khoan(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_khoa text := lower(btrim(left(coalesce(goi ->> 'tuKhoa', ''), 60)));
  v_loc text := coalesce(goi ->> 'loc', 'tat-ca');
begin
  if v_loi is not null then return v_loi; end if;
  if v_loc not in ('tat-ca', 'con-goi', 'sap-het', 'het-goi', 'chua-mua', 'vip', 'khoa') then return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false); end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-tai-khoan', 'gia_dinh', '{}'::jsonb);
  return jsonb_build_object('ok', true, 'taiKhoan', coalesce((
    select jsonb_agg(x.j order by x.tao_luc desc, x.ten)
    from (select t.* from public.tai_khoan_ph() t
      where (v_khoa = '' or position(v_khoa in lower(t.ten || ' ' || t.ghi_chu || ' ' || t.lien_he)) > 0)
        and case v_loc
              when 'con-goi' then t.het_han_luc > now()
              when 'sap-het' then t.het_han_luc > now() and t.het_han_luc <= now() + interval '7 days'
              when 'het-goi' then t.het_han_luc <= now()
              when 'chua-mua' then t.het_han_luc is null and not t.vip
              when 'vip' then t.vip
              when 'khoa' then t.khoa
              else true end
      order by t.tao_luc desc, t.ten
      limit 200) x), '[]'::jsonb));
end
$$;

-- quan_tri_sua_ghi_chu (RPC): SECURITY DEFINER vì tai_khoan_cap không ghi được từ trình duyệt. Nhật ký không chép nội dung ghi chú.
create function public.quan_tri_sua_ghi_chu(p_user uuid, p_ghi_chu text, p_lien_he text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_ghi text := btrim(coalesce(p_ghi_chu, ''));
  v_lien text := btrim(coalesce(p_lien_he, ''));
  v_gd uuid;
begin
  if v_loi is not null then return v_loi; end if;
  if char_length(v_ghi) > 120 or char_length(v_lien) > 120 then return public.loi_api('DU_LIEU_SAI', 'Mỗi ô dài tối đa 120 chữ.', false); end if;
  select t.gia_dinh_id into v_gd from public.tai_khoan_ph() t where t.id = p_user and t.co_ten;
  if v_gd is null then return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tài khoản này.', false); end if;
  update public.tai_khoan_cap c set ghi_chu = v_ghi, lien_he = v_lien where c.user_id = p_user and (c.ghi_chu, c.lien_he) is distinct from (v_ghi, v_lien);
  if found then perform public.ghi_nhat_ky(auth.uid(), 'sua-ghi-chu', v_gd::text, '{}'::jsonb); end if;
  return jsonb_build_object('ok', true);
end
$$;

-- Ba hàm dưới chỉ Edge quan-tri-tai-khoan gọi bằng khoá dịch vụ, sau khi đã kiểm aal2. p_nguoi do Edge lấy từ phiên đã xác nhận; hàm tự kiểm vai trò lần nữa.
-- SECURITY DEFINER vì đọc auth.users, ghi nhật ký và xoá phiên.
-- quan_tri_xet_tai_khoan: có được khoá hay xoá tài khoản này không. Không đụng người giữ vai trò quản trị hay giáo viên, không đụng chính mình.
create function public.quan_tri_xet_tai_khoan(p_nguoi uuid, p_user uuid) returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_ten text;
  v_gd uuid;
begin
  if public.vai_tro_cua(p_nguoi) is distinct from 'quan-tri' then return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false); end if;
  if p_user = p_nguoi or public.vai_tro_cua(p_user) is not null then return public.loi_api('KHONG_CO_QUYEN', 'Không khoá hay xoá được tài khoản quản trị.', false); end if;
  select t.ten, t.gia_dinh_id into v_ten, v_gd from public.tai_khoan_ph() t where t.id = p_user;
  if v_gd is null then return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tài khoản này.', false); end if;
  return jsonb_build_object('ok', true, 'ten', v_ten, 'giaDinhId', v_gd);
end
$$;

-- quan_tri_ghi_khoa: gọi SAU khi Auth đã khoá hoặc mở. Khoá thì xoá mọi phiên (token làm mới bị xoá theo), rồi ghi nhật ký.
-- Trạng thái phải đã đúng, nếu không nhật ký sẽ nói sai. Gọi lặp thì không ghi dòng thứ hai.
create function public.quan_tri_ghi_khoa(p_nguoi uuid, p_user uuid, p_khoa boolean, p_ly_do text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_xet jsonb := public.quan_tri_xet_tai_khoan(p_nguoi, p_user);
  v_ly text := btrim(coalesce(p_ly_do, ''));
  v_viec text := case when p_khoa then 'khoa-tai-khoan' else 'mo-khoa' end;
begin
  if not (v_xet ->> 'ok')::boolean then return v_xet; end if;
  if p_khoa is null or char_length(v_ly) > 500 or (p_khoa and char_length(v_ly) < 5) then return public.loi_api('DU_LIEU_SAI', 'Cần ghi lý do (5 đến 500 ký tự).', false); end if;
  if p_khoa is distinct from (select t.khoa from public.tai_khoan_ph() t where t.id = p_user) then return public.loi_api('LOI_MAY_CHU', 'Máy chủ gặp lỗi, thử lại sau.', true); end if;
  if p_khoa then delete from auth.sessions where user_id = p_user; end if;
  if coalesce((select k.hanh_dong from public.nhat_ky_quan_tri k where k.doi_tuong = v_xet ->> 'giaDinhId' and k.hanh_dong in ('khoa-tai-khoan', 'mo-khoa')
               order by k.id desc limit 1), 'mo-khoa') <> v_viec then
    perform public.ghi_nhat_ky(p_nguoi, v_viec, v_xet ->> 'giaDinhId', case when v_ly = '' then '{}'::jsonb else jsonb_build_object('lyDo', v_ly) end);
  end if;
  return jsonb_build_object('ok', true);
end
$$;

-- quan_tri_ghi_xoa: gọi TRƯỚC khi xoá. So tên xác nhận rồi ghi nhật ký kèm số tiền, vì don_hang và giao_dich của nhà đó mất theo tài khoản.
-- Đây là dòng nhật ký duy nhất giữ tên tài khoản (có thể là email): không còn chỗ nào khác để tra lại.
create function public.quan_tri_ghi_xoa(p_nguoi uuid, p_user uuid, p_ten text, p_ly_do text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_xet jsonb := public.quan_tri_xet_tai_khoan(p_nguoi, p_user);
  v_ly text := btrim(coalesce(p_ly_do, ''));
  v_gd uuid;
  v_ct jsonb;
begin
  if not (v_xet ->> 'ok')::boolean then return v_xet; end if;
  if p_ten is distinct from v_xet ->> 'ten' then return public.loi_api('DU_LIEU_SAI', 'Tên xác nhận chưa đúng.', false); end if;
  if char_length(v_ly) not between 5 and 500 then return public.loi_api('DU_LIEU_SAI', 'Cần ghi lý do (5 đến 500 ký tự).', false); end if;
  v_gd := (v_xet ->> 'giaDinhId')::uuid;
  select jsonb_build_object('ten', p_ten, 'giaDinhId', v_gd, 'lyDo', v_ly,
           'soDonDaTra', count(*) filter (where d.hoan_luc is null), 'tongTien', coalesce(sum(d.so_tien) filter (where d.hoan_luc is null), 0), 'soDonDaHoan', count(d.hoan_luc))
    into v_ct from public.don_hang d where d.gia_dinh_id = v_gd and d.trang_thai = 'da-tra';
  select v_ct || jsonb_build_object('soKhoanCho', count(*), 'tienCho', coalesce(sum(g.so_tien), 0)) into v_ct
    from public.giao_dich g join public.don_hang d on d.id = g.don_id where d.gia_dinh_id = v_gd and not g.da_xu_ly;
  perform public.ghi_nhat_ky(p_nguoi, 'xoa-tai-khoan', p_ten, v_ct);
  return jsonb_build_object('ok', true);
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Nhật ký để đọc
-- ---------------------------------------------------------------------------------------------
create index nhat_ky_quan_tri_viec_idx on public.nhat_ky_quan_tri (id desc) where hanh_dong not like 'xem-%';

-- nhat_ky_json (nội bộ): một dòng dạng DongNhatKy. Mã nhà và mã người đổi thành tên tài khoản, không còn thì rỗng.
create function public.nhat_ky_json(k public.nhat_ky_quan_tri) returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object('id', k.id::text, 'luc', public.gio_iso(k.luc), 'hanhDong', k.hanh_dong, 'lyDo', nullif(k.chi_tiet ->> 'lyDo', ''),
    'ten', coalesce((select coalesce(c.ten, regexp_replace(u.email::text, '@phu-huynh\.invalid$', '')) from auth.users u left join public.tai_khoan_cap c on c.user_id = u.id where u.id = k.nguoi_id), ''),
    've', case
      when k.hanh_dong = 'xoa-tai-khoan' then coalesce(k.chi_tiet ->> 'ten', k.doi_tuong)
      when k.hanh_dong = 'sua-goi' then coalesce((select g.ten from public.goi g where g.ma = k.doi_tuong), k.doi_tuong)
      when k.doi_tuong ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then coalesce((
        select coalesce(c.ten, u.email::text) from public.gia_dinh g join auth.users u on u.id = g.chu_id left join public.tai_khoan_cap c on c.user_id = u.id
        where g.id = k.doi_tuong::uuid or g.chu_id = k.doi_tuong::uuid limit 1), '')
      else k.doi_tuong end))
$$;

-- quan_tri_nhat_ky (RPC): 50 dòng một lần, bỏ dòng chỉ xem. SECURITY DEFINER vì bảng nhật ký không mở cho ai.
create function public.quan_tri_nhat_ky(p_nhom text, p_truoc bigint default null) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_ds jsonb;
begin
  if v_loi is not null then return v_loi; end if;
  if p_nhom is null or p_nhom not in ('tat-ca', 'tai-khoan', 'tien', 'noi-dung', 'thong-bao') then return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false); end if;
  select coalesce(jsonb_agg(public.nhat_ky_json(x.k) order by (x.k).id desc), '[]'::jsonb) into v_ds
  from (select k from public.nhat_ky_quan_tri k
        where k.hanh_dong not like 'xem-%' and (p_truoc is null or k.id < p_truoc)
          and (p_nhom = 'tat-ca' or p_nhom = case
                when k.hanh_dong in ('cap-goi', 'cap-goi-bi-tu-choi', 'xu-ly-khoan', 'hoan-tien', 'sua-goi', 'trao-thuong') then 'tien'
                when k.hanh_dong = 'duyet-bai' then 'noi-dung'
                when k.hanh_dong in ('dang-thong-bao', 'go-thong-bao') then 'thong-bao'
                else 'tai-khoan' end)
        order by k.id desc limit 51) x;
  return jsonb_build_object('ok', true, 'dong', case when jsonb_array_length(v_ds) > 50 then v_ds - 50 else v_ds end, 'con', jsonb_array_length(v_ds) > 50);
end
$$;

-- quan_tri_chi_tiet_nha (RPC): một nhà để hỗ trợ. Bé chỉ có lớp, số lượt 30 ngày, lần học gần nhất: không trả biệt danh, mã bé hay kết quả đúng sai (C14).
-- SECURITY DEFINER vì đọc dữ liệu của nhà khác. Mỗi lần xem ghi một dòng nhật ký.
create function public.quan_tri_chi_tiet_nha(p_gia_dinh uuid) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_id uuid;
  v_tk jsonb;
  v_vao timestamptz;
begin
  if v_loi is not null then return v_loi; end if;
  select t.id, t.j, t.dang_nhap_luc into v_id, v_tk, v_vao from public.tai_khoan_ph() t where t.gia_dinh_id = p_gia_dinh;
  if v_id is null then return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tài khoản này.', false); end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-nha', p_gia_dinh::text, '{}'::jsonb);
  return jsonb_strip_nulls(jsonb_build_object('ok', true, 'taiKhoan', v_tk, 'dangNhapLuc', public.gio_iso(v_vao),
    'be', coalesce((
      select jsonb_agg(jsonb_build_object('lop', b.lop,
               'luot30', (select count(*) from public.luot_hoc l where l.be_id = b.id and l.ket_thuc >= now() - interval '30 days'),
               'hocLuc', public.gio_iso(greatest((select max(l.ket_thuc) from public.luot_hoc l where l.be_id = b.id), (select max(t.luc) from public.tra_loi t where t.be_id = b.id)))) order by b.lop, b.tao_luc, b.id)
      from public.be b where b.gia_dinh_id = p_gia_dinh), '[]'::jsonb),
    'don', coalesce((
      select jsonb_agg(x.j order by x.tao_luc desc) from (
        select d.tao_luc, public.don_json(d, g.ten) || jsonb_strip_nulls(jsonb_build_object('giaDinhId', d.gia_dinh_id, 'maDon', d.ma_don,
                 'maGiaoDich', k.ma_giao_dich, 'lyDoChoKiemTra', coalesce(k.ly_do, d.ly_do_cho_kiem_tra))) as j
        from public.don_hang d join public.goi g on g.id = d.goi_id
        left join lateral (select t.ma_giao_dich, t.ly_do from public.giao_dich t
          where t.don_id = d.id and t.ket_qua = 'cho-kiem-tra' and not t.da_xu_ly order by t.luc desc, t.id desc limit 1) k on true
        where d.gia_dinh_id = p_gia_dinh order by d.tao_luc desc limit 100) x), '[]'::jsonb),
    'nhatKy', coalesce((
      select jsonb_agg(public.nhat_ky_json(x.k) order by (x.k).id desc)
      from (select k from public.nhat_ky_quan_tri k
            where k.hanh_dong not like 'xem-%' and (k.doi_tuong in (p_gia_dinh::text, v_id::text) or k.chi_tiet ->> 'giaDinhId' = p_gia_dinh::text)
            order by k.id desc limit 20) x), '[]'::jsonb)));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Gói bán
-- ---------------------------------------------------------------------------------------------
create function public.goi_quan_tri_json(g public.goi) returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object('id', g.id, 'ma', g.ma, 'ten', g.ten, 'gia', g.gia, 'soNgay', g.so_ngay, 'hoanTien', g.hoan_tien, 'moTa', g.mo_ta, 'dangBan', g.dang_ban,
    'daBan', (select count(*) from public.don_hang d where d.goi_id = g.id and d.trang_thai = 'da-tra' and d.hoan_luc is null))
$$;

-- Hai RPC dưới: SECURITY DEFINER vì phụ huynh và quản trị chỉ đọc được gói đang bán, và không ai ghi thẳng được bảng goi.
create function public.quan_tri_ds_goi() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
begin
  if v_loi is not null then return v_loi; end if;
  return jsonb_build_object('ok', true, 'goi', coalesce((select jsonb_agg(public.goi_quan_tri_json(g) order by g.gia, g.ma) from public.goi g where g.gia > 0), '[]'::jsonb));
end
$$;

-- p_sua = { gia, soNgay, hoanTien, moTa, dangBan }, phải đủ. Đơn đã tạo giữ giá và số ngày của nó (bao_ve_don). Nhật ký giữ bản cũ và bản mới.
create function public.quan_tri_sua_goi(p_goi uuid, p_sua jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_cu public.goi;
  v_moi public.goi;
  v_mo_ta jsonb;
begin
  if v_loi is not null then return v_loi; end if;
  v_loi := public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  if p_sua is null or jsonb_typeof(p_sua) <> 'object'
     or jsonb_typeof(p_sua -> 'gia') is distinct from 'number' or jsonb_typeof(p_sua -> 'soNgay') is distinct from 'number'
     or jsonb_typeof(p_sua -> 'hoanTien') is distinct from 'string' or jsonb_typeof(p_sua -> 'moTa') is distinct from 'array'
     or jsonb_typeof(p_sua -> 'dangBan') is distinct from 'boolean'
     or p_sua ->> 'gia' !~ '^\d{1,8}$' or p_sua ->> 'soNgay' !~ '^\d{1,4}$' then return v_loi; end if;
  if (p_sua ->> 'gia')::int not between 1000 and 10000000 or (p_sua ->> 'soNgay')::int not between 1 and 3650
     or char_length(btrim(p_sua ->> 'hoanTien')) not between 1 and 500 or jsonb_array_length(p_sua -> 'moTa') not between 1 and 6
     or exists (select 1 from jsonb_array_elements(p_sua -> 'moTa') m where jsonb_typeof(m) <> 'string' or char_length(btrim(m #>> '{}')) not between 1 and 120) then return v_loi; end if;
  select jsonb_agg(btrim(m.v) order by m.n) into v_mo_ta from jsonb_array_elements_text(p_sua -> 'moTa') with ordinality m(v, n);
  select g.* into v_cu from public.goi g where g.id = p_goi and g.gia > 0 for update;
  if not found then return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy gói này.', false); end if;
  update public.goi g set gia = (p_sua ->> 'gia')::int, so_ngay = (p_sua ->> 'soNgay')::int, hoan_tien = btrim(p_sua ->> 'hoanTien'), mo_ta = v_mo_ta, dang_ban = (p_sua ->> 'dangBan')::boolean
   where g.id = p_goi returning g.* into v_moi;
  if v_moi is distinct from v_cu then
    perform public.ghi_nhat_ky(auth.uid(), 'sua-goi', v_moi.ma, jsonb_build_object('cu', to_jsonb(v_cu) - 'id' - 'ma' - 'ten', 'moi', to_jsonb(v_moi) - 'id' - 'ma' - 'ten'));
  end if;
  return jsonb_build_object('ok', true, 'goi', public.goi_quan_tri_json(v_moi));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- thong_bao: tin của ban quản trị cho phụ huynh. Người đã đăng nhập chỉ đọc tin đang hiện, chỉ bốn cột. Không ai ghi thẳng.
-- ---------------------------------------------------------------------------------------------
create table public.thong_bao (
  id uuid primary key default gen_random_uuid(),
  tieu_de text not null check (char_length(tieu_de) between 3 and 80),
  noi_dung text not null check (char_length(noi_dung) between 3 and 500),
  dang_luc timestamptz not null default now(),
  het_han_luc timestamptz not null,
  go_luc timestamptz,
  check (het_han_luc > dang_luc)
);
alter table public.thong_bao enable row level security;
revoke all on public.thong_bao from public, anon, authenticated, service_role;
grant select (id, tieu_de, noi_dung, dang_luc) on public.thong_bao to authenticated;
create policy thong_bao_doc on public.thong_bao
  for select to authenticated
  using (go_luc is null and het_han_luc > now());

create function public.thong_bao_json(t public.thong_bao) returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object('id', t.id, 'tieuDe', t.tieu_de, 'noiDung', t.noi_dung, 'dangLuc', public.gio_iso(t.dang_luc), 'hetHanLuc', public.gio_iso(t.het_han_luc),
    'daNgung', t.go_luc is not null or t.het_han_luc <= now())
$$;

-- Ba RPC dưới: SECURITY DEFINER vì bảng không ghi được từ trình duyệt, và quản trị cần thấy cả tin đã ngừng.
create function public.quan_tri_ds_thong_bao() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
begin
  if v_loi is not null then return v_loi; end if;
  return jsonb_build_object('ok', true, 'thongBao', coalesce((select jsonb_agg(public.thong_bao_json(x.t) order by (x.t).dang_luc desc, (x.t).id)
    from (select t from public.thong_bao t order by t.dang_luc desc, t.id limit 20) x), '[]'::jsonb));
end
$$;

create function public.quan_tri_dang_thong_bao(p_tieu_de text, p_noi_dung text, p_so_ngay integer) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_tin public.thong_bao;
begin
  if v_loi is not null then return v_loi; end if;
  if coalesce(char_length(btrim(p_tieu_de)), 0) not between 3 and 80 or coalesce(char_length(btrim(p_noi_dung)), 0) not between 3 and 500 or coalesce(p_so_ngay, 0) not between 1 and 90 then
    return public.loi_api('DU_LIEU_SAI', 'Tiêu đề 3 đến 80 chữ, nội dung 3 đến 500 chữ, hiện từ 1 đến 90 ngày.', false);
  end if;
  perform pg_advisory_xact_lock(hashtext('dang_thong_bao')); -- hai người đăng cùng lúc không cùng lọt qua giới hạn 3 tin
  if (select count(*) from public.thong_bao t where t.go_luc is null and t.het_han_luc > now()) >= 3 then
    return public.loi_api('DU_LIEU_SAI', 'Đang có 3 tin hiện. Gỡ bớt một tin rồi đăng nhé.', false);
  end if;
  insert into public.thong_bao (tieu_de, noi_dung, het_han_luc) values (btrim(p_tieu_de), btrim(p_noi_dung), now() + make_interval(days => p_so_ngay)) returning * into v_tin;
  perform public.ghi_nhat_ky(auth.uid(), 'dang-thong-bao', v_tin.tieu_de, jsonb_build_object('id', v_tin.id, 'noiDung', v_tin.noi_dung, 'soNgay', p_so_ngay));
  return jsonb_build_object('ok', true, 'thongBao', public.thong_bao_json(v_tin));
end
$$;

create function public.quan_tri_go_thong_bao(p_id uuid) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_tieu_de text;
begin
  if v_loi is not null then return v_loi; end if;
  update public.thong_bao t set go_luc = now() where t.id = p_id and t.go_luc is null and t.het_han_luc > now() returning t.tieu_de into v_tieu_de;
  if found then perform public.ghi_nhat_ky(auth.uid(), 'go-thong-bao', v_tieu_de, jsonb_build_object('id', p_id));
  elsif not exists (select 1 from public.thong_bao t where t.id = p_id) then return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tin này.', false); end if;
  return jsonb_build_object('ok', true);
end
$$;

-- ---------------------------------------------------------------------------------------------
-- quan_tri_tong_quan (RPC): số việc đang chờ. SECURITY DEFINER vì đếm trên dữ liệu của mọi nhà. Chỉ trả số và tên năm tài khoản mới nhất.
--   tienCho: đúng số dòng của quan_tri_ds_don khi chỉ xem việc chờ. baiCho: bài mà bản mới nhất đang cho-duyet.
--   khoiCho: cùng luật với quan_tri_ds_thuong (đang tham gia, còn đồng ý, đủ 12 ngày, chưa được thưởng tháng đó) và khối chưa trao theo nhật ký.
-- ---------------------------------------------------------------------------------------------
create function public.quan_tri_tong_quan() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_0h timestamptz := v_nay::timestamp at time zone 'Asia/Ho_Chi_Minh';
  v_thang date := (public.thang_nay() - interval '1 month')::date;
begin
  if v_loi is not null then return v_loi; end if;
  return jsonb_build_object('ok', true,
    'tienCho', (select count(*) from public.giao_dich g where g.don_id is null and g.ket_qua = 'cho-kiem-tra' and not g.da_xu_ly)
             + (select count(*) from public.don_hang d where d.trang_thai = 'cho-kiem-tra'
                or exists (select 1 from public.giao_dich g where g.don_id = d.id and g.ket_qua = 'cho-kiem-tra' and not g.da_xu_ly)),
    'baiCho', (select count(*) from (select distinct on (b.ma) b.trang_thai from public.bai_hoc b order by b.ma, b.phien_ban desc) x where x.trang_thai = 'cho-duyet'),
    'sapHet', (select count(*) from public.tai_khoan_ph() t where t.het_han_luc > now() and t.het_han_luc <= now() + interval '7 days'),
    'thuong', jsonb_build_object('thang', to_char(v_thang, 'YYYY-MM'), 'khoiCho', coalesce((
      select jsonb_agg(x.lop order by x.lop) from (
        select distinct b.lop from public.thuong_tham_gia t join public.be b on b.id = t.be_id
        where public.da_dong_y(b.gia_dinh_id)
          and not exists (select 1 from public.thuong_thang h where h.be_id = b.id and h.thang = v_thang)
          and not exists (select 1 from public.nhat_ky_quan_tri k where k.hanh_dong = 'trao-thuong' and k.chi_tiet ->> 'thang' = to_char(v_thang, 'YYYY-MM') and k.chi_tiet ->> 'lop' = b.lop::text)
          and public.so_ngay_hoc(b.id, v_thang) >= 12) x), '[]'::jsonb)),
    'nhaMoi7', (select count(*) from public.gia_dinh g where g.tao_luc >= v_0h - interval '6 days' and not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'beHocHomNay', (select count(distinct t.be_id) from public.tra_loi t where t.ngay = v_nay),
    'luotHomNay', (select count(*) from public.luot_hoc l where l.ket_thuc >= v_0h and l.ket_thuc < v_0h + interval '1 day'),
    'thuThangNay', (select coalesce(sum(k.so_tien), 0) from public.khoan_thu() k where k.luc >= public.thang_nay()::timestamp at time zone 'Asia/Ho_Chi_Minh'),
    'taiKhoanKhoa', (select count(*) from public.tai_khoan_ph() t where t.khoa),
    'moiNhat', coalesce((select jsonb_agg(jsonb_build_object('ten', x.ten, 'taoLuc', public.gio_iso(x.tao_luc)) order by x.tao_luc desc, x.ten)
      from (select t.ten, t.tao_luc from public.tai_khoan_ph() t order by t.tao_luc desc, t.ten limit 5) x), '[]'::jsonb));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Quyền gọi hàm (mặc định từ chối)
-- ---------------------------------------------------------------------------------------------
-- Nội bộ: không ai gọi qua API
revoke execute on function public.khoan_thu() from public, anon, authenticated;
revoke execute on function public.tai_khoan_ph() from public, anon, authenticated;
revoke execute on function public.nhat_ky_json(public.nhat_ky_quan_tri) from public, anon, authenticated;
revoke execute on function public.goi_quan_tri_json(public.goi) from public, anon, authenticated;
revoke execute on function public.thong_bao_json(public.thong_bao) from public, anon, authenticated;
-- Chỉ Edge quan-tri-tai-khoan
revoke execute on function public.quan_tri_xet_tai_khoan(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.quan_tri_ghi_khoa(uuid, uuid, boolean, text) from public, anon, authenticated;
revoke execute on function public.quan_tri_ghi_xoa(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.quan_tri_xet_tai_khoan(uuid, uuid) to service_role;
grant execute on function public.quan_tri_ghi_khoa(uuid, uuid, boolean, text) to service_role;
grant execute on function public.quan_tri_ghi_xoa(uuid, uuid, text, text) to service_role;
-- Người đã đăng nhập gọi được, hàm tự kiểm vai trò và aal2
revoke execute on function public.quan_tri_hoan_tien(uuid, text) from public, anon;
revoke execute on function public.quan_tri_sua_ghi_chu(uuid, text, text) from public, anon;
revoke execute on function public.quan_tri_nhat_ky(text, bigint) from public, anon;
revoke execute on function public.quan_tri_chi_tiet_nha(uuid) from public, anon;
revoke execute on function public.quan_tri_ds_goi() from public, anon;
revoke execute on function public.quan_tri_sua_goi(uuid, jsonb) from public, anon;
revoke execute on function public.quan_tri_ds_thong_bao() from public, anon;
revoke execute on function public.quan_tri_dang_thong_bao(text, text, integer) from public, anon;
revoke execute on function public.quan_tri_go_thong_bao(uuid) from public, anon;
revoke execute on function public.quan_tri_tong_quan() from public, anon;
grant execute on function public.quan_tri_hoan_tien(uuid, text) to authenticated;
grant execute on function public.quan_tri_sua_ghi_chu(uuid, text, text) to authenticated;
grant execute on function public.quan_tri_nhat_ky(text, bigint) to authenticated;
grant execute on function public.quan_tri_chi_tiet_nha(uuid) to authenticated;
grant execute on function public.quan_tri_ds_goi() to authenticated;
grant execute on function public.quan_tri_sua_goi(uuid, jsonb) to authenticated;
grant execute on function public.quan_tri_ds_thong_bao() to authenticated;
grant execute on function public.quan_tri_dang_thong_bao(text, text, integer) to authenticated;
grant execute on function public.quan_tri_go_thong_bao(uuid) to authenticated;
grant execute on function public.quan_tri_tong_quan() to authenticated;
