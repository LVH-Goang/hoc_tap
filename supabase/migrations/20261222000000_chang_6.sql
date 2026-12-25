-- Chặng 6 (C14, C15): gói học, đơn hàng, giao dịch, quyền dùng, quản trị, nhật ký quản trị.
-- Nguyên tắc:
--   * Mọi bảng bật RLS, mặc định từ chối. Trình duyệt KHÔNG ghi thẳng goi, don_hang, giao_dich, quyen_dung,
--     vai_tro_quan_tri, nhat_ky_quan_tri. Việc ghi đi qua hàm security definer hoặc Edge Function (khoá dịch vụ).
--   * Số tiền do máy chủ lấy từ bảng goi; trigger bao_ve_don chặn đổi số tiền sau khi tạo.
--   * Chỉ mở gói khi thông báo từ cổng đã qua kiểm tra chữ ký (Edge) và khớp mã đơn, số tiền, hạn đơn (hàm xu_ly_thong_bao_cong).
--   * Không có cột nào lưu số thẻ hay thông tin ngân hàng của người trả.
--   * Hết hạn gói chỉ khoá nội dung trả phí (chính sách đọc bài). Không động tới tien_do, luot_hoc, tra_loi.
-- Kiểm: npx supabase db reset, npx supabase test db, rồi node scripts/thu-edge-chang-6.mjs (ba Edge Function, cổng giả lập).

-- ---------------------------------------------------------------------------------------------
-- Giới hạn tần suất: thêm khoá tao_don, xem_don, quan_tri (migration mới, không sửa file cũ)
-- ---------------------------------------------------------------------------------------------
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
revoke execute on function public.ap_gioi_han(text) from public, anon;
grant execute on function public.ap_gioi_han(text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- goi: các gói bán. Chỉ đọc cho người đã đăng nhập. Không ai ghi từ trình duyệt (chủ dự án đổi giá bằng migration mới).
-- ---------------------------------------------------------------------------------------------
create table public.goi (
  id uuid primary key default gen_random_uuid(),
  ma text not null unique check (ma in ('mien-phi', 'thang', 'nam')),
  ten text not null check (char_length(ten) between 1 and 60),
  gia integer not null check (gia >= 0),
  so_ngay integer not null check (so_ngay >= 0),
  hoan_tien text not null check (char_length(hoan_tien) between 1 and 500),
  mo_ta jsonb not null default '[]'::jsonb check (jsonb_typeof(mo_ta) = 'array'),
  dang_ban boolean not null default true,
  check ((ma = 'mien-phi' and gia = 0 and so_ngay = 0) or (ma <> 'mien-phi' and gia > 0 and so_ngay > 0))
);
alter table public.goi enable row level security;
create policy goi_doc on public.goi
  for select to authenticated
  using (dang_ban);

-- Giá và lời hoàn tiền dưới đây là bản mẫu, chủ dự án duyệt lại trước khi bán thật.
insert into public.goi (id, ma, ten, gia, so_ngay, hoan_tien, mo_ta) values
  ('00000000-0000-4000-8000-0000000000a1', 'mien-phi', 'Miễn phí', 0, 0,
   'Không thu tiền nên không có hoàn tiền.',
   '["Các bài đã duyệt dành cho học miễn phí","Học thử không cần tài khoản","Tiến độ lưu trên máy, đồng bộ khi có tài khoản"]'::jsonb),
  ('00000000-0000-4000-8000-0000000000a2', 'thang', 'Gói tháng', 69000, 30,
   'Hoàn lại toàn bộ tiền nếu phụ huynh báo trong 7 ngày đầu kể từ ngày trả.',
   '["Mở toàn bộ bài trả phí đã duyệt trong 30 ngày","Không tự gia hạn, sắp hết hạn sẽ nhắc phụ huynh","Hết hạn vẫn giữ tiến độ và xem được báo cáo cũ"]'::jsonb),
  ('00000000-0000-4000-8000-0000000000a3', 'nam', 'Gói năm', 590000, 365,
   'Hoàn lại toàn bộ tiền nếu phụ huynh báo trong 7 ngày đầu kể từ ngày trả.',
   '["Mở toàn bộ bài trả phí đã duyệt trong 365 ngày","Tiết kiệm hơn gói tháng","Không tự gia hạn, sắp hết hạn sẽ nhắc phụ huynh","Hết hạn vẫn giữ tiến độ và xem được báo cáo cũ"]'::jsonb);

-- ---------------------------------------------------------------------------------------------
-- don_hang: do máy chủ tạo (hàm tao_don, chỉ service_role gọi). Phụ huynh chỉ đọc đơn của nhà mình.
-- ---------------------------------------------------------------------------------------------
create table public.don_hang (
  id uuid primary key default gen_random_uuid(),
  ma_don text not null unique check (ma_don ~ '^KV-[0-9A-F]{10}$'),
  gia_dinh_id uuid not null references public.gia_dinh (id) on delete cascade,
  goi_id uuid not null references public.goi (id),
  so_tien integer not null check (so_tien > 0),
  trang_thai text not null default 'cho-tra' check (trang_thai in ('cho-tra', 'da-tra', 'het-han', 'cho-kiem-tra')),
  khoa_chong_lap text not null check (khoa_chong_lap ~ '^[A-Za-z0-9_-]{8,64}$'),
  tao_luc timestamptz not null default now(),
  het_han_thanh_toan_luc timestamptz not null,
  goi_het_han_luc timestamptz,
  ly_do_cho_kiem_tra text check (char_length(ly_do_cho_kiem_tra) <= 300),
  unique (gia_dinh_id, khoa_chong_lap),
  check (het_han_thanh_toan_luc > tao_luc),
  check (trang_thai <> 'da-tra' or goi_het_han_luc is not null)
);
create index don_hang_gia_dinh_idx on public.don_hang (gia_dinh_id, tao_luc desc);
create index don_hang_trang_thai_idx on public.don_hang (trang_thai) where trang_thai in ('cho-tra', 'cho-kiem-tra');
alter table public.don_hang enable row level security;
create policy don_hang_doc on public.don_hang
  for select to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

-- Bảo vệ đơn ở tầng bảng (kể cả hàm security definer cũng không vượt qua được):
--   * lúc tạo: số tiền phải đúng bằng giá gói, trạng thái phải là cho-tra;
--   * lúc sửa: không đổi mã, chủ, gói, số tiền, khoá, giờ tạo, hạn trả; trạng thái chỉ đi theo các bước hợp lệ.
--     Đơn đã hết hạn không bao giờ thành da-tra (đến trễ phải qua cho-kiem-tra rồi người xử lý).
create function public.bao_ve_don() returns trigger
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
    or (old.trang_thai = 'het-han' and new.trang_thai = 'cho-kiem-tra')
    or (old.trang_thai = 'cho-kiem-tra' and new.trang_thai = 'da-tra')) then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không chuyển được trạng thái đơn như vậy.';
  end if;
  return new;
