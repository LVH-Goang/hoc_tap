-- Sửa F3 và F4 (migration mới, không sửa file đã giao).
-- F3: bao_cao_be nhận tối đa 366 ngày gồm cả hai đầu (v_den - v_tu <= 365).
-- F4: ap_gioi_han trả null khi người dùng không còn tồn tại (token còn hạn của người dùng đã xoá); các RPC trả HET_PHIEN, không lộ lỗi thô.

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
  if v_uid is null then
    return null;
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
  begin
    insert into public.gioi_han as g (user_id, khoa, cua_so, so_lan)
    values (v_uid, p_khoa, now(), 1)
    on conflict (user_id, khoa) do update
      set so_lan = case when g.cua_so < now() - make_interval(secs => v_giay) then 1 else g.so_lan + 1 end,
          cua_so = case when g.cua_so < now() - make_interval(secs => v_giay) then now() else g.cua_so end
    returning g.so_lan into v_so;
  exception when foreign_key_violation then
    return null; -- người dùng đã bị xoá: coi như hết phiên
  end;
  return v_so <= v_toi_da;
end
$$;

create or replace function public.dong_bo_hoc_tap(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gh boolean;
  v_uid uuid := auth.uid();
  v_be uuid;
  v_may uuid;
  v_gd uuid;
  v_luot jsonb;
  v_tra jsonb;
  v_td jsonb;
  v_e jsonb;
  v_id uuid;
  v_hang integer;
  v_nhan integer := 0;
  v_trung integer := 0;
  v_loi jsonb := '[]'::jsonb;
  v_bai text[] := '{}';
  v_luc timestamptz;
  v_bat_dau timestamptz;
  v_ket_thuc timestamptz;
  v_ma_bai text;
  v_td_ra jsonb;
begin
  if v_uid is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  v_gh := public.ap_gioi_han('dong_bo');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;

  -- Kiểm tra hình dạng của gói
  if goi is null or jsonb_typeof(goi) <> 'object' or octet_length(goi::text) > 2097152 then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;
  begin
    v_be := (goi ->> 'beId')::uuid;
    v_may := (goi ->> 'mayId')::uuid;
  exception when others then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end;
  if v_be is null or v_may is null then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;
  v_luot := coalesce(goi -> 'luotHoc', '[]'::jsonb);
  v_tra := coalesce(goi -> 'traLoi', '[]'::jsonb);
  v_td := goi -> 'tienDo';
  if jsonb_typeof(v_luot) <> 'array' or jsonb_typeof(v_tra) <> 'array'
     or jsonb_array_length(v_luot) > 200 or jsonb_array_length(v_tra) > 200 then
    return public.loi_api('DU_LIEU_SAI', 'Mỗi lần gửi tối đa 200 mục.', false);
  end if;

  -- Chủ sở hữu: bé phải thuộc gia đình của người gọi
  select b.gia_dinh_id into v_gd
  from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id
  where b.id = v_be and g.chu_id = v_uid;
  if v_gd is null then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với dữ liệu này.', false);
  end if;
  if not public.da_dong_y(v_gd) then
    return public.loi_api('CHUA_DONG_Y', 'Phụ huynh cần đồng ý lưu dữ liệu trước.', false);
  end if;

  -- Ghi tuần tự theo từng bé: con trỏ seq của lay_thay_doi không bỏ sót dòng do hai giao dịch chồng nhau
  perform pg_advisory_xact_lock(hashtextextended(v_be::text, 0));

  -- Lượt học
  for v_e in select value from jsonb_array_elements(v_luot) loop
    begin
      if jsonb_typeof(v_e) <> 'object'
         or jsonb_typeof(v_e -> 'id') is distinct from 'string'
         or jsonb_typeof(v_e -> 'maBai') is distinct from 'string'
         or jsonb_typeof(v_e -> 'batDau') is distinct from 'string'
         or jsonb_typeof(v_e -> 'ketThuc') is distinct from 'string'
         or jsonb_typeof(v_e -> 'soCau') is distinct from 'number'
         or jsonb_typeof(v_e -> 'soDung') is distinct from 'number' then
        raise exception 'sai kieu';
      end if;
      v_id := (v_e ->> 'id')::uuid;
      v_bat_dau := (v_e ->> 'batDau')::timestamptz;
      v_ket_thuc := (v_e ->> 'ketThuc')::timestamptz;
      if v_ket_thuc > now() + interval '2 days' then
        raise exception 'gio o tuong lai';
      end if;
      v_ma_bai := v_e ->> 'maBai';
      insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung)
      values (v_id, v_be, v_ma_bai, v_bat_dau, v_ket_thuc, (v_e ->> 'soCau')::smallint, (v_e ->> 'soDung')::smallint)
      on conflict (id) do nothing;
      get diagnostics v_hang = row_count;
      if v_hang = 1 then
        v_nhan := v_nhan + 1;
        v_bai := v_bai || v_ma_bai;
      elsif exists (select 1 from public.luot_hoc l where l.id = v_id and l.be_id = v_be) then
        v_trung := v_trung + 1;
      else
        -- Mã đã thuộc bé khác: không tiết lộ, báo như dữ liệu sai
        raise exception 'trung ma';
      end if;
    exception when others then
      v_loi := v_loi || jsonb_build_object('id', left(v_e ->> 'id', 64), 'ma', 'DU_LIEU_SAI');
    end;
  end loop;

  -- Câu trả lời
  for v_e in select value from jsonb_array_elements(v_tra) loop
    begin
      if jsonb_typeof(v_e) <> 'object'
         or jsonb_typeof(v_e -> 'id') is distinct from 'string'
         or jsonb_typeof(v_e -> 'luotId') is distinct from 'string'
         or jsonb_typeof(v_e -> 'maBai') is distinct from 'string'
         or jsonb_typeof(v_e -> 'mau') is distinct from 'string'
         or jsonb_typeof(v_e -> 'mucDo') is distinct from 'number'
         or jsonb_typeof(v_e -> 'hatGiong') is distinct from 'number'
         or jsonb_typeof(v_e -> 'dapAnBe') is distinct from 'string'
         or jsonb_typeof(v_e -> 'dung') is distinct from 'boolean'
         or jsonb_typeof(v_e -> 'lanThu') is distinct from 'number'
         or jsonb_typeof(v_e -> 'luc') is distinct from 'string'
         or jsonb_typeof(v_e -> 'ngay') is distinct from 'string'
         or jsonb_typeof(v_e -> 'giay') is distinct from 'number'
         or (v_e ? 'tuongTu' and jsonb_typeof(v_e -> 'tuongTu') <> 'boolean') then
        raise exception 'sai kieu';
      end if;
      v_id := (v_e ->> 'id')::uuid;
      v_luc := (v_e ->> 'luc')::timestamptz;
      if v_luc > now() + interval '2 days' then
        raise exception 'gio o tuong lai';
      end if;
      v_ma_bai := v_e ->> 'maBai';
      insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, tuong_tu, luc, ngay, giay)
      values (v_id, v_be, (v_e ->> 'luotId')::uuid, v_ma_bai, v_e ->> 'mau', (v_e ->> 'mucDo')::smallint,
              (v_e ->> 'hatGiong')::integer, v_e ->> 'dapAnBe', (v_e ->> 'dung')::boolean, (v_e ->> 'lanThu')::smallint,
              coalesce((v_e ->> 'tuongTu')::boolean, false), v_luc, (v_e ->> 'ngay')::date, (v_e ->> 'giay')::integer)
      on conflict (id) do nothing;
      get diagnostics v_hang = row_count;
      if v_hang = 1 then
        v_nhan := v_nhan + 1;
        v_bai := v_bai || v_ma_bai;
      elsif exists (select 1 from public.tra_loi t where t.id = v_id and t.be_id = v_be) then
        v_trung := v_trung + 1;
      else
        raise exception 'trung ma';
      end if;
    exception when others then
      v_loi := v_loi || jsonb_build_object('id', left(v_e ->> 'id', 64), 'ma', 'DU_LIEU_SAI');
    end;
  end loop;

  -- Bản chụp tiến độ của máy này (để máy khác gộp bằng gopTienDo)
  if v_td is not null and jsonb_typeof(v_td) <> 'null' then
    begin
      if jsonb_typeof(v_td) <> 'object' or v_td ->> 'beId' is distinct from v_be::text then
        raise exception 'sai tien do';
      end if;
      insert into public.tien_do_may as m (be_id, may_id, du_lieu, cap_nhat)
      values (v_be, v_may, v_td, now())
      on conflict (be_id, may_id) do update set du_lieu = excluded.du_lieu, cap_nhat = now();
      -- Giữ tối đa 20 máy mỗi bé, bỏ máy cũ nhất
      delete from public.tien_do_may m
      where m.be_id = v_be and m.may_id in (
        select x.may_id from public.tien_do_may x where x.be_id = v_be order by x.cap_nhat desc offset 20);
    exception when others then
      v_loi := v_loi || jsonb_build_object('id', 'tienDo', 'ma', 'DU_LIEU_SAI');
    end;
  end if;

  -- Tính lại tiến độ của các bài vừa có dữ liệu mới
  if cardinality(v_bai) > 0 then
    select coalesce(array_agg(distinct x), '{}') into v_bai from unnest(v_bai) x;
    perform public.tinh_lai_tien_do(v_be, v_bai);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('maBai', d.ma_bai, 'trangThai', d.trang_thai, 'onLai', d.on_lai) order by d.ma_bai), '[]'::jsonb)
  into v_td_ra
  from public.tien_do d
  where d.be_id = v_be and d.ma_bai = any (v_bai);

  return jsonb_build_object('ok', true, 'daNhan', v_nhan, 'trung', v_trung, 'loi', v_loi, 'tienDo', v_td_ra);
