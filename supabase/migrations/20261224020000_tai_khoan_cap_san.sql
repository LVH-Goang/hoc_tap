-- Tài khoản do quản trị cấp sẵn cho phụ huynh: tên đăng nhập + mật khẩu, không cần email (chủ dự án chọn ngày 24/12/2026).
-- Auth của Supabase bắt buộc có email, nên tên được ghép với tên miền .invalid (RFC 2606): không bao giờ có thật, thư không tới ai.
-- Mật khẩu do Edge `quan-tri-tai-khoan` tạo, chỉ hiện một lần. Bảng này và nhật ký không lưu mật khẩu.

create table public.tai_khoan_cap (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ten text not null unique check (ten ~ '^[a-z0-9][a-z0-9._-]{2,29}$'),
  -- Để quản trị nhớ tài khoản của nhà nào. Màn hình nhắc không ghi thông tin của bé.
  ghi_chu text not null default '' check (char_length(ghi_chu) <= 120),
  tao_luc timestamptz not null default now(),
  dat_lai_luc timestamptz
);
-- Không chính sách, không GRANT: chỉ đi qua các hàm dưới đây
alter table public.tai_khoan_cap enable row level security;
revoke all on public.tai_khoan_cap from public, anon, authenticated, service_role;

-- quan_tri_ghi_tai_khoan (nội bộ, Edge gọi bằng khoá dịch vụ): ghi tài khoản vừa tạo và nhật ký. Tự kiểm vai trò lần nữa.
create function public.quan_tri_ghi_tai_khoan(p_nguoi uuid, p_user uuid, p_ten text, p_ghi_chu text, p_vip boolean) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gd uuid;
begin
  if public.vai_tro_cua(p_nguoi) is distinct from 'quan-tri' then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  select g.id into v_gd from public.gia_dinh g where g.chu_id = p_user;
  if v_gd is null then
    return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tài khoản này.', false);
  end if;
  insert into public.tai_khoan_cap (user_id, ten, ghi_chu) values (p_user, p_ten, btrim(coalesce(p_ghi_chu, '')));
  perform public.ghi_nhat_ky(p_nguoi, 'cap-tai-khoan', v_gd::text, '{}'::jsonb);
  if p_vip then perform public.ghi_vip(p_nguoi, v_gd, true); end if;
  return jsonb_build_object('ok', true, 'giaDinhId', v_gd);
end
$$;

-- quan_tri_ghi_dat_lai (nội bộ, Edge gọi bằng khoá dịch vụ, TRƯỚC khi đổi mật khẩu): chỉ nhận tài khoản cấp sẵn, nên không ai
-- đổi được mật khẩu của người tự đăng ký hay của quản trị qua đường này. Đăng xuất mọi máy đang dùng tài khoản đó.
create function public.quan_tri_ghi_dat_lai(p_nguoi uuid, p_user uuid) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_ten text;
begin
  if public.vai_tro_cua(p_nguoi) is distinct from 'quan-tri' then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  update public.tai_khoan_cap set dat_lai_luc = now()
   where user_id = p_user and public.vai_tro_cua(p_user) is null
   returning ten into v_ten;
  if v_ten is null then
    return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tài khoản cấp sẵn này.', false);
  end if;
  delete from auth.sessions where user_id = p_user;
  perform public.ghi_nhat_ky(p_nguoi, 'dat-lai-mat-khau', p_user::text, '{}'::jsonb);
  return jsonb_build_object('ok', true, 'ten', v_ten);
end
$$;

-- ---------------------------------------------------------------------------------------------
-- VIP: nhà được quản trị tích thì học hết như có gói, không có ngày hết hạn, cho tới khi bỏ tích. Không đụng tới gói đã mua.
-- ---------------------------------------------------------------------------------------------
create table public.vip (
  gia_dinh_id uuid primary key references public.gia_dinh (id) on delete cascade,
  tao_luc timestamptz not null default now()
);
alter table public.vip enable row level security;
revoke all on public.vip from public, anon, authenticated, service_role;
grant select on public.vip to authenticated;
create policy vip_doc on public.vip
  for select to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

-- Hai hàm dưới chạy bằng quyền người gọi như cũ, chỉ thêm nhánh VIP
create or replace function public.con_goi_cua_toi() returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.quyen_dung q
    where q.gia_dinh_id = public.gia_dinh_cua_toi() and q.het_han_luc > now())
  or exists (select 1 from public.vip v where v.gia_dinh_id = public.gia_dinh_cua_toi())
$$;

create or replace function public.quyen_dung_cua_toi() returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_het timestamptz;
  v_vip boolean;