end
$$;
create trigger don_hang_bao_ve before insert or update on public.don_hang
  for each row execute function public.bao_ve_don();

-- ---------------------------------------------------------------------------------------------
-- giao_dich: mỗi thông báo hợp lệ (đúng chữ ký) từ cổng. ma_giao_dich duy nhất nên gửi lặp chỉ xử lý một lần.
-- don_id có thể trống khi cổng báo một mã đơn không tồn tại: giữ lại để người xử lý xem.
-- Không lưu số thẻ, tên chủ thẻ hay thông tin ngân hàng.
-- ---------------------------------------------------------------------------------------------
create table public.giao_dich (
  id bigint generated always as identity primary key,
  ma_giao_dich text not null unique check (ma_giao_dich ~ '^[A-Za-z0-9_.:-]{1,64}$'),
  don_id uuid references public.don_hang (id) on delete cascade,
  ma_don_nhan text not null check (char_length(ma_don_nhan) <= 40),
  so_tien bigint not null check (so_tien >= 0),
  ket_qua text not null check (ket_qua in ('da-mo-goi', 'cho-kiem-tra')),
  ly_do text check (char_length(ly_do) <= 300),
  da_xu_ly boolean not null default false,
  luc timestamptz not null default now()
);
create index giao_dich_don_idx on public.giao_dich (don_id);
create index giao_dich_cho_idx on public.giao_dich (luc) where ket_qua = 'cho-kiem-tra' and not da_xu_ly;
alter table public.giao_dich enable row level security;

-- ---------------------------------------------------------------------------------------------
-- quyen_dung: mỗi nhà một dòng, hạn gói trả phí. Không có dòng hoặc đã quá hạn = chỉ dùng phần miễn phí.
-- ---------------------------------------------------------------------------------------------
create table public.quyen_dung (
  gia_dinh_id uuid primary key references public.gia_dinh (id) on delete cascade,
  goi_id uuid not null references public.goi (id),
  het_han_luc timestamptz not null,
  cap_nhat timestamptz not null default now()
);
alter table public.quyen_dung enable row level security;
create policy quyen_dung_doc on public.quyen_dung
  for select to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- vai_tro_quan_tri: ai là quản trị hoặc giáo viên. Chỉ chủ dự án đặt bằng SQL hoặc khoá dịch vụ.
-- Không có chính sách và không có GRANT: người dùng không tự thành quản trị được.
-- ---------------------------------------------------------------------------------------------
create table public.vai_tro_quan_tri (
  user_id uuid primary key references auth.users (id) on delete cascade,
  vai_tro text not null check (vai_tro in ('quan-tri', 'giao-vien')),
  tao_luc timestamptz not null default now()
);
alter table public.vai_tro_quan_tri enable row level security;