end
$$;

create or replace function public.lay_thay_doi(goi jsonb) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_gh boolean;
  v_uid uuid := auth.uid();
  v_be uuid;
  v_may uuid;
  v_ct bigint := 0;
  v_gd uuid;
  v_cuoi bigint;
  v_dem integer;
  v_con boolean;
  v_luot jsonb;
  v_tra jsonb;
  v_td jsonb;
begin
  if v_uid is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  v_gh := public.ap_gioi_han('lay_thay_doi');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  if goi is null or jsonb_typeof(goi) <> 'object' then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;
  begin
    v_be := (goi ->> 'beId')::uuid;
    v_may := (goi ->> 'mayId')::uuid;
    if goi -> 'conTro' is not null and jsonb_typeof(goi -> 'conTro') <> 'null' then
      if jsonb_typeof(goi -> 'conTro') <> 'number' then raise exception 'sai kieu'; end if;
      v_ct := (goi ->> 'conTro')::bigint;
    end if;
  exception when others then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end;
  if v_be is null or v_may is null or v_ct < 0 then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;

  -- RLS của bảng be chỉ cho thấy bé của nhà mình
  select b.gia_dinh_id into v_gd from public.be b where b.id = v_be;
  if v_gd is null then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với dữ liệu này.', false);
  end if;
  if not public.da_dong_y(v_gd) then
    return public.loi_api('CHUA_DONG_Y', 'Phụ huynh cần đồng ý lưu dữ liệu trước.', false);
  end if;

  with u as (
    (select seq from public.luot_hoc where be_id = v_be and seq > v_ct order by seq limit 501)
    union all
    (select seq from public.tra_loi where be_id = v_be and seq > v_ct order by seq limit 501)
  ), dau as (
    select seq from u order by seq limit 500
  )
  select max(seq), count(*), (select count(*) from u) > 500 into v_cuoi, v_dem, v_con from dau;

  if v_dem = 0 then
    v_cuoi := v_ct;
    v_luot := '[]'::jsonb;
    v_tra := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', l.id, 'beId', l.be_id, 'maBai', l.ma_bai, 'batDau', public.gio_iso(l.bat_dau),
             'ketThuc', public.gio_iso(l.ket_thuc), 'soCau', l.so_cau, 'soDung', l.so_dung) order by l.seq), '[]'::jsonb)
    into v_luot
    from public.luot_hoc l where l.be_id = v_be and l.seq > v_ct and l.seq <= v_cuoi;

    select coalesce(jsonb_agg(jsonb_build_object(
             'id', t.id, 'beId', t.be_id, 'luotId', t.luot_id, 'maBai', t.ma_bai, 'mau', t.mau, 'mucDo', t.muc_do,
             'hatGiong', t.hat_giong, 'dapAnBe', t.dap_an_be, 'dung', t.dung, 'lanThu', t.lan_thu, 'tuongTu', t.tuong_tu,
             'luc', public.gio_iso(t.luc), 'ngay', to_char(t.ngay, 'YYYY-MM-DD'), 'giay', t.giay) order by t.seq), '[]'::jsonb)
    into v_tra
    from public.tra_loi t where t.be_id = v_be and t.seq > v_ct and t.seq <= v_cuoi;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('mayId', m.may_id, 'duLieu', m.du_lieu, 'capNhat', public.gio_iso(m.cap_nhat))), '[]'::jsonb)
  into v_td
  from public.tien_do_may m where m.be_id = v_be and m.may_id <> v_may;

  return jsonb_build_object('ok', true, 'luotHoc', v_luot, 'traLoi', v_tra, 'tienDoMay', v_td,
                            'conTroMoi', v_cuoi, 'conCon', coalesce(v_con, false));
