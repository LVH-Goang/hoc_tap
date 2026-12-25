-- Thưởng tháng (chủ dự án chọn ngày 24/12/2026): mỗi khối một bé chăm học, quà là 30 ngày học hết mọi bài.
-- Không xếp hạng theo điểm vì điểm do máy của bé chấm (C15): bé nào học đủ 12 ngày trong tháng cũng đủ điều kiện, quản trị tự chọn.
-- Một ngày học = làm lần đầu ít nhất 10 câu, đúng cách đếm "Hôm nay" ở màn của bé. Tháng tính theo giờ Việt Nam.
-- Chỉ xét bé có phụ huynh bật tham gia. Phụ huynh khác chỉ thấy biệt danh, lớp và mã ngắn của bé được thưởng.

create table public.thuong_tham_gia (
  be_id uuid primary key references public.be (id) on delete cascade,
  -- Mã ngắn để phân biệt các bé trùng biệt danh. Ngẫu nhiên, không suy ra được gì về bé.
  ma integer not null unique check (ma between 1000 and 999999),
  luc timestamptz not null default now()
);
create table public.thuong_thang (
  thang date not null check (extract(day from thang) = 1),
  lop smallint not null check (lop between 1 and 5),
  be_id uuid not null references public.be (id) on delete cascade,
  ten text not null check (char_length(ten) between 1 and 20),
  ma integer not null,
  so_ngay smallint not null,
  het_han_luc timestamptz not null,
  luc timestamptz not null default now(),
  primary key (thang, lop)
);
create index thuong_thang_be_idx on public.thuong_thang (be_id);

alter table public.thuong_tham_gia enable row level security;
alter table public.thuong_thang enable row level security;
revoke all on public.thuong_tham_gia, public.thuong_thang from public, anon, authenticated, service_role;
-- Chỉ để tải dữ liệu của nhà mình về; danh sách công bố đi qua thuong_cua_toi
grant select on public.thuong_tham_gia, public.thuong_thang to authenticated;
create policy thuong_tham_gia_doc on public.thuong_tham_gia for select to authenticated
  using (be_id in (select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));
create policy thuong_thang_doc on public.thuong_thang for select to authenticated
  using (be_id in (select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));

create function public.thang_nay() returns date
language sql stable
set search_path = ''
as $$ select date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date $$;

-- so_ngay_hoc (nội bộ): số ngày học của một bé trong tháng
create function public.so_ngay_hoc(p_be uuid, p_thang date) returns integer
language sql stable
set search_path = ''
as $$
  select count(*)::int from (
    select 1 from public.tra_loi t
    where t.be_id = p_be and t.ngay >= p_thang and t.ngay < (p_thang + interval '1 month')::date and t.lan_thu = 1 and not t.tuong_tu
    group by t.ngay having count(*) >= 10) x
$$;

-- thuong_cua_toi (RPC): tiến độ tháng này của các bé nhà mình và các bé được thưởng gần đây.
-- SECURITY DEFINER vì phải đọc bé được thưởng của nhà khác: chỉ trả biệt danh, lớp, mã; bé rút tham gia thì không hiện nữa.
create function public.thuong_cua_toi() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gd uuid;
  v_gh boolean;
  v_nay date := public.thang_nay();
begin
  if auth.uid() is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false); end if;
  v_gh := public.ap_gioi_han('xem_don');
  if v_gh is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true); end if;
  select g.id into v_gd from public.gia_dinh g where g.chu_id = auth.uid();
  return jsonb_build_object('ok', true, 'thang', to_char(v_nay, 'YYYY-MM'),
    'be', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('beId', b.id, 'ten', b.biet_danh, 'conVat', b.con_vat, 'lop', b.lop, 'ma', t.ma,
               'soNgay', public.so_ngay_hoc(b.id, v_nay), 'soNgayTruoc', public.so_ngay_hoc(b.id, (v_nay - interval '1 month')::date))) order by b.tao_luc, b.id)
      from public.be b left join public.thuong_tham_gia t on t.be_id = b.id where b.gia_dinh_id = v_gd), '[]'::jsonb),
    'daTrao', coalesce((
      select jsonb_agg(jsonb_build_object('thang', to_char(h.thang, 'YYYY-MM'), 'lop', h.lop, 'ten', h.ten, 'ma', h.ma, 'cuaToi', b.gia_dinh_id = v_gd) order by h.thang desc, h.lop)
      from public.thuong_thang h join public.be b on b.id = h.be_id
      where h.thang >= (v_nay - interval '6 months')::date
        and (b.gia_dinh_id = v_gd or exists (select 1 from public.thuong_tham_gia t where t.be_id = h.be_id))), '[]'::jsonb));