-- ---------------------------------------------------------------------------------------------
-- nhat_ky_quan_tri: chỉ thêm. Không khoá ngoại sang auth.users để xoá tài khoản không sửa được nhật ký.
-- chi_tiet chỉ chứa mã (uuid, mã bài), không chứa email hay biệt danh.
-- ---------------------------------------------------------------------------------------------
create table public.nhat_ky_quan_tri (
  id bigint generated always as identity primary key,
  nguoi_id uuid not null,
  hanh_dong text not null check (char_length(hanh_dong) between 1 and 40),
  doi_tuong text not null check (char_length(doi_tuong) <= 80),
  chi_tiet jsonb not null default '{}'::jsonb check (jsonb_typeof(chi_tiet) = 'object'),
  luc timestamptz not null default now()
);
create index nhat_ky_quan_tri_luc_idx on public.nhat_ky_quan_tri (luc desc);
alter table public.nhat_ky_quan_tri enable row level security;

create function public.chan_sua_nhat_ky() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'KHONG_CO_QUYEN' using errcode = 'PT403', detail = 'Nhật ký quản trị chỉ được thêm, không sửa hay xoá.';
end
$$;
create trigger nhat_ky_quan_tri_chi_them before update or delete on public.nhat_ky_quan_tri
  for each row execute function public.chan_sua_nhat_ky();

-- ---------------------------------------------------------------------------------------------
-- Bài học và câu hỏi: thêm trạng thái tra-lai, ghi chú duyệt; chính sách đọc bài trả phí khi còn gói
-- ---------------------------------------------------------------------------------------------
alter table public.bai_hoc drop constraint if exists bai_hoc_trang_thai_check;
alter table public.bai_hoc add constraint bai_hoc_trang_thai_check check (trang_thai in ('cho-duyet', 'da-duyet', 'tra-lai'));
alter table public.bai_hoc add column ghi_chu_duyet text check (char_length(ghi_chu_duyet) <= 500);
alter table public.bai_hoc add column nguoi_duyet uuid;
alter table public.bai_hoc add column duyet_luc timestamptz;

alter table public.cau_hoi drop constraint if exists cau_hoi_trang_thai_check;
alter table public.cau_hoi add constraint cau_hoi_trang_thai_check check (trang_thai in ('cho-duyet', 'da-duyet', 'tra-lai'));

-- Nhà của người gọi còn gói trả phí không. Chạy bằng quyền người gọi: quyen_dung chỉ cho thấy dòng của nhà mình.
create function public.con_goi_cua_toi() returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.quyen_dung q
    where q.gia_dinh_id = public.gia_dinh_cua_toi() and q.het_han_luc > now())
$$;

create policy bai_hoc_tra_phi on public.bai_hoc
  for select to authenticated
  using (trang_thai = 'da-duyet' and not mien_phi and (select public.con_goi_cua_toi()));

-- Câu hỏi chỉ đọc được khi CHÍNH bài của nó (cùng mã bài, cùng phiên bản) đang da-duyet. Trả lại bài là ẩn mọi câu của bài
-- mà không phải đổi trạng thái từng câu; duyệt lại bài thì các câu đã duyệt trước hiện lại.
-- cau_hoi.phien_ban là phiên bản của bài chứa câu đó. Câu hỏi không có dòng bai_hoc tương ứng thì không ai đọc được.
-- Truy vấn con chạy bằng quyền người đọc nên còn chịu RLS của bai_hoc: không đọc được bài thì không đọc được câu.
drop policy cau_hoi_doc on public.cau_hoi;
create policy cau_hoi_doc on public.cau_hoi
  for select to anon, authenticated
  using (trang_thai = 'da-duyet' and mien_phi
         and exists (select 1 from public.bai_hoc b
                     where b.ma = cau_hoi.ma_bai and b.phien_ban = cau_hoi.phien_ban and b.trang_thai = 'da-duyet'));
create policy cau_hoi_tra_phi on public.cau_hoi
  for select to authenticated
  using (trang_thai = 'da-duyet' and not mien_phi and (select public.con_goi_cua_toi())
         and exists (select 1 from public.bai_hoc b
                     where b.ma = cau_hoi.ma_bai and b.phien_ban = cau_hoi.phien_ban and b.trang_thai = 'da-duyet'));

-- ---------------------------------------------------------------------------------------------
-- Hàm nội bộ
-- ---------------------------------------------------------------------------------------------

-- Số tiền viết kiểu Việt Nam để người đọc: 60 000 (khớp tienViet trong supabase/functions/_shared/cong-thanh-toan.ts)
create function public.tien_viet(p bigint) returns text
language sql immutable
set search_path = ''
as $$
  select replace(to_char(p, 'FM9,999,999,999,999,999,990'), ',', ' ')
$$;

-- Vai trò của một người dùng (không xét lớp xác thực). Chỉ hàm khác và service_role dùng.
create function public.vai_tro_cua(p_uid uuid) returns text
language sql stable
set search_path = ''
as $$
  select v.vai_tro from public.vai_tro_quan_tri v where v.user_id = p_uid
$$;

-- Vai trò của người đang gọi, chỉ khi phiên đã qua lớp xác thực thứ hai (claim aal = aal2 trong JWT)
create function public.vai_tro_hai_lop() returns text
language sql stable
set search_path = ''
as $$
  select case when coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
              then public.vai_tro_cua((select auth.uid())) end
$$;

