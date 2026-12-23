-- Chặng 1B: các bảng gốc, ràng buộc, chỉ mục, RLS và quyền.
-- Nguyên tắc: bật RLS mọi bảng, mặc định từ chối; GRANT rõ ràng từng bảng (cấu hình auto_expose_new_tables = false).
-- Trình duyệt KHÔNG ghi thẳng: tien_do, tien_do_may, luot_hoc, tra_loi, khu_vuon, bai_hoc, cau_hoi, gioi_han.
-- Việc ghi các bảng đó đi qua hàm dong_bo_hoc_tap (security definer, tự kiểm tra chủ sở hữu) hoặc Edge Function.

-- Thu quyền mặc định thật chặt: hàm mới không tự cấp cho ai, bảng mới không tự mở cho vai trò của API.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;

-- ---------------------------------------------------------------------------------------------
-- Hàm dùng chung (chạy bằng quyền người gọi)
-- ---------------------------------------------------------------------------------------------

-- Giờ máy chủ, không tin giờ do trình duyệt gửi
create function public.dat_cap_nhat() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.cap_nhat := now();
  return new;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- gia_dinh: một dòng cho mỗi phụ huynh. Tạo bằng trigger khi đăng ký, xoá theo cascade khi xoá người dùng.
-- ---------------------------------------------------------------------------------------------
create table public.gia_dinh (
  id uuid primary key default gen_random_uuid(),
  chu_id uuid not null unique references auth.users (id) on delete cascade,
  tao_luc timestamptz not null default now()
);
alter table public.gia_dinh enable row level security;

create policy gia_dinh_doc on public.gia_dinh
  for select to authenticated
  using (chu_id = (select auth.uid()));

-- Mã gia đình của người đang gọi (null nếu chưa đăng nhập). Dùng làm giá trị mặc định, vẫn bị with check kiểm tra lại.
create function public.gia_dinh_cua_toi() returns uuid
language sql stable
set search_path = ''
as $$
  select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())
$$;

create function public.tao_gia_dinh_moi() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.gia_dinh (chu_id) values (new.id) on conflict (chu_id) do nothing;
  return new;
end
$$;

create trigger tao_gia_dinh_khi_dang_ky
  after insert on auth.users
  for each row execute function public.tao_gia_dinh_moi();

-- ---------------------------------------------------------------------------------------------
-- dong_y: chỉ thêm. Dòng mới nhất có dong_y = true là "đã đồng ý".
-- ---------------------------------------------------------------------------------------------
create table public.dong_y (
  id bigint generated always as identity primary key,
  gia_dinh_id uuid not null default public.gia_dinh_cua_toi() references public.gia_dinh (id) on delete cascade,
  phien_ban text not null check (char_length(phien_ban) between 1 and 20),
  dong_y boolean not null,
  luc timestamptz not null default now()
);
create index dong_y_gia_dinh_idx on public.dong_y (gia_dinh_id, id desc);
alter table public.dong_y enable row level security;

create policy dong_y_doc on public.dong_y
  for select to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

create policy dong_y_them on public.dong_y
  for insert to authenticated
  with check (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

-- Chống bấm liên tục: tối đa 10 dòng mỗi phút cho một gia đình
create function public.gioi_han_dong_y() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.dong_y d where d.gia_dinh_id = new.gia_dinh_id and d.luc > now() - interval '1 minute') >= 10 then
    raise exception 'QUA_NHIEU' using errcode = 'PT429', detail = 'Gọi quá nhanh, chờ một lát rồi thử lại.';
  end if;
  return new;
end
$$;
create trigger gioi_han_dong_y before insert on public.dong_y
  for each row execute function public.gioi_han_dong_y();

-- ---------------------------------------------------------------------------------------------
-- be: hồ sơ bé. Phụ huynh đọc, thêm, sửa, xoá bé của nhà mình. Xoá bé xoá thật mọi dữ liệu học (cascade).
-- ---------------------------------------------------------------------------------------------
create table public.be (
  id uuid primary key,
  gia_dinh_id uuid not null default public.gia_dinh_cua_toi() references public.gia_dinh (id) on delete cascade,
  biet_danh text not null check (char_length(btrim(biet_danh)) between 1 and 20),
  con_vat text not null check (char_length(con_vat) between 1 and 40),
  lop smallint not null check (lop between 1 and 5),
  am_thanh boolean not null default true,
  phut_moi_ngay integer check (phut_moi_ngay between 1 and 1440),
  tao_luc timestamptz not null default now(),
  cap_nhat timestamptz not null default now()
);
create index be_gia_dinh_idx on public.be (gia_dinh_id);
alter table public.be enable row level security;

create policy be_doc on public.be
  for select to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));
create policy be_them on public.be
  for insert to authenticated
  with check (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));
create policy be_sua on public.be
  for update to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())))
  with check (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));
create policy be_xoa on public.be
  for delete to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

create trigger be_dat_cap_nhat before insert or update on public.be
  for each row execute function public.dat_cap_nhat();

