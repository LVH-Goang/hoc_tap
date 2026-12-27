-- Đề do quản trị nhập bằng JSON (26/12/2026).
-- Hợp đồng: src/luu-tru/de-nhap.ts. Giới hạn: src/luyen-tap/de-nhap.ts. Kiểm: supabase/tests/database/11_de_nhap.test.sql.

-- ---------------------------------------------------------------------------------------------
-- de_nhap: mỗi dòng là một đề (một môn, một lớp). Không chứa dữ liệu của bé hay của gia đình nào.
-- Người đã đăng nhập đọc được; không ai ghi thẳng, chỉ qua quan_tri_luu_de và quan_tri_xoa_de.
-- Không giữ mã người nhập ở đây (người đọc là mọi phụ huynh); ai nhập, ai xoá nằm trong nhat_ky_quan_tri.
-- ---------------------------------------------------------------------------------------------
create table public.de_nhap (
  id uuid primary key default gen_random_uuid(),
  ten text not null check (char_length(ten) between 1 and 100),
  mon text not null check (mon in ('toan', 'tieng-viet', 'tieng-anh', 'tu-nhien-xa-hoi', 'khoa-hoc', 'tin-hoc')),
  lop smallint not null check (lop between 1 and 5),
  cau jsonb not null check (case when jsonb_typeof(cau) = 'array' then jsonb_array_length(cau) between 1 and 100 else false end),
  so_cau integer not null generated always as (jsonb_array_length(cau)) stored,
  tao_luc timestamptz not null default now()
);
-- Gửi lại đúng đề đã lưu (bấm hai lần, mạng chập chờn) thì không thành đề thứ hai
create unique index de_nhap_trung_idx on public.de_nhap (mon, lop, ten, md5(cau::text));
create index de_nhap_lop_idx on public.de_nhap (lop, tao_luc desc);
alter table public.de_nhap enable row level security;
revoke all on public.de_nhap from public, anon, authenticated, service_role;
grant select on public.de_nhap to authenticated;
create policy de_nhap_doc on public.de_nhap
  for select to authenticated
  using (not (select public.bi_khoa()));

-- quan_tri_luu_de (RPC): lưu mọi đề của một lần nhập, được cả hoặc không được gì. p_de = [{ ten, mon, lop, cau: [...] }].
-- Chỉ quan-tri, bắt buộc aal2, giới hạn tần suất 'quan_tri' (kiem_quan_tri), ghi nhật ký.
-- SECURITY DEFINER vì bảng không ghi được từ trình duyệt. Ở đây chỉ chặn khung và kích thước; web kiểm lại từng câu bằng sCauHoi khi đọc.
create function public.quan_tri_luu_de(p_de jsonb) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_sai jsonb := public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false);
  v_d jsonb;
  v_id uuid;
  v_ids uuid[] := '{}';
  v_so_cau integer := 0;
  v_ten text;