create function public.ghi_nhat_ky(p_nguoi uuid, p_hanh_dong text, p_doi_tuong text, p_chi_tiet jsonb) returns void
language sql
set search_path = ''
as $$
  insert into public.nhat_ky_quan_tri (nguoi_id, hanh_dong, doi_tuong, chi_tiet)
  values (p_nguoi, p_hanh_dong, left(p_doi_tuong, 80), coalesce(p_chi_tiet, '{}'::jsonb))
$$;

-- Một đơn dưới dạng JSON đúng kiểu DonHang của web. Trạng thái cho-tra quá hạn hiện là het-han.
create function public.don_json(d public.don_hang, p_ten text) returns jsonb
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
    'goiHetHanLuc', public.gio_iso(d.goi_het_han_luc)))
$$;

-- Cộng hạn gói cho một nhà: tính từ hạn cũ nếu còn hạn, từ bây giờ nếu đã hết. Trả hạn mới.
create function public.cong_han_goi(p_gia_dinh uuid, p_goi uuid, p_so_ngay integer) returns timestamptz
language plpgsql
set search_path = ''
as $$
declare
  v_het timestamptz;
begin
  insert into public.quyen_dung as q (gia_dinh_id, goi_id, het_han_luc, cap_nhat)
  values (p_gia_dinh, p_goi, now() + make_interval(days => p_so_ngay), now())
  on conflict (gia_dinh_id) do update
    set het_han_luc = greatest(q.het_han_luc, now()) + make_interval(days => p_so_ngay),
        goi_id = excluded.goi_id,
        cap_nhat = now()
  returning q.het_han_luc into v_het;
  return v_het;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- tao_don: tạo đơn (Edge tao-don-hang gọi bằng khoá dịch vụ). Số tiền lấy từ bảng goi, không nhận từ ngoài.
-- SECURITY DEFINER vì trình duyệt không được ghi don_hang. Chỉ service_role gọi được; p_nguoi do Edge lấy từ phiên đã xác nhận.
-- Cùng khoá chống lặp: trả lại đúng đơn cũ. Mỗi nhà tối đa 3 đơn đang chờ trả và còn hạn.
-- ---------------------------------------------------------------------------------------------
create function public.tao_don(p_nguoi uuid, p_goi uuid, p_khoa text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gd uuid;
  v_goi public.goi;
  v_don public.don_hang;
  v_ma text;
  v_lan integer := 0;
begin
  if p_nguoi is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  if p_goi is null or p_khoa is null or p_khoa !~ '^[A-Za-z0-9_-]{8,64}$' then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;
  select g.id into v_gd from public.gia_dinh g where g.chu_id = p_nguoi;
  if v_gd is null then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_gd::text, 6));

  select d.* into v_don from public.don_hang d where d.gia_dinh_id = v_gd and d.khoa_chong_lap = p_khoa;
  if found then
    if v_don.goi_id <> p_goi then
      return public.loi_api('DU_LIEU_SAI', 'Khoá này đã dùng cho gói khác.', false);
    end if;
    return jsonb_build_object('ok', true, 'maDon', v_don.ma_don,
      'don', public.don_json(v_don, (select g.ten from public.goi g where g.id = v_don.goi_id)));
  end if;

  select g.* into v_goi from public.goi g where g.id = p_goi and g.dang_ban;
  if not found or v_goi.gia <= 0 then
    return public.loi_api('DU_LIEU_SAI', 'Gói này không cần thanh toán.', false);
  end if;
  if (select count(*) from public.don_hang d
      where d.gia_dinh_id = v_gd and d.trang_thai = 'cho-tra' and d.het_han_thanh_toan_luc > now()) >= 3 then
    return public.loi_api('QUA_NHIEU', 'Đang có nhiều đơn chờ trả. Hãy trả hoặc đợi các đơn đó hết hạn.', false);
  end if;

  loop
    v_lan := v_lan + 1;
    v_ma := 'KV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    begin
      insert into public.don_hang (ma_don, gia_dinh_id, goi_id, so_tien, khoa_chong_lap, het_han_thanh_toan_luc)
      values (v_ma, v_gd, v_goi.id, v_goi.gia, p_khoa, now() + interval '15 minutes')
      returning * into v_don;
      exit;
    exception when unique_violation then
      if v_lan >= 5 then
        return public.loi_api('LOI_MAY_CHU', 'Máy chủ gặp lỗi, thử lại sau.', true);
      end if;
    end;
  end loop;

  return jsonb_build_object('ok', true, 'maDon', v_don.ma_don, 'don', public.don_json(v_don, v_goi.ten));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- trang_thai_don (RPC, C15): trạng thái một đơn của nhà mình.
