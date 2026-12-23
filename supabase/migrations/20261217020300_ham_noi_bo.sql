-- Chặng 1B: hàm dùng chung cho các RPC (lỗi đồng nhất, giới hạn tần suất, kiểm tra đồng ý, tính lại tiến độ).

-- Lỗi đúng dạng C15: { ma, thongBao, thuLai }, bọc trong { ok: false, loi: ... }
create function public.loi_api(p_ma text, p_thong_bao text, p_thu_lai boolean default false) returns jsonb
language sql immutable
set search_path = ''
as $$
  select jsonb_build_object('ok', false, 'loi', jsonb_build_object('ma', p_ma, 'thongBao', p_thong_bao, 'thuLai', p_thu_lai))
$$;
revoke execute on function public.loi_api(text, text, boolean) from public, anon;
grant execute on function public.loi_api(text, text, boolean) to authenticated;

-- Giờ UTC dạng 2026-12-16T12:00:00.000Z, khớp với kiểu giờ ở trình duyệt
create function public.gio_iso(p timestamptz) returns text
language sql immutable
set search_path = ''
as $$
  select to_char(p at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
$$;
revoke execute on function public.gio_iso(timestamptz) from public, anon;
grant execute on function public.gio_iso(timestamptz) to authenticated;

-- Gia đình có đang đồng ý lưu dữ liệu không: dòng mới nhất của dong_y có dong_y = true.
-- Chạy bằng quyền người gọi (RLS chỉ cho thấy dòng của nhà mình).
create function public.da_dong_y(p_gia_dinh uuid) returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce((select d.dong_y from public.dong_y d where d.gia_dinh_id = p_gia_dinh order by d.id desc limit 1), false)
$$;
revoke execute on function public.da_dong_y(uuid) from public, anon;
grant execute on function public.da_dong_y(uuid) to authenticated;

-- Giới hạn tần suất theo người dùng. SECURITY DEFINER vì bảng gioi_han không mở cho trình duyệt.
-- Chỉ tác động tới bộ đếm của chính người gọi (auth.uid()), khoá và hạn mức cố định trong hàm.
-- Trả true nếu còn trong hạn mức. Không raise: bộ đếm phải được giữ lại (raise sẽ quay lui việc đếm).
create function public.ap_gioi_han(p_khoa text) returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_toi_da integer;
  v_giay integer;
  v_so integer;
begin
  if v_uid is null then
    return false;
  end if;
  case p_khoa
    when 'dong_bo' then v_toi_da := 60; v_giay := 60;
    when 'lay_thay_doi' then v_toi_da := 120; v_giay := 60;
    when 'bao_cao' then v_toi_da := 30; v_giay := 60;
    when 'xuat' then v_toi_da := 5; v_giay := 600;
    when 'xoa' then v_toi_da := 5; v_giay := 600;
    else
      return false;
  end case;

  insert into public.gioi_han as g (user_id, khoa, cua_so, so_lan)
  values (v_uid, p_khoa, now(), 1)
  on conflict (user_id, khoa) do update
    set so_lan = case when g.cua_so < now() - make_interval(secs => v_giay) then 1 else g.so_lan + 1 end,
        cua_so = case when g.cua_so < now() - make_interval(secs => v_giay) then now() else g.cua_so end
  returning g.so_lan into v_so;

  return v_so <= v_toi_da;
end
$$;
revoke execute on function public.ap_gioi_han(text) from public, anon;
grant execute on function public.ap_gioi_han(text) to authenticated;

-- Tính lại hoàn toàn tiến độ của bé từ luot_hoc và tra_loi (C7).
-- p_ma_bai = null: tính lại mọi bài của bé; có mảng: chỉ các bài đó.
--
-- Định nghĩa:
--   Một lượt "đạt" khi so_dung * 10 >= so_cau * 8 (từ 8/10 trở lên, tính theo tỉ lệ).
--   Ngày của một lượt: ngày (theo lịch máy bé) của câu trả lời sớm nhất thuộc lượt đó; không có thì ngày theo giờ Việt Nam của ket_thuc.
--   Một ngày "đạt" nếu có ít nhất một lượt đạt trong ngày đó.
--   trang_thai = 'vung' khi có ít nhất hai ngày khác nhau đạt; còn lại 'dang-luyen'. Bài chưa có dữ liệu thì không có dòng (= Mới).
--   Chuỗi = số ngày đạt liên tiếp tính từ ngày học gần nhất trở về trước (ngày không đạt cắt chuỗi).
--   on_lai = ngày học gần nhất + 1 ngày nếu chuỗi 0 hoặc 1 (sai thì quay về 1 ngày), +3 nếu chuỗi 2, +7 nếu chuỗi 3, +14 nếu chuỗi từ 4.
-- Hàm nội bộ: chỉ chủ sở hữu (postgres) gọi được, các hàm security definer khác gọi vào.
create function public.tinh_lai_tien_do(p_be uuid, p_ma_bai text[] default null) returns void
language plpgsql
set search_path = ''
as $$
begin
  with ngay_luot as (
    select l.ma_bai,
           coalesce((select min(t.ngay) from public.tra_loi t where t.luot_id = l.id and t.be_id = l.be_id),
                    (l.ket_thuc at time zone 'Asia/Ho_Chi_Minh')::date) as ngay,
           (l.so_cau > 0 and l.so_dung * 10 >= l.so_cau * 8) as dat
    from public.luot_hoc l
    where l.be_id = p_be and (p_ma_bai is null or l.ma_bai = any (p_ma_bai))
  ),
  theo_ngay as (
    select ma_bai, ngay, bool_or(dat) as dat from ngay_luot group by ma_bai, ngay
  ),
  chuoi as (
    select ma_bai,
           count(*) filter (where dat) as ngay_dat,
           max(ngay) as ngay_cuoi,
           coalesce(min(rn) filter (where not dat) - 1, count(*)) as so_chuoi
    from (select z.*, row_number() over (partition by ma_bai order by ngay desc) as rn from theo_ngay z) y
    group by ma_bai
  ),
  bai as (
    select l.ma_bai from public.luot_hoc l where l.be_id = p_be and (p_ma_bai is null or l.ma_bai = any (p_ma_bai))
    union
    select t.ma_bai from public.tra_loi t where t.be_id = p_be and (p_ma_bai is null or t.ma_bai = any (p_ma_bai))
  ),
  them as (
    insert into public.tien_do as td (be_id, ma_bai, trang_thai, on_lai, cap_nhat)
    select p_be, b.ma_bai,
           case when coalesce(c.ngay_dat, 0) >= 2 then 'vung' else 'dang-luyen' end,
           case when c.ma_bai is null then null
                else c.ngay_cuoi + (case c.so_chuoi when 0 then 1 when 1 then 1 when 2 then 3 when 3 then 7 else 14 end)::integer end,
           now()
    from bai b left join chuoi c on c.ma_bai = b.ma_bai
    on conflict (be_id, ma_bai) do update
      set trang_thai = excluded.trang_thai,
          on_lai = excluded.on_lai,
          cap_nhat = case when (td.trang_thai, td.on_lai) is distinct from (excluded.trang_thai, excluded.on_lai)
                          then now() else td.cap_nhat end
    returning 1
  )
  delete from public.tien_do d
  where d.be_id = p_be
    and (p_ma_bai is null or d.ma_bai = any (p_ma_bai))
    and not exists (select 1 from bai b where b.ma_bai = d.ma_bai);
end
$$;
revoke execute on function public.tinh_lai_tien_do(uuid, text[]) from public, anon, authenticated;