end
$$;

create or replace function public.bao_cao_be(goi jsonb) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_gh boolean;
  v_uid uuid := auth.uid();
  v_be uuid;
  v_tu date;
  v_den date;
  v_mui text;
  v_tu_gio timestamptz;
  v_den_gio timestamptz;
  v_gio bigint;
  v_cau bigint;
  v_dung bigint;
  v_vung jsonb;
  v_can jsonb;
  v_hom_nay date;
begin
  if v_uid is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  v_gh := public.ap_gioi_han('bao_cao');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  if goi is null or jsonb_typeof(goi) <> 'object' then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;
  begin
    v_be := (goi ->> 'beId')::uuid;
    v_tu := (goi ->> 'tuNgay')::date;
    v_den := (goi ->> 'denNgay')::date;
    v_mui := goi ->> 'muiGio';
  exception when others then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end;
  if v_be is null or v_tu is null or v_den is null or v_mui is null
     or v_den < v_tu or v_den - v_tu > 365 or v_tu < date '2024-01-01' or v_den > date '2100-01-01'
     or char_length(v_mui) > 64
     or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = v_mui) then
    return public.loi_api('DU_LIEU_SAI', 'Khoảng ngày hoặc múi giờ không đúng.', false);
  end if;

  if not exists (select 1 from public.be b where b.id = v_be) then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với dữ liệu này.', false);
  end if;

  v_tu_gio := v_tu::timestamp at time zone v_mui;
  v_den_gio := (v_den + 1)::timestamp at time zone v_mui;
  v_hom_nay := (now() at time zone v_mui)::date;

  select coalesce(sum(t.giay), 0), count(*) filter (where t.lan_thu = 1), count(*) filter (where t.lan_thu = 1 and t.dung)
  into v_gio, v_cau, v_dung
  from public.tra_loi t
  where t.be_id = v_be and t.luc >= v_tu_gio and t.luc < v_den_gio;

  select coalesce(jsonb_agg(d.ma_bai order by d.ma_bai), '[]'::jsonb) into v_vung
  from public.tien_do d where d.be_id = v_be and d.trang_thai = 'vung';

  select coalesce(jsonb_agg(x.ma_bai order by x.ma_bai), '[]'::jsonb) into v_can
  from (
    select d.ma_bai
    from public.tien_do d
    left join lateral (
      select l.so_cau, l.so_dung from public.luot_hoc l
      where l.be_id = d.be_id and l.ma_bai = d.ma_bai order by l.ket_thuc desc, l.id desc limit 1
    ) gc on true
    where d.be_id = v_be
      and ((gc.so_cau > 0 and gc.so_dung * 100 < 60 * gc.so_cau)
           or (d.trang_thai <> 'vung' and d.on_lai is not null and d.on_lai <= v_hom_nay))
  ) x;

  return jsonb_build_object('ok', true, 'gioHoc', v_gio, 'soCau', v_cau, 'soDung', v_dung, 'baiVung', v_vung, 'baiCanLuyen', v_can);
end
$$;