-- SECURITY DEFINER vì cần đánh dấu het-han vào bảng mà người dùng không được ghi. Tự kiểm tra chủ đơn;
-- đơn của nhà khác hay không tồn tại đều trả KHONG_CO_QUYEN. goi = { donId }.
-- ---------------------------------------------------------------------------------------------
create function public.trang_thai_don(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_gh boolean;
  v_id uuid;
  v_don public.don_hang;
begin
  if v_uid is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  v_gh := public.ap_gioi_han('xem_don');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  begin
    v_id := (goi ->> 'donId')::uuid;
  exception when others then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end;
  if v_id is null then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;

  update public.don_hang d set trang_thai = 'het-han'
  where d.id = v_id and d.trang_thai = 'cho-tra' and d.het_han_thanh_toan_luc < now()
    and d.gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = v_uid);

  select d.* into v_don from public.don_hang d
  where d.id = v_id and d.gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = v_uid);
  if not found then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với dữ liệu này.', false);
  end if;
  return jsonb_build_object('ok', true, 'don', public.don_json(v_don, (select g.ten from public.goi g where g.id = v_don.goi_id)));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- lich_su_don: đơn của nhà mình (tối đa 100, mới nhất trước).
-- SECURITY DEFINER vì trình duyệt chỉ có quyền đọc một số cột của don_hang; hàm tự lọc theo nhà của người gọi.
-- ---------------------------------------------------------------------------------------------
create function public.lich_su_don() returns jsonb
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
  v_gh := public.ap_gioi_han('xem_don');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  return jsonb_build_object('ok', true, 'don', coalesce((
    select jsonb_agg(public.don_json(x.d, x.ten) order by x.tao_luc desc)
    from (select d as d, g.ten, d.tao_luc
          from public.don_hang d join public.goi g on g.id = d.goi_id
          where d.gia_dinh_id in (select gd.id from public.gia_dinh gd where gd.chu_id = v_uid)
          order by d.tao_luc desc limit 100) x), '[]'::jsonb));
end
$$;

-- quyen_dung_cua_toi: chạy bằng quyền người gọi (RLS của quyen_dung chỉ cho thấy dòng của nhà mình)
create function public.quyen_dung_cua_toi() returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_het timestamptz;
begin
  if (select auth.uid()) is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  select q.het_han_luc into v_het from public.quyen_dung q where q.gia_dinh_id = public.gia_dinh_cua_toi();
  if v_het is null or v_het <= now() then
    return jsonb_build_object('ok', true, 'conGoi', false, 'sapHet', false);
  end if;
  return jsonb_build_object('ok', true, 'conGoi', true, 'hetHanLuc', public.gio_iso(v_het),
                            'sapHet', v_het <= now() + interval '7 days');
end
$$;

-- ---------------------------------------------------------------------------------------------
-- xu_ly_thong_bao_cong: bước thứ hai của Edge thong-bao-thanh-toan (sau khi Edge đã kiểm đúng chữ ký).
-- SECURITY DEFINER vì ghi don_hang, giao_dich, quyen_dung. Chỉ service_role gọi được. Chạy trong một giao dịch, khoá dòng đơn.
-- Quy tắc (khớp quyetDinhThongBao trong supabase/functions/_shared/cong-thanh-toan.ts, sửa một bên thì sửa bên kia):
--   1. ma_giao_dich đã có            -> 'trung-lap' (không làm gì thêm)
--   2. không thấy mã đơn             -> 'cho-kiem-tra'
--   3. đơn đã da-tra / cho-kiem-tra  -> 'cho-kiem-tra' (nhận khoản thứ hai), không mở thêm gói
--   4. sai số tiền                   -> 'cho-kiem-tra', đơn chuyển cho-kiem-tra
--   5. quá hạn đơn (hoặc het-han)    -> 'cho-kiem-tra', đơn chuyển cho-kiem-tra, KHÔNG mở gói
--   6. còn lại                       -> 'da-mo-goi': đơn da-tra, cộng hạn gói
-- ---------------------------------------------------------------------------------------------
create function public.xu_ly_thong_bao_cong(p_ma_giao_dich text, p_ma_don text, p_so_tien bigint) returns text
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
  elsif v_don.trang_thai = 'het-han' or now() > v_don.het_han_thanh_toan_luc then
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

-- ---------------------------------------------------------------------------------------------
-- vai_tro_hien_tai (RPC): vai trò của chính người gọi, null nếu không có vai trò hoặc phiên chưa qua lớp hai (aal2).
-- SECURITY DEFINER vì vai_tro_quan_tri không mở cho trình duyệt. Chỉ trả vai trò của người gọi.
-- ---------------------------------------------------------------------------------------------
create function public.vai_tro_hien_tai() returns text
language sql stable security definer
set search_path = ''
as $$
  select public.vai_tro_hai_lop()
$$;