begin
  if v_loi is not null then return v_loi; end if;
  if p_de is null or jsonb_typeof(p_de) <> 'array' then return v_sai; end if;
  if char_length(p_de::text) > 1000000 then
    return public.loi_api('DU_LIEU_SAI', 'Nội dung quá dài, hãy chia thành nhiều lần nhập.', false);
  end if;
  -- 6 môn × 5 lớp: một lần nhập không thể có hơn 30 đề
  if jsonb_array_length(p_de) not between 1 and 30 then return v_sai; end if;

  -- Kiểm hết rồi mới ghi, để đề sai không làm lưu dở
  for v_d in select x from jsonb_array_elements(p_de) x loop
    if jsonb_typeof(v_d) <> 'object'
       or jsonb_typeof(v_d -> 'ten') is distinct from 'string' or jsonb_typeof(v_d -> 'mon') is distinct from 'string'
       or jsonb_typeof(v_d -> 'lop') is distinct from 'number' or jsonb_typeof(v_d -> 'cau') is distinct from 'array' then return v_sai; end if;
    if char_length(btrim(v_d ->> 'ten')) not between 1 and 100
       or v_d ->> 'mon' not in ('toan', 'tieng-viet', 'tieng-anh', 'tu-nhien-xa-hoi', 'khoa-hoc', 'tin-hoc')
       or v_d ->> 'lop' !~ '^[1-5]$' then return v_sai; end if;
    if jsonb_array_length(v_d -> 'cau') not between 1 and 100 then
      return public.loi_api('DU_LIEU_SAI', 'Mỗi đề cần từ 1 đến 100 câu.', false);
    end if;
    if exists (
      select 1 from jsonb_array_elements(v_d -> 'cau') c
      where jsonb_typeof(c) <> 'object'
         or jsonb_typeof(c -> 'id') is distinct from 'string'
         or jsonb_typeof(c -> 'de') is distinct from 'string' or c ->> 'de' = ''
         or jsonb_typeof(c -> 'dang') is distinct from 'string'
         or c ->> 'dang' not in ('chon', 'dien-so', 'dung-sai', 'dien-tu', 'noi', 'sap-xep', 'dong-ho', 'giai-toan', 'viet-cau')
         or c -> 'dapAn' is null) then return v_sai; end if;
  end loop;

  for v_d in select x from jsonb_array_elements(p_de) x loop
    v_id := null;
    insert into public.de_nhap (ten, mon, lop, cau)
    values (btrim(v_d ->> 'ten'), v_d ->> 'mon', (v_d ->> 'lop')::smallint, v_d -> 'cau')
    on conflict (mon, lop, ten, (md5(cau::text))) do nothing
    returning id into v_id;
    if v_id is not null then
      v_ids := v_ids || v_id;
      v_so_cau := v_so_cau + jsonb_array_length(v_d -> 'cau');
      v_ten := coalesce(v_ten, btrim(v_d ->> 'ten'));
    end if;
  end loop;

  if cardinality(v_ids) > 0 then
    perform public.ghi_nhat_ky(auth.uid(), 'nhap-de', v_ten,
      jsonb_build_object('soDe', cardinality(v_ids), 'soCau', v_so_cau, 'ids', to_jsonb(v_ids)));
  end if;
  return jsonb_build_object('ok', true, 'soDeMoi', cardinality(v_ids));
end
$$;

-- quan_tri_xoa_de (RPC): xoá một đề. Chỉ quan-tri, bắt buộc aal2. Xoá đề không còn thì vẫn ok và không ghi nhật ký.
-- SECURITY DEFINER vì bảng không xoá được từ trình duyệt.
create function public.quan_tri_xoa_de(p_id uuid) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_de record;
begin
  if v_loi is not null then return v_loi; end if;
  if p_id is null then return public.loi_api('DU_LIEU_SAI', 'Dữ liệu gửi lên không đúng.', false); end if;
  delete from public.de_nhap d where d.id = p_id returning d.ten, d.mon, d.lop, d.so_cau into v_de;
  if found then
    perform public.ghi_nhat_ky(auth.uid(), 'xoa-de', v_de.ten,
      jsonb_build_object('id', p_id, 'mon', v_de.mon, 'lop', v_de.lop, 'soCau', v_de.so_cau));
  end if;
  return jsonb_build_object('ok', true);
end
$$;

revoke execute on function public.quan_tri_luu_de(jsonb) from public, anon;
revoke execute on function public.quan_tri_xoa_de(uuid) from public, anon;
grant execute on function public.quan_tri_luu_de(jsonb) to authenticated;
grant execute on function public.quan_tri_xoa_de(uuid) to authenticated;

-- Nhật ký: hai việc mới thuộc nhóm nội dung. Giữ nguyên phần còn lại của bản 20261225000000.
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
                when k.hanh_dong in ('duyet-bai', 'xu-ly-bao-cau', 'nhap-de', 'xoa-de') then 'noi-dung'
                when k.hanh_dong in ('dang-thong-bao', 'go-thong-bao') then 'thong-bao'
                else 'tai-khoan' end)
        order by k.id desc limit 51) x;
  return jsonb_build_object('ok', true, 'dong', case when jsonb_array_length(v_ds) > 50 then v_ds - 50 else v_ds end, 'con', jsonb_array_length(v_ds) > 50);
end
$$;