begin
  if (select auth.uid()) is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  select exists (select 1 from public.vip v where v.gia_dinh_id = public.gia_dinh_cua_toi()) into v_vip;
  select q.het_han_luc into v_het from public.quyen_dung q where q.gia_dinh_id = public.gia_dinh_cua_toi() and q.het_han_luc > now();
  if v_vip then
    return jsonb_strip_nulls(jsonb_build_object('ok', true, 'conGoi', true, 'vip', true, 'hetHanLuc', public.gio_iso(v_het), 'sapHet', false));
  elsif v_het is null then
    return jsonb_build_object('ok', true, 'conGoi', false, 'sapHet', false);
  end if;
  return jsonb_build_object('ok', true, 'conGoi', true, 'hetHanLuc', public.gio_iso(v_het),
                            'sapHet', v_het <= now() + interval '7 days');
end
$$;

-- Bật hoặc tắt VIP kèm nhật ký. Nội bộ: hai hàm quản trị ở dưới đã kiểm quyền trước khi gọi. Gọi lặp không ghi nhật ký lần hai.
create function public.ghi_vip(p_nguoi uuid, p_gia_dinh uuid, p_vip boolean) returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_vip then insert into public.vip (gia_dinh_id) values (p_gia_dinh) on conflict do nothing;
  else delete from public.vip where gia_dinh_id = p_gia_dinh; end if;
  if found then
    perform public.ghi_nhat_ky(p_nguoi, case when p_vip then 'bat-vip' else 'tat-vip' end, p_gia_dinh::text, '{}'::jsonb);
  end if;
end
$$;

-- quan_tri_dat_vip (RPC): chỉ quan-tri, bắt buộc aal2.
create function public.quan_tri_dat_vip(p_gia_dinh uuid, p_vip boolean) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_gh boolean;
begin
  if v_uid is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  if public.vai_tro_hai_lop() is distinct from 'quan-tri' then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  v_gh := public.ap_gioi_han('quan_tri');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  if p_vip is null or not exists (select 1 from public.gia_dinh g where g.id = p_gia_dinh) then
    return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy tài khoản này.', false);
  end if;
  perform public.ghi_vip(v_uid, p_gia_dinh, p_vip);
  return jsonb_build_object('ok', true);
end
$$;

-- quan_tri_ds_tai_khoan (RPC): danh sách phụ huynh để cấp gói, tích VIP. Chỉ quan-tri, bắt buộc aal2, ghi nhật ký. goi = { tuKhoa }.
-- SECURITY DEFINER vì đọc auth.users: người tự đăng ký hiện bằng email (chỉ email đã xác minh). Không trả gì về bé.
create function public.quan_tri_ds_tai_khoan(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gh boolean;
  v_khoa text := lower(btrim(left(coalesce(goi ->> 'tuKhoa', ''), 60)));
begin
  if auth.uid() is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  if public.vai_tro_hai_lop() is distinct from 'quan-tri' then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  v_gh := public.ap_gioi_han('quan_tri');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-tai-khoan', 'gia_dinh', '{}'::jsonb);
  return jsonb_build_object('ok', true, 'taiKhoan', coalesce((
    select jsonb_agg(x.j order by x.tao_luc desc, x.ten)
    from (
      select t.tao_luc, t.ten, jsonb_strip_nulls(jsonb_build_object(
               'id', u.id, 'ten', t.ten, 'ghiChu', t.ghi_chu, 'giaDinhId', g.id, 'capSan', t.cap_san,
               'vip', exists (select 1 from public.vip v where v.gia_dinh_id = g.id),
               'taoLuc', public.gio_iso(t.tao_luc),
               'goiHetHanLuc', (select public.gio_iso(max(q.het_han_luc)) from public.quyen_dung q where q.gia_dinh_id = g.id))) as j
      from auth.users u join public.gia_dinh g on g.chu_id = u.id
      left join public.tai_khoan_cap c on c.user_id = u.id
      cross join lateral (select coalesce(c.ten, u.email::text, '') as ten, coalesce(c.ghi_chu, '') as ghi_chu,
                                 c.user_id is not null as cap_san, coalesce(c.tao_luc, u.created_at) as tao_luc) t
      where u.email_confirmed_at is not null and public.vai_tro_cua(u.id) is null
        and (v_khoa = '' or position(v_khoa in lower(t.ten || ' ' || t.ghi_chu)) > 0)
      order by t.tao_luc desc, t.ten
      limit 200) x), '[]'::jsonb));
end
$$;

revoke execute on function public.quan_tri_ghi_tai_khoan(uuid, uuid, text, text, boolean) from public, anon, authenticated;
revoke execute on function public.ghi_vip(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.quan_tri_dat_vip(uuid, boolean) from public, anon;
grant execute on function public.quan_tri_dat_vip(uuid, boolean) to authenticated;
revoke execute on function public.quan_tri_ghi_dat_lai(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.quan_tri_ds_tai_khoan(jsonb) from public, anon;
grant execute on function public.quan_tri_ghi_tai_khoan(uuid, uuid, text, text, boolean) to service_role;
grant execute on function public.quan_tri_ghi_dat_lai(uuid, uuid) to service_role;
grant execute on function public.quan_tri_ds_tai_khoan(jsonb) to authenticated;