-- ---------------------------------------------------------------------------------------------
-- quan_tri_ds_bai (RPC): tìm bài để duyệt. quan-tri hoặc giao-vien, bắt buộc aal2. goi = { tuKhoa }.
-- SECURITY DEFINER vì bài chưa duyệt không đọc được từ trình duyệt. Chỉ trả bài, không đụng dữ liệu gia đình.
-- ---------------------------------------------------------------------------------------------
create function public.quan_tri_ds_bai(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gh boolean;
  v_khoa text := lower(left(coalesce(goi ->> 'tuKhoa', ''), 60));
begin
  if auth.uid() is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  if public.vai_tro_hai_lop() is null then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  v_gh := public.ap_gioi_han('quan_tri');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  return jsonb_build_object('ok', true, 'bai', coalesce((
    select jsonb_agg(x.j order by x.uu_tien, x.ma, x.phien_ban desc)
    from (
      select b.ma, b.phien_ban, (case b.trang_thai when 'cho-duyet' then 0 else 1 end) as uu_tien,
             jsonb_strip_nulls(jsonb_build_object(
               'maBai', b.ma, 'phienBan', b.phien_ban,
               'tieuDe', coalesce(b.noi_dung ->> 'ten', b.noi_dung ->> 'tieuDe', b.ma),
               'trangThai', b.trang_thai, 'ghiChu', b.ghi_chu_duyet)) as j
      from public.bai_hoc b
      where v_khoa = '' or position(v_khoa in lower(b.ma || ' ' || coalesce(b.noi_dung ->> 'ten', b.noi_dung ->> 'tieuDe', ''))) > 0
      order by uu_tien, b.ma, b.phien_ban desc
      limit 100) x), '[]'::jsonb));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- quan_tri_duyet_bai (RPC, C15): duyệt hoặc trả lại một bài. quan-tri hoặc giao-vien, bắt buộc aal2.
-- SECURITY DEFINER vì bai_hoc, cau_hoi không ghi được từ trình duyệt. Tự kiểm tra vai trò từ bảng vai_tro_quan_tri,
-- ghi nhật ký mọi quyết định. Chỉ đụng câu hỏi cùng mã bài VÀ cùng phiên bản:
--   duyệt:   câu cho-duyet và tra-lai thành da-duyet (câu bị trả lại cùng bài phải trở về khi bài được duyệt lại);
--   trả lại: câu cho-duyet thành tra-lai; câu da-duyet giữ nguyên trạng thái, bị ẩn vì chính sách đọc xét trạng thái bài.
-- goi = { maBai, phienBan, quyetDinh: 'duyet' | 'tra-lai', ghiChu }
-- ---------------------------------------------------------------------------------------------
create function public.quan_tri_duyet_bai(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_gh boolean;
  v_ma text;
  v_pb integer;
  v_qd text;
  v_ghi text;
  v_moi text;
  v_bai public.bai_hoc;
  v_cau integer := 0;
begin
  if v_uid is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  end if;
  if public.vai_tro_hai_lop() is null then
    return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false);
  end if;
  v_gh := public.ap_gioi_han('quan_tri');
  if v_gh is null then
    return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then
    return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true);
  end if;
  begin
    v_ma := goi ->> 'maBai';
    v_pb := (goi ->> 'phienBan')::integer;
    v_qd := goi ->> 'quyetDinh';
    v_ghi := coalesce(goi ->> 'ghiChu', '');
  exception when others then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end;
  if v_ma is null or v_ma !~ '^[A-Za-z0-9_-]{1,20}$' or v_pb is null or v_pb < 1
     or v_qd is null or v_qd not in ('duyet', 'tra-lai') or char_length(v_ghi) > 500
     or (v_qd = 'tra-lai' and char_length(btrim(v_ghi)) < 3) then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng. Trả lại bài thì cần ghi chú.', false);
  end if;
  v_moi := case v_qd when 'duyet' then 'da-duyet' else 'tra-lai' end;

  update public.bai_hoc b
     set trang_thai = v_moi, ghi_chu_duyet = nullif(btrim(v_ghi), ''), nguoi_duyet = v_uid, duyet_luc = now()
   where b.ma = v_ma and b.phien_ban = v_pb
   returning b.* into v_bai;
  if not found then
    return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy bài này.', false);
  end if;

  update public.cau_hoi c set trang_thai = v_moi
   where c.ma_bai = v_ma and c.phien_ban = v_pb
     and (c.trang_thai = 'cho-duyet' or (v_qd = 'duyet' and c.trang_thai = 'tra-lai'));
  get diagnostics v_cau = row_count;

  perform public.ghi_nhat_ky(v_uid, 'duyet-bai', v_ma,
    jsonb_build_object('phienBan', v_pb, 'quyetDinh', v_qd, 'soCauDoi', v_cau, 'vaiTro', public.vai_tro_cua(v_uid)));

  return jsonb_build_object('ok', true, 'bai', jsonb_strip_nulls(jsonb_build_object(
    'maBai', v_bai.ma, 'phienBan', v_bai.phien_ban,
    'tieuDe', coalesce(v_bai.noi_dung ->> 'ten', v_bai.noi_dung ->> 'tieuDe', v_bai.ma),
    'trangThai', v_bai.trang_thai, 'ghiChu', v_bai.ghi_chu_duyet)));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- quan_tri_ds_don (RPC): đơn hàng cho quản trị. Chỉ vai trò quan-tri (giáo viên bị từ chối), bắt buộc aal2.