-- Không đổi chủ, không đổi mã; mỗi nhà tối đa 10 bé
create function public.bao_ve_be() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.gia_dinh_id is distinct from old.gia_dinh_id then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không đổi được mã hoặc chủ của hồ sơ bé.';
    end if;
  else
    if (select count(*) from public.be b where b.gia_dinh_id = new.gia_dinh_id) >= 10 then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Mỗi gia đình có tối đa 10 bé.';
    end if;
  end if;
  return new;
end
$$;
create trigger be_bao_ve before insert or update on public.be
  for each row execute function public.bao_ve_be();

-- ---------------------------------------------------------------------------------------------
-- Con trỏ đồng bộ chung cho luot_hoc và tra_loi (một dãy số nên một con trỏ đủ cho cả hai bảng)
-- ---------------------------------------------------------------------------------------------
create sequence public.seq_dong_bo as bigint;

-- ---------------------------------------------------------------------------------------------
-- luot_hoc: chỉ thêm
-- ---------------------------------------------------------------------------------------------
create table public.luot_hoc (
  id uuid primary key,
  be_id uuid not null references public.be (id) on delete cascade,
  ma_bai text not null check (ma_bai ~ '^[A-Za-z0-9_-]{1,20}$'),
  bat_dau timestamptz not null check (bat_dau >= timestamptz '2024-01-01 00:00:00+00'),
  ket_thuc timestamptz not null,
  so_cau smallint not null check (so_cau between 0 and 100),
  so_dung smallint not null,
  seq bigint not null default nextval('public.seq_dong_bo'),
  check (ket_thuc >= bat_dau and ket_thuc - bat_dau <= interval '2 days'),
  check (so_dung between 0 and so_cau)
);
create index luot_hoc_be_seq_idx on public.luot_hoc (be_id, seq);
create index luot_hoc_be_bai_idx on public.luot_hoc (be_id, ma_bai, ket_thuc desc);
alter table public.luot_hoc enable row level security;

