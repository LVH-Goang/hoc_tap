-- Phụ huynh tự đăng ký bằng tên đăng nhập và mật khẩu, không cần email hay mã (chủ dự án chọn ngày 24/12/2026).
-- Dùng chung bảng tai_khoan_cap với tài khoản do quản trị cấp: cả hai loại đều đăng nhập bằng tên và đều nhờ quản trị đặt lại mật khẩu.
alter table public.tai_khoan_cap
  add column tu_dang_ky boolean not null default false,
  -- Số Zalo hoặc điện thoại phụ huynh tự ghi, không bắt buộc: để quản trị đối chiếu trước khi đặt lại mật khẩu
  add column lien_he text not null default '' check (char_length(lien_he) <= 60);

-- Phụ huynh đọc được những gì mình đã khai (dùng ở file tải dữ liệu). ghi_chu là lời của quản trị nên không cấp.
grant select (user_id, ten, lien_he, tao_luc) on public.tai_khoan_cap to authenticated;
create policy tai_khoan_cap_doc on public.tai_khoan_cap
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Chặn đăng ký hàng loạt. noi: mã băm có khoá của địa chỉ mạng, không phải địa chỉ thật; tự xoá sau một ngày.
create table public.luot_dang_ky (
  id bigint generated always as identity primary key,
  noi text not null check (char_length(noi) = 64),
  luc timestamptz not null default now()
);
create index luot_dang_ky_luc_idx on public.luot_dang_ky (luc);
alter table public.luot_dang_ky enable row level security;
revoke all on public.luot_dang_ky from public, anon, authenticated, service_role;

-- xin_dang_ky (nội bộ, Edge dang-ky): true nếu còn lượt. Mỗi nơi 5 lượt một giờ (cả nhà hay cả lớp có thể chung một mạng), cả web 300 lượt một giờ.
create function public.xin_dang_ky(p_noi text) returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('xin_dang_ky')); -- hai lượt cùng lúc không cùng lọt qua giới hạn
  delete from public.luot_dang_ky where luc < now() - interval '1 day';
  if (select count(*) from public.luot_dang_ky where noi = p_noi and luc > now() - interval '1 hour') >= 5
     or (select count(*) from public.luot_dang_ky where luc > now() - interval '1 hour') >= 300 then
    return false;
  end if;
  insert into public.luot_dang_ky (noi) values (p_noi);
  return true;
end
$$;

-- ghi_dang_ky (nội bộ, Edge dang-ky): ghi tên của tài khoản vừa tạo
create function public.ghi_dang_ky(p_user uuid, p_ten text, p_lien_he text) returns void
language sql security definer
set search_path = ''
as $$
  insert into public.tai_khoan_cap (user_id, ten, lien_he, tu_dang_ky) values (p_user, p_ten, btrim(coalesce(p_lien_he, '')), true)
$$;

create or replace function public.quan_tri_ds_tai_khoan(goi jsonb) returns jsonb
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
               'id', u.id, 'ten', t.ten, 'ghiChu', t.ghi_chu, 'lienHe', t.lien_he, 'giaDinhId', g.id,
               'coTen', t.co_ten, 'tuDangKy', t.tu_dang_ky,
               'vip', exists (select 1 from public.vip v where v.gia_dinh_id = g.id),
               'taoLuc', public.gio_iso(t.tao_luc),
               'goiHetHanLuc', (select public.gio_iso(max(q.het_han_luc)) from public.quyen_dung q where q.gia_dinh_id = g.id))) as j
      from auth.users u join public.gia_dinh g on g.chu_id = u.id
      left join public.tai_khoan_cap c on c.user_id = u.id
      cross join lateral (select coalesce(c.ten, u.email::text, '') as ten, coalesce(c.ghi_chu, '') as ghi_chu, coalesce(c.lien_he, '') as lien_he,
                                 c.user_id is not null as co_ten, coalesce(c.tu_dang_ky, true) as tu_dang_ky, coalesce(c.tao_luc, u.created_at) as tao_luc) t
      where u.email_confirmed_at is not null and public.vai_tro_cua(u.id) is null
        and (v_khoa = '' or position(v_khoa in lower(t.ten || ' ' || t.ghi_chu || ' ' || t.lien_he)) > 0)
      order by t.tao_luc desc, t.ten
      limit 200) x), '[]'::jsonb));
end
$$;

revoke execute on function public.xin_dang_ky(text) from public, anon, authenticated;
revoke execute on function public.ghi_dang_ky(uuid, text, text) from public, anon, authenticated;
grant execute on function public.xin_dang_ky(text) to service_role;
grant execute on function public.ghi_dang_ky(uuid, text, text) to service_role;