-- SECURITY DEFINER vì đơn của mọi nhà không đọc được từ trình duyệt. Chỉ trả đơn và mã gia đình, không trả dữ liệu học.
-- goi = { chiChoXuLy: boolean }. Mỗi lần xem được ghi nhật ký.
-- Trả { don, khoanKhongGanDon }. don kèm maDon và maGiaoDich của khoản chờ gần nhất để đối chiếu sao kê.
-- khoanKhongGanDon: tiền đã nhận nhưng mã đơn không khớp đơn nào (giao_dich.don_id trống, C14). Khoản đã xử lý (quan_tri_xu_ly_khoan)
-- chỉ hiện khi xem tất cả, kèm daXuLy = true.
-- ---------------------------------------------------------------------------------------------
create function public.quan_tri_ds_don(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_gh boolean;
  v_cho boolean := coalesce(goi ->> 'chiChoXuLy', 'false') = 'true';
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
  perform public.ghi_nhat_ky(v_uid, 'xem-don', 'don_hang', jsonb_build_object('chiChoXuLy', v_cho));
  return jsonb_build_object('ok', true, 'don', coalesce((
    select jsonb_agg(x.j order by x.tao_luc desc)
    from (
      select d.tao_luc,
             public.don_json(d, g.ten) || jsonb_strip_nulls(jsonb_build_object(
               'giaDinhId', d.gia_dinh_id,
               'maDon', d.ma_don,
               'maGiaoDich', k.ma_giao_dich,
               'lyDoChoKiemTra', coalesce(k.ly_do, d.ly_do_cho_kiem_tra))) as j
      from public.don_hang d join public.goi g on g.id = d.goi_id
      left join lateral (
        select t.ma_giao_dich, t.ly_do from public.giao_dich t
        where t.don_id = d.id and t.ket_qua = 'cho-kiem-tra' and not t.da_xu_ly
        order by t.luc desc, t.id desc limit 1) k on true
      where not v_cho or d.trang_thai = 'cho-kiem-tra'
         or k.ma_giao_dich is not null
      order by d.tao_luc desc
      limit 200) x), '[]'::jsonb),
    'khoanKhongGanDon', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', 'giao-dich-' || y.id, 'maGiaoDich', y.ma_giao_dich, 'maDon', y.ma_don_nhan, 'soTien', y.so_tien,
             'lyDoChoKiemTra', coalesce(y.ly_do, 'Không tìm thấy mã đơn.'), 'nhanLuc', public.gio_iso(y.luc),
             'daXuLy', y.da_xu_ly) order by y.id desc)
    from (select t.* from public.giao_dich t
          where t.don_id is null and t.ket_qua = 'cho-kiem-tra' and (not v_cho or not t.da_xu_ly)
          order by t.id desc limit 200) y), '[]'::jsonb));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- quan_tri_xu_ly_khoan (RPC): đánh dấu đã xử lý một khoản tiền không gắn đơn nào. Chỉ vai trò quan-tri, bắt buộc aal2, lý do bắt buộc.
