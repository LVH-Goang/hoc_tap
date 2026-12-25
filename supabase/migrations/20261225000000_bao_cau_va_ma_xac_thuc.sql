-- Phụ huynh báo câu sai, và cài mã xác thực hai lớp ngay trên web (25/12/2026).
-- Hợp đồng: src/luu-tru/thanh-toan.ts. Kiểm: supabase/tests/database/10_bao_cau.test.sql.

-- ---------------------------------------------------------------------------------------------
-- bao_cau: câu phụ huynh thấy sai. Giữ nguyên chữ của câu lúc báo vì câu có thể được sửa sau đó.
-- Không giữ bé nào làm câu này. Phụ huynh đọc được dòng của nhà mình (để tải dữ liệu về), không ai ghi thẳng. Xoá tài khoản thì mất theo.
-- ---------------------------------------------------------------------------------------------
create table public.bao_cau (
  id uuid primary key default gen_random_uuid(),
  gia_dinh_id uuid not null references public.gia_dinh (id) on delete cascade,
  ma_bai text not null check (char_length(ma_bai) between 1 and 20),
  mau text not null check (char_length(mau) between 1 and 80),
  muc_do smallint not null check (muc_do between 1 and 3),
  hat bigint not null check (hat >= 0),
  ly_do text not null check (ly_do in ('dap-an-sai', 'de-kho-hieu', 'hinh-sai', 'khac')),
  ghi_chu text not null default '' check (char_length(ghi_chu) <= 300),
  de text not null check (char_length(de) between 1 and 1000),
  dap_an text not null check (char_length(dap_an) <= 500),
  tra_loi text not null default '' check (char_length(tra_loi) <= 500),
  luc timestamptz not null default now(),
  xu_ly_luc timestamptz,
  ket_qua text check (ket_qua in ('da-sua', 'khong-sai')),
  check ((xu_ly_luc is null) = (ket_qua is null)),
  unique (gia_dinh_id, ma_bai, mau, hat)
);
create index bao_cau_cho_idx on public.bao_cau (ma_bai, mau) where xu_ly_luc is null;
alter table public.bao_cau enable row level security;
revoke all on public.bao_cau from public, anon, authenticated, service_role;
grant select on public.bao_cau to authenticated;
create policy bao_cau_doc on public.bao_cau
  for select to authenticated
  using (gia_dinh_id in (select g.id from public.gia_dinh g where g.chu_id = (select auth.uid())));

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
    when 'gui_bao_cau' then v_toi_da := 20; v_giay := 600;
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

-- gui_bao_cau (RPC): phụ huynh báo một câu. Báo lại đúng câu đó thì thay dòng cũ và mở lại nếu đã xử lý. Mỗi nhà tối đa 30 câu đang chờ.
-- SECURITY DEFINER vì bảng không ghi được từ trình duyệt. Chỉ ghi cho nhà của auth.uid().
create function public.gui_bao_cau(goi jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_gh boolean;
  v_gd uuid;
  v_sai jsonb := public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  v_ghi text;
begin
  if auth.uid() is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false); end if;
  v_gh := public.ap_gioi_han('gui_bao_cau');
  if v_gh is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then return public.loi_api('QUA_NHIEU', 'Gửi nhiều lần quá, chờ một lát rồi thử lại.', false); end if;
  select g.id into v_gd from public.gia_dinh g where g.chu_id = auth.uid();
  if v_gd is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false); end if;
  if goi is null or jsonb_typeof(goi) <> 'object'
     or exists (select 1 from unnest(array['maBai', 'mau', 'lyDo', 'ghiChu', 'de', 'dapAn', 'traLoi']) k where jsonb_typeof(goi -> k) is distinct from 'string')
     or jsonb_typeof(goi -> 'mucDo') is distinct from 'number' or jsonb_typeof(goi -> 'hat') is distinct from 'number'
     or goi ->> 'mucDo' !~ '^[123]$' or goi ->> 'hat' !~ '^\d{1,15}$' then return v_sai; end if;
  v_ghi := btrim(goi ->> 'ghiChu');
  if char_length(goi ->> 'maBai') not between 1 and 20 or char_length(goi ->> 'mau') not between 1 and 80
     or goi ->> 'lyDo' not in ('dap-an-sai', 'de-kho-hieu', 'hinh-sai', 'khac') or char_length(v_ghi) > 300
     or char_length(goi ->> 'de') not between 1 and 1000 or char_length(goi ->> 'dapAn') > 500 or char_length(goi ->> 'traLoi') > 500 then return v_sai; end if;
  if goi ->> 'lyDo' = 'khac' and char_length(v_ghi) < 3 then return public.loi_api('DU_LIEU_SAI', 'Ghi vài chữ để người soạn biết câu này sai chỗ nào.', false); end if;
  perform pg_advisory_xact_lock(hashtext('gui_bao_cau'), hashtext(v_gd::text)); -- gửi cùng lúc không lách được giới hạn 30 câu
  if (select count(*) from public.bao_cau c where c.gia_dinh_id = v_gd and c.xu_ly_luc is null
        and (c.ma_bai, c.mau, c.hat) is distinct from (goi ->> 'maBai', goi ->> 'mau', (goi ->> 'hat')::bigint)) >= 30 then
    return public.loi_api('QUA_NHIEU', 'Nhà mình đang có 30 câu chờ xem. Đợi người soạn xem bớt rồi báo tiếp nhé.', false);
  end if;
  insert into public.bao_cau (gia_dinh_id, ma_bai, mau, muc_do, hat, ly_do, ghi_chu, de, dap_an, tra_loi)
  values (v_gd, goi ->> 'maBai', goi ->> 'mau', (goi ->> 'mucDo')::smallint, (goi ->> 'hat')::bigint, goi ->> 'lyDo', v_ghi, goi ->> 'de', goi ->> 'dapAn', goi ->> 'traLoi')
  on conflict (gia_dinh_id, ma_bai, mau, hat) do update
    set id = gen_random_uuid(), -- đổi mã: người duyệt đang mở danh sách cũ không đánh dấu xong nhầm lời báo chưa đọc
        muc_do = excluded.muc_do, ly_do = excluded.ly_do, ghi_chu = excluded.ghi_chu, de = excluded.de, dap_an = excluded.dap_an, tra_loi = excluded.tra_loi,
        luc = now(), xu_ly_luc = null, ket_qua = null;
  return jsonb_build_object('ok', true);