end
$$;

-- thuong_dat_tham_gia (RPC): phụ huynh cho bé tham gia hoặc rút. Rút thì mã mất, tham gia lại có mã khác.
create function public.thuong_dat_tham_gia(p_be uuid, p_co boolean) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gd uuid;
  v_gh boolean;
  v_ma integer;
begin
  if auth.uid() is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false); end if;
  v_gh := public.ap_gioi_han('xem_don');
  if v_gh is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true); end if;
  select g.id into v_gd from public.gia_dinh g join public.be b on b.gia_dinh_id = g.id where g.chu_id = auth.uid() and b.id = p_be;
  if v_gd is null or p_co is null then return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với dữ liệu này.', false); end if;
  if not p_co then
    delete from public.thuong_tham_gia where be_id = p_be;
    return jsonb_build_object('ok', true);
  end if;
  if not public.da_dong_y(v_gd) then return public.loi_api('CHUA_DONG_Y', 'Phụ huynh chưa đồng ý lưu dữ liệu học.', false); end if;
  select t.ma into v_ma from public.thuong_tham_gia t where t.be_id = p_be;
  -- Bốn số trước cho dễ đọc; gần hết số thì sang sáu số
  for i in 1..60 loop
    exit when v_ma is not null;
    insert into public.thuong_tham_gia (be_id, ma)
    values (p_be, case when i <= 20 then 1000 + floor(random() * 9000)::int else 10000 + floor(random() * 990000)::int end)
    on conflict do nothing returning ma into v_ma;
    if v_ma is null then select t.ma into v_ma from public.thuong_tham_gia t where t.be_id = p_be; end if;
  end loop;
  if v_ma is null then return public.loi_api('LOI_MAY_CHU', 'Máy chủ gặp lỗi, thử lại sau.', true); end if;
  return jsonb_build_object('ok', true, 'ma', v_ma);
end
$$;

-- kiem_quan_tri (nội bộ): lỗi nếu người gọi không phải quản trị đã qua hai lớp, null nếu được
create function public.kiem_quan_tri() returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_gh boolean;
begin
  if auth.uid() is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false); end if;
  if public.vai_tro_hai_lop() is distinct from 'quan-tri' then return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false); end if;
  v_gh := public.ap_gioi_han('quan_tri');
  if v_gh is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true); end if;
  return null;
end
$$;

-- quan_tri_ds_thuong (RPC): bé đủ điều kiện của một tháng, kèm cách liên hệ phụ huynh. Chỉ quan-tri, bắt buộc aal2, ghi nhật ký.
-- SECURITY DEFINER vì đọc dữ liệu của nhiều nhà. Chỉ trả bé có phụ huynh bật tham gia, và chỉ số liệu cần để chọn.
create function public.quan_tri_ds_thuong(p_thang date) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
begin
  if v_loi is not null then return v_loi; end if;
  if p_thang is null or extract(day from p_thang) <> 1 or p_thang > public.thang_nay() then return public.loi_api('DU_LIEU_SAI', 'Tháng không đúng.', false); end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-thuong', to_char(p_thang, 'YYYY-MM'), '{}'::jsonb);
  return jsonb_build_object('ok', true, 'daHet', p_thang < public.thang_nay(),
    'ungVien', coalesce((
      select jsonb_agg(jsonb_build_object('beId', x.id, 'ten', x.biet_danh, 'lop', x.lop, 'ma', x.ma, 'soNgay', x.so_ngay, 'taiKhoan', x.tk, 'lienHe', x.lien_he,
               'daThuong', (select count(*) from public.thuong_thang h where h.be_id = x.id)) order by x.lop, x.so_ngay desc, x.ma)
      from (select b.id, b.biet_danh, b.lop, t.ma, public.so_ngay_hoc(b.id, p_thang) as so_ngay, coalesce(c.ten, u.email::text, '') as tk, coalesce(c.lien_he, '') as lien_he
            from public.thuong_tham_gia t join public.be b on b.id = t.be_id join public.gia_dinh g on g.id = b.gia_dinh_id
            join auth.users u on u.id = g.chu_id left join public.tai_khoan_cap c on c.user_id = u.id) x
      where x.so_ngay >= 12), '[]'::jsonb),
    'daTrao', coalesce((
      select jsonb_agg(jsonb_build_object('lop', h.lop, 'beId', h.be_id, 'ten', h.ten, 'ma', h.ma, 'soNgay', h.so_ngay) order by h.lop)
      from public.thuong_thang h where h.thang = p_thang), '[]'::jsonb));