-- SECURITY DEFINER vì giao_dich không mở cho trình duyệt. Không mở gói, không gắn khoản vào đơn: cấp gói là việc riêng (quan_tri_cap_goi).
-- Khoản có đơn hoặc không tồn tại: DU_LIEU_SAI, cùng một câu. Gọi lặp: ok nhưng không ghi nhật ký lần hai (update có điều kiện nên
-- hai người bấm cùng lúc cũng chỉ một dòng nhật ký, giữ lý do của người đầu tiên).
-- ---------------------------------------------------------------------------------------------
create function public.quan_tri_xu_ly_khoan(p_ma_giao_dich text, p_ly_do text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_gh boolean;
  v_ly text := btrim(coalesce(p_ly_do, ''));
  v_khoan public.giao_dich;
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
  if char_length(v_ly) < 5 or char_length(v_ly) > 500 then
    return public.loi_api('DU_LIEU_SAI', 'Cần ghi lý do xử lý khoản tiền (5 đến 500 ký tự).', false);
  end if;

  update public.giao_dich t set da_xu_ly = true
   where t.ma_giao_dich = p_ma_giao_dich and t.don_id is null and t.ket_qua = 'cho-kiem-tra' and not t.da_xu_ly
   returning t.* into v_khoan;
  if found then
    perform public.ghi_nhat_ky(v_uid, 'xu-ly-khoan', v_khoan.ma_giao_dich,
      jsonb_build_object('maDonNhan', v_khoan.ma_don_nhan, 'soTien', v_khoan.so_tien, 'lyDo', v_ly));
  elsif not exists (select 1 from public.giao_dich t
                    where t.ma_giao_dich = p_ma_giao_dich and t.don_id is null and t.da_xu_ly) then
    return public.loi_api('DU_LIEU_SAI', 'Không tìm thấy khoản tiền không gắn đơn này.', false);
  end if;
  return jsonb_build_object('ok', true);
end
$$;

-- ---------------------------------------------------------------------------------------------
-- quan_tri_cap_goi (nội bộ, Edge quan-tri-cap-goi gọi bằng khoá dịch vụ): cấp hoặc gia hạn gói kèm lý do.
-- SECURITY DEFINER vì ghi quyen_dung, don_hang, giao_dich. Chỉ service_role gọi được. Tự kiểm tra p_nguoi có vai trò
-- quan-tri trong bảng; Edge đã kiểm aal2. Giáo viên bị từ chối và việc từ chối cũng được ghi nhật ký.
-- Sau khi cấp: giao dịch chờ kiểm tra của nhà đó được đánh dấu đã xử lý, đơn cho-kiem-tra của nhà đó thành da-tra.
-- ---------------------------------------------------------------------------------------------
create function public.quan_tri_cap_goi(p_nguoi uuid, p_gia_dinh uuid, p_goi uuid, p_ly_do text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_goi public.goi;
  v_het timestamptz;
  v_ly text := btrim(coalesce(p_ly_do, ''));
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

  v_het := public.cong_han_goi(p_gia_dinh, p_goi, v_goi.so_ngay);
  update public.giao_dich t set da_xu_ly = true
   where not t.da_xu_ly and t.don_id in (select d.id from public.don_hang d where d.gia_dinh_id = p_gia_dinh);
  update public.don_hang d set trang_thai = 'da-tra', goi_het_han_luc = v_het
   where d.gia_dinh_id = p_gia_dinh and d.trang_thai = 'cho-kiem-tra';
  get diagnostics v_don = row_count;

  perform public.ghi_nhat_ky(p_nguoi, 'cap-goi', p_gia_dinh::text,
    jsonb_build_object('goiMa', v_goi.ma, 'lyDo', v_ly, 'hetHanLuc', public.gio_iso(v_het), 'soDonXuLy', v_don));
  return jsonb_build_object('ok', true, 'hetHanLuc', public.gio_iso(v_het));
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Quyền (GRANT rõ ràng, mặc định từ chối)
-- ---------------------------------------------------------------------------------------------
revoke all on public.goi, public.don_hang, public.giao_dich, public.quyen_dung, public.vai_tro_quan_tri, public.nhat_ky_quan_tri
  from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.goi to authenticated;
-- Phụ huynh chỉ đọc các cột này của đơn (không thấy khoá chống lặp và lý do nội bộ)
grant select (id, ma_don, gia_dinh_id, goi_id, so_tien, trang_thai, tao_luc, het_han_thanh_toan_luc, goi_het_han_luc)
  on public.don_hang to authenticated;
grant select on public.quyen_dung to authenticated;
-- giao_dich, vai_tro_quan_tri, nhat_ky_quan_tri: không GRANT cho ai ngoài chủ bảng

-- Hàm nội bộ: không ai gọi trực tiếp từ API
revoke execute on function public.bao_ve_don() from public, anon, authenticated;
revoke execute on function public.chan_sua_nhat_ky() from public, anon, authenticated;
revoke execute on function public.tien_viet(bigint) from public, anon, authenticated;
revoke execute on function public.vai_tro_cua(uuid) from public, anon, authenticated;
revoke execute on function public.vai_tro_hai_lop() from public, anon, authenticated;
revoke execute on function public.ghi_nhat_ky(uuid, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.don_json(public.don_hang, text) from public, anon, authenticated;
revoke execute on function public.cong_han_goi(uuid, uuid, integer) from public, anon, authenticated;

-- Chỉ Edge Function (service_role) gọi
revoke execute on function public.tao_don(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.xu_ly_thong_bao_cong(text, text, bigint) from public, anon, authenticated;
revoke execute on function public.quan_tri_cap_goi(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.tao_don(uuid, uuid, text) to service_role;
grant execute on function public.xu_ly_thong_bao_cong(text, text, bigint) to service_role;
grant execute on function public.quan_tri_cap_goi(uuid, uuid, uuid, text) to service_role;

-- Người đã đăng nhập gọi được; khách thì không
revoke execute on function public.con_goi_cua_toi() from public, anon;
revoke execute on function public.trang_thai_don(jsonb) from public, anon;
revoke execute on function public.lich_su_don() from public, anon;
revoke execute on function public.quyen_dung_cua_toi() from public, anon;
revoke execute on function public.vai_tro_hien_tai() from public, anon;
revoke execute on function public.quan_tri_ds_bai(jsonb) from public, anon;
revoke execute on function public.quan_tri_duyet_bai(jsonb) from public, anon;
revoke execute on function public.quan_tri_ds_don(jsonb) from public, anon;
revoke execute on function public.quan_tri_xu_ly_khoan(text, text) from public, anon;
grant execute on function public.con_goi_cua_toi() to authenticated;
grant execute on function public.trang_thai_don(jsonb) to authenticated;
grant execute on function public.lich_su_don() to authenticated;
grant execute on function public.quyen_dung_cua_toi() to authenticated;
grant execute on function public.vai_tro_hien_tai() to authenticated;
grant execute on function public.quan_tri_ds_bai(jsonb) to authenticated;
grant execute on function public.quan_tri_duyet_bai(jsonb) to authenticated;
grant execute on function public.quan_tri_ds_don(jsonb) to authenticated;
grant execute on function public.quan_tri_xu_ly_khoan(text, text) to authenticated;