end
$$;

-- kiem_nguoi_duyet (nội bộ): như kiem_quan_tri nhưng giáo viên cũng được, vì sửa câu là việc của người duyệt nội dung
create function public.kiem_nguoi_duyet() returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_gh boolean;
begin
  if auth.uid() is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false); end if;
  if public.vai_tro_hai_lop() is null then return public.loi_api('KHONG_CO_QUYEN', 'Không có quyền với yêu cầu này.', false); end if;
  v_gh := public.ap_gioi_han('quan_tri');
  if v_gh is null then return public.loi_api('HET_PHIEN', 'Phụ huynh cần đăng nhập lại.', false);
  elsif not v_gh then return public.loi_api('QUA_NHIEU', 'Gọi quá nhanh, chờ một lát rồi thử lại.', true); end if;
  return null;
end
$$;

-- quan_tri_ds_bao_cau (RPC): các câu bị báo, gom theo (mã bài, mẫu câu) vì cùng mẫu là cùng một chỗ phải sửa. Nhiều nhà báo xếp trước.
-- Chữ của câu lấy từ lần báo mới nhất. ids: các dòng của nhóm, gửi lại khi đánh dấu xong. Không trả tên nhà hay mã nhà.
-- SECURITY DEFINER vì đọc dòng của mọi nhà.
create function public.quan_tri_ds_bao_cau(p_da_xong boolean) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_nguoi_duyet();
begin
  if v_loi is not null then return v_loi; end if;
  return jsonb_build_object('ok', true, 'cau', coalesce((
    select jsonb_agg(x.j order by case when p_da_xong then null else x.so_nha end desc nulls last, x.luc desc, x.ma_bai, x.mau) from (
      select c.ma_bai, c.mau, count(distinct c.gia_dinh_id) as so_nha, max(coalesce(c.xu_ly_luc, c.luc)) as luc,
        jsonb_strip_nulls(jsonb_build_object('maBai', c.ma_bai, 'mau', c.mau, 'soNha', count(distinct c.gia_dinh_id),
          'mucDo', (array_agg(c.muc_do order by c.luc desc, c.id))[1], 'hat', (array_agg(c.hat order by c.luc desc, c.id))[1],
          'de', (array_agg(c.de order by c.luc desc, c.id))[1], 'dapAn', (array_agg(c.dap_an order by c.luc desc, c.id))[1],
          'traLoi', (array_agg(c.tra_loi order by c.luc desc, c.id))[1], 'luc', public.gio_iso(max(c.luc)),
          'ids', to_jsonb((array_agg(c.id order by c.luc desc, c.id))[1:200]),
          'y', to_jsonb((array_agg(jsonb_build_object('lyDo', c.ly_do, 'ghiChu', c.ghi_chu) order by c.ghi_chu = '', c.luc desc, c.id))[1:10]),
          'ketQua', (array_agg(c.ket_qua order by c.xu_ly_luc desc nulls last, c.id))[1], 'xuLyLuc', public.gio_iso(max(c.xu_ly_luc)))) as j
      from public.bao_cau c where (c.xu_ly_luc is not null) = coalesce(p_da_xong, false)
      group by c.ma_bai, c.mau
      order by case when p_da_xong then null else count(distinct c.gia_dinh_id) end desc nulls last, max(coalesce(c.xu_ly_luc, c.luc)) desc, c.ma_bai, c.mau limit 100) x), '[]'::jsonb));
