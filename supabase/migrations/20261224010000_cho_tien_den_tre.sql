-- Ngân hàng có thể báo tiền chậm vài phút: phụ huynh chuyển ở phút 14 mà thông báo tới phút 16 thì vẫn phải mở gói.
-- Đơn vẫn hết hạn hiển thị sau 15 phút (không hiện QR nữa), nhưng máy chủ nhận tiền đúng số thêm 30 phút.
-- Vì vậy đơn het-han được chuyển sang da-tra. Trễ hơn nữa thì chờ người kiểm tra như cũ.
-- Khớp với CHO_THEM_MS trong supabase/functions/_shared/cong-thanh-toan.ts. Hai hàm dưới chỉ khác bản trước ở đúng chỗ đó.

create or replace function public.bao_ve_don() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_gia integer;
begin
  if tg_op = 'INSERT' then
    select g.gia into v_gia from public.goi g where g.id = new.goi_id;
    if v_gia is null or v_gia <= 0 or new.so_tien <> v_gia then
      raise exception 'SAI_SO_TIEN' using errcode = 'PT400', detail = 'Số tiền phải bằng giá gói.';
    end if;
    if new.trang_thai <> 'cho-tra' or new.goi_het_han_luc is not null then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Đơn mới phải ở trạng thái chờ trả.';
    end if;
    return new;
  end if;
  if new.id is distinct from old.id or new.ma_don is distinct from old.ma_don
     or new.gia_dinh_id is distinct from old.gia_dinh_id or new.goi_id is distinct from old.goi_id
     or new.so_tien is distinct from old.so_tien or new.khoa_chong_lap is distinct from old.khoa_chong_lap
     or new.tao_luc is distinct from old.tao_luc or new.het_han_thanh_toan_luc is distinct from old.het_han_thanh_toan_luc then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không đổi được thông tin gốc của đơn.';
  end if;
  if new.trang_thai is distinct from old.trang_thai and not (
       (old.trang_thai = 'cho-tra' and new.trang_thai in ('da-tra', 'het-han', 'cho-kiem-tra'))
    or (old.trang_thai = 'het-han' and new.trang_thai in ('da-tra', 'cho-kiem-tra'))
    or (old.trang_thai = 'cho-kiem-tra' and new.trang_thai = 'da-tra')) then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không chuyển được trạng thái đơn như vậy.';
  end if;
  return new;
end
$$;

create or replace function public.xu_ly_thong_bao_cong(p_ma_giao_dich text, p_ma_don text, p_so_tien bigint) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_don public.don_hang;
  v_goi public.goi;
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
    select g.* into v_goi from public.goi g where g.id = v_don.goi_id;
    v_het := public.cong_han_goi(v_don.gia_dinh_id, v_don.goi_id, v_goi.so_ngay);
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