end
$$;

-- quan_tri_trao_thuong (RPC): trao cho một bé, mỗi khối mỗi tháng một lần, chỉ khi tháng đã hết. Cộng 30 ngày vào hạn đang có của nhà đó.
create function public.quan_tri_trao_thuong(p_thang date, p_be uuid) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_be public.be;
  v_ma integer;
  v_so integer;
  v_het timestamptz;
begin
  if v_loi is not null then return v_loi; end if;
  if p_thang is null or extract(day from p_thang) <> 1 or p_thang >= public.thang_nay() then return public.loi_api('DU_LIEU_SAI', 'Hết tháng mới trao thưởng được.', false); end if;
  select b.* into v_be from public.be b where b.id = p_be;
  select t.ma into v_ma from public.thuong_tham_gia t where t.be_id = p_be;
  if v_be.id is null or v_ma is null then return public.loi_api('DU_LIEU_SAI', 'Bé này không còn tham gia.', false); end if;
  v_so := public.so_ngay_hoc(p_be, p_thang);
  if v_so < 12 then return public.loi_api('DU_LIEU_SAI', 'Bé này chưa học đủ 12 ngày trong tháng.', false); end if;
  perform pg_advisory_xact_lock(hashtext('trao_thuong'));
  if exists (select 1 from public.thuong_thang h where h.thang = p_thang and h.lop = v_be.lop) then
    return public.loi_api('DU_LIEU_SAI', 'Khối này đã trao thưởng tháng đó rồi.', false);
  end if;
  -- Giữ nguyên loại gói nhà đó đang có, chỉ cộng ngày
  insert into public.quyen_dung as q (gia_dinh_id, goi_id, het_han_luc, cap_nhat)
  select v_be.gia_dinh_id, g.id, now() + interval '30 days', now() from public.goi g where g.ma = 'thang'
  on conflict (gia_dinh_id) do update set het_han_luc = greatest(q.het_han_luc, now()) + interval '30 days', cap_nhat = now()
  returning q.het_han_luc into v_het;
  insert into public.thuong_thang (thang, lop, be_id, ten, ma, so_ngay, het_han_luc) values (p_thang, v_be.lop, p_be, btrim(v_be.biet_danh), v_ma, v_so, v_het);
  perform public.ghi_nhat_ky(auth.uid(), 'trao-thuong', v_be.gia_dinh_id::text, jsonb_build_object('thang', to_char(p_thang, 'YYYY-MM'), 'lop', v_be.lop, 'ma', v_ma, 'soNgay', v_so));
  return jsonb_build_object('ok', true, 'hetHanLuc', public.gio_iso(v_het));
end
$$;

revoke execute on function public.thang_nay() from public, anon, authenticated;
revoke execute on function public.so_ngay_hoc(uuid, date) from public, anon, authenticated;
revoke execute on function public.kiem_quan_tri() from public, anon, authenticated;
revoke execute on function public.thuong_cua_toi() from public, anon;
revoke execute on function public.thuong_dat_tham_gia(uuid, boolean) from public, anon;
revoke execute on function public.quan_tri_ds_thuong(date) from public, anon;
revoke execute on function public.quan_tri_trao_thuong(date, uuid) from public, anon;
grant execute on function public.thuong_cua_toi() to authenticated;
grant execute on function public.thuong_dat_tham_gia(uuid, boolean) to authenticated;
grant execute on function public.quan_tri_ds_thuong(date) to authenticated;
grant execute on function public.quan_tri_trao_thuong(date, uuid) to authenticated;