end
$$;

-- quan_tri_xu_ly_bao_cau (RPC): đánh dấu xong đúng các dòng người duyệt đã thấy (báo mới tới sau thì vẫn còn chờ). Gọi lặp thì không ghi nhật ký lần hai.
create function public.quan_tri_xu_ly_bao_cau(p_ids uuid[], p_ket_qua text, p_ghi_chu text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_nguoi_duyet();
  v_ghi text := btrim(coalesce(p_ghi_chu, ''));
  v_nhom record;
begin
  if v_loi is not null then return v_loi; end if;
  if p_ket_qua is null or p_ket_qua not in ('da-sua', 'khong-sai') or char_length(v_ghi) > 500 or coalesce(array_length(p_ids, 1), 0) not between 1 and 200 then
    return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  end if;
  for v_nhom in
    with xong as (update public.bao_cau c set xu_ly_luc = now(), ket_qua = p_ket_qua where c.id = any (p_ids) and c.xu_ly_luc is null returning c.ma_bai, c.mau)
    select x.ma_bai, x.mau, count(*) as so from xong x group by x.ma_bai, x.mau
  loop
    perform public.ghi_nhat_ky(auth.uid(), 'xu-ly-bao-cau', v_nhom.ma_bai,
      jsonb_strip_nulls(jsonb_build_object('mau', v_nhom.mau, 'ketQua', p_ket_qua, 'soBao', v_nhom.so, 'lyDo', nullif(v_ghi, ''))));
  end loop;
  return jsonb_build_object('ok', true);
end
$$;

create or replace function public.quan_tri_nhat_ky(p_nhom text, p_truoc bigint default null) returns jsonb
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
                when k.hanh_dong in ('duyet-bai', 'xu-ly-bao-cau') then 'noi-dung'
                when k.hanh_dong in ('dang-thong-bao', 'go-thong-bao') then 'thong-bao'
                else 'tai-khoan' end)
        order by k.id desc limit 51) x;
  return jsonb_build_object('ok', true, 'dong', case when jsonb_array_length(v_ds) > 50 then v_ds - 50 else v_ds end, 'con', jsonb_array_length(v_ds) > 50);
end
$$;

create or replace function public.quan_tri_tong_quan() returns jsonb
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
    'cauBao', (select count(*) from (select distinct c.ma_bai, c.mau from public.bao_cau c where c.xu_ly_luc is null) x),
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
-- Mã xác thực hai lớp cài trên web. Việc thêm và gỡ do Auth làm (mfa.enroll, mfa.unenroll); cơ sở dữ liệu chỉ trả lời và ghi nhật ký.
-- ---------------------------------------------------------------------------------------------
-- can_cai_ma (RPC): người gọi có vai trò quản trị hay giáo viên mà chưa có mã nào đã xác nhận không. Đây là lúc duy nhất web cho cài mã chỉ với mật khẩu.
-- SECURITY DEFINER vì đọc auth.mfa_factors và vai_tro_quan_tri. Không nhận tham số, chỉ nói về chính người gọi.
create function public.can_cai_ma() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.vai_tro_cua(auth.uid()) is not null and not public.bi_khoa()
     and not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

-- quan_tri_ghi_ma (RPC): ghi nhật ký sau khi thêm hoặc gỡ một điện thoại. Chỉ ghi về chính người gọi.
create function public.quan_tri_ghi_ma(p_viec text, p_ten text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_nguoi_duyet();
begin
  if v_loi is not null then return v_loi; end if;
  if p_viec is null or p_viec not in ('them', 'go') or coalesce(char_length(btrim(p_ten)), 0) not between 1 and 40 then return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false); end if;
  perform public.ghi_nhat_ky(auth.uid(), p_viec || '-ma-xac-thuc', btrim(p_ten), '{}'::jsonb);
  return jsonb_build_object('ok', true);
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Quyền gọi hàm (mặc định từ chối)
-- ---------------------------------------------------------------------------------------------
revoke execute on function public.kiem_nguoi_duyet() from public, anon, authenticated;
revoke execute on function public.gui_bao_cau(jsonb) from public, anon;
revoke execute on function public.quan_tri_ds_bao_cau(boolean) from public, anon;
revoke execute on function public.quan_tri_xu_ly_bao_cau(uuid[], text, text) from public, anon;
revoke execute on function public.can_cai_ma() from public, anon;
revoke execute on function public.quan_tri_ghi_ma(text, text) from public, anon;
grant execute on function public.gui_bao_cau(jsonb) to authenticated;
grant execute on function public.quan_tri_ds_bao_cau(boolean) to authenticated;
grant execute on function public.quan_tri_xu_ly_bao_cau(uuid[], text, text) to authenticated;
grant execute on function public.can_cai_ma() to authenticated;
grant execute on function public.quan_tri_ghi_ma(text, text) to authenticated;