create policy luot_hoc_doc on public.luot_hoc
  for select to authenticated
  using (be_id in (
    select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- tra_loi: chỉ thêm. KHÔNG có khoá ngoại luot_id sang luot_hoc: câu trả lời được gửi khi đang làm,
-- còn dòng lượt học chỉ ghi khi xong lượt, và bé có thể bỏ dở lượt.
-- ---------------------------------------------------------------------------------------------
create table public.tra_loi (
  id uuid primary key,
  be_id uuid not null references public.be (id) on delete cascade,
  luot_id uuid not null,
  ma_bai text not null check (ma_bai ~ '^[A-Za-z0-9_-]{1,20}$'),
  mau text not null check (char_length(mau) between 1 and 80),
  muc_do smallint not null check (muc_do between 1 and 3),
  hat_giong integer not null,
  dap_an_be text not null check (char_length(dap_an_be) <= 200),
  dung boolean not null,
  lan_thu smallint not null check (lan_thu between 1 and 100),
  tuong_tu boolean not null default false,
  luc timestamptz not null check (luc >= timestamptz '2024-01-01 00:00:00+00'),
  ngay date not null check (ngay between date '2024-01-01' and date '2100-01-01'),
  giay integer not null check (giay between 0 and 86400),
  seq bigint not null default nextval('public.seq_dong_bo')
);
create index tra_loi_be_seq_idx on public.tra_loi (be_id, seq);
create index tra_loi_be_ngay_idx on public.tra_loi (be_id, ngay);
create index tra_loi_be_luc_idx on public.tra_loi (be_id, luc);
create index tra_loi_be_bai_idx on public.tra_loi (be_id, ma_bai);
create index tra_loi_luot_idx on public.tra_loi (luot_id);
alter table public.tra_loi enable row level security;

create policy tra_loi_doc on public.tra_loi
  for select to authenticated
  using (be_id in (
    select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- tien_do: suy ra từ luot_hoc và tra_loi (hàm tinh_lai_tien_do). Trình duyệt chỉ đọc.
-- Không có dòng cho bài nào = bài còn "Mới".
-- ---------------------------------------------------------------------------------------------
create table public.tien_do (
  be_id uuid not null references public.be (id) on delete cascade,
  ma_bai text not null check (ma_bai ~ '^[A-Za-z0-9_-]{1,20}$'),
  trang_thai text not null check (trang_thai in ('moi', 'dang-luyen', 'vung')),
  on_lai date check (on_lai between date '2024-01-01' and date '2100-01-01'),
  cap_nhat timestamptz not null default now(),
  primary key (be_id, ma_bai)
);
alter table public.tien_do enable row level security;
create policy tien_do_doc on public.tien_do
  for select to authenticated
  using (be_id in (
    select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- tien_do_may: bản chụp TienDo của từng máy, để các máy khác gộp bằng gopTienDo. Trình duyệt chỉ đọc.
-- ---------------------------------------------------------------------------------------------
create table public.tien_do_may (
  be_id uuid not null references public.be (id) on delete cascade,
  may_id uuid not null,
  du_lieu jsonb not null check (jsonb_typeof(du_lieu) = 'object' and octet_length(du_lieu::text) <= 262144),
  cap_nhat timestamptz not null default now(),
  primary key (be_id, may_id)
);
alter table public.tien_do_may enable row level security;
create policy tien_do_may_doc on public.tien_do_may
  for select to authenticated
  using (be_id in (
    select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- khu_vuon: sổ ghi nhận và tiêu sao. Chỉ đọc cho chủ; chưa có hàm ghi (chặng 4).
-- ---------------------------------------------------------------------------------------------
create table public.khu_vuon (
  id uuid primary key default gen_random_uuid(),
  be_id uuid not null references public.be (id) on delete cascade,
  loai text not null check (loai in ('nhan', 'tieu')),
  so integer not null check (so > 0),
  ly_do text not null check (char_length(ly_do) <= 200),
  luc timestamptz not null default now()
);
create index khu_vuon_be_idx on public.khu_vuon (be_id, luc);
alter table public.khu_vuon enable row level security;
create policy khu_vuon_doc on public.khu_vuon
  for select to authenticated
  using (be_id in (
    select b.id from public.be b join public.gia_dinh g on g.id = b.gia_dinh_id where g.chu_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- bai_hoc, cau_hoi: nội dung. Mọi người (kể cả khách) đọc được bản đã duyệt và miễn phí. Không ai ghi từ trình duyệt.
-- Bản trả phí chưa mở ở chặng 1B (chặng 6 thêm chính sách theo gói).
-- ---------------------------------------------------------------------------------------------
create table public.bai_hoc (
  ma text not null check (ma ~ '^[A-Za-z0-9_-]{1,20}$'),
  phien_ban integer not null check (phien_ban >= 1),
  trang_thai text not null default 'cho-duyet' check (trang_thai in ('cho-duyet', 'da-duyet')),
  noi_dung jsonb not null,
  mien_phi boolean not null default false,
  cap_nhat timestamptz not null default now(),
  primary key (ma, phien_ban)
);
alter table public.bai_hoc enable row level security;
create policy bai_hoc_doc on public.bai_hoc
  for select to anon, authenticated
  using (trang_thai = 'da-duyet' and mien_phi);
create trigger bai_hoc_dat_cap_nhat before insert or update on public.bai_hoc
  for each row execute function public.dat_cap_nhat();

create table public.cau_hoi (
  ma text not null check (char_length(ma) between 1 and 60),
  phien_ban integer not null check (phien_ban >= 1),
  ma_bai text not null check (ma_bai ~ '^[A-Za-z0-9_-]{1,20}$'),
  trang_thai text not null default 'cho-duyet' check (trang_thai in ('cho-duyet', 'da-duyet')),
  noi_dung jsonb not null,
  mien_phi boolean not null default false,
  cap_nhat timestamptz not null default now(),
  primary key (ma, phien_ban)
);
create index cau_hoi_bai_idx on public.cau_hoi (ma_bai);
alter table public.cau_hoi enable row level security;
create policy cau_hoi_doc on public.cau_hoi
  for select to anon, authenticated
  using (trang_thai = 'da-duyet' and mien_phi);
create trigger cau_hoi_dat_cap_nhat before insert or update on public.cau_hoi
  for each row execute function public.dat_cap_nhat();

-- ---------------------------------------------------------------------------------------------
-- gioi_han: bộ đếm giới hạn tần suất. Không ai đọc ghi từ trình duyệt; chỉ hàm ap_gioi_han (security definer) dùng.
-- ---------------------------------------------------------------------------------------------
create table public.gioi_han (
  user_id uuid not null references auth.users (id) on delete cascade,
  khoa text not null check (char_length(khoa) <= 40),
  cua_so timestamptz not null default now(),
  so_lan integer not null default 0,
  primary key (user_id, khoa)
);
alter table public.gioi_han enable row level security;

-- ---------------------------------------------------------------------------------------------
-- Quyền (GRANT rõ ràng). Không có dòng nào cho anon trừ nội dung đã duyệt.
-- ---------------------------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.gia_dinh to authenticated;
grant select on public.dong_y to authenticated;
grant insert (gia_dinh_id, phien_ban, dong_y) on public.dong_y to authenticated;
grant select, delete on public.be to authenticated;
grant insert (id, gia_dinh_id, biet_danh, con_vat, lop, am_thanh, phut_moi_ngay) on public.be to authenticated;
-- id có trong danh sách vì upsert (ON CONFLICT DO UPDATE) ghi lại mọi cột đã gửi; trigger bao_ve_be chặn việc đổi id và chủ thật sự
grant update (id, biet_danh, con_vat, lop, am_thanh, phut_moi_ngay) on public.be to authenticated;
grant select on public.luot_hoc, public.tra_loi, public.tien_do, public.tien_do_may, public.khu_vuon to authenticated;
grant select on public.bai_hoc, public.cau_hoi to anon, authenticated;

revoke execute on function public.dat_cap_nhat() from public, anon, authenticated;
revoke execute on function public.tao_gia_dinh_moi() from public, anon, authenticated;
revoke execute on function public.gioi_han_dong_y() from public, anon, authenticated;
revoke execute on function public.bao_ve_be() from public, anon, authenticated;
revoke execute on function public.gia_dinh_cua_toi() from public, anon;
grant execute on function public.gia_dinh_cua_toi() to authenticated;
