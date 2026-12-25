-- Xoá bé là xoá hết dữ liệu của bé, kể cả dòng thưởng (quy tắc chung, test 01). Bỏ cách giữ dòng trống ở migration trước.
-- Khối nào đã trao trong tháng thì xem ở nhật ký quản trị, thứ không sửa xoá được: xoá bé rồi cũng không trao lại lần hai.
delete from public.thuong_thang where be_id is null;
alter table public.thuong_thang alter column be_id set not null;
alter table public.thuong_thang drop constraint thuong_thang_be_id_fkey;
alter table public.thuong_thang add constraint thuong_thang_be_id_fkey foreign key (be_id) references public.be (id) on delete cascade;

create or replace function public.quan_tri_ds_thuong(p_thang date) returns jsonb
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
            join auth.users u on u.id = g.chu_id left join public.tai_khoan_cap c on c.user_id = u.id
            where public.da_dong_y(g.id)) x
      where x.so_ngay >= 12 and not exists (select 1 from public.thuong_thang h where h.be_id = x.id and h.thang = p_thang)), '[]'::jsonb),
    'daTrao', coalesce((
      select jsonb_agg(jsonb_build_object('lop', n.lop, 'beId', coalesce(h.be_id::text, ''), 'ten', coalesce(btrim(b.biet_danh), 'Bé đã xoá hồ sơ'), 'ma', n.ma, 'soNgay', n.so_ngay) order by n.lop)
      from (select (k.chi_tiet ->> 'lop')::int as lop, (k.chi_tiet ->> 'ma')::int as ma, (k.chi_tiet ->> 'soNgay')::int as so_ngay from public.nhat_ky_quan_tri k
            where k.hanh_dong = 'trao-thuong' and k.chi_tiet ->> 'thang' = to_char(p_thang, 'YYYY-MM')) n
      left join public.thuong_thang h on h.thang = p_thang and h.lop = n.lop left join public.be b on b.id = h.be_id), '[]'::jsonb));
end
$$;

create or replace function public.quan_tri_trao_thuong(p_thang date, p_be uuid) returns jsonb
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
  if v_be.id is null or v_ma is null or not public.da_dong_y(v_be.gia_dinh_id) then return public.loi_api('DU_LIEU_SAI', 'Bé này không còn tham gia.', false); end if;
  v_so := public.so_ngay_hoc(p_be, p_thang);
  if v_so < 12 then return public.loi_api('DU_LIEU_SAI', 'Bé này chưa học đủ 12 ngày trong tháng.', false); end if;
  perform pg_advisory_xact_lock(hashtext('trao_thuong'));
  if exists (select 1 from public.nhat_ky_quan_tri k where k.hanh_dong = 'trao-thuong' and k.chi_tiet ->> 'thang' = to_char(p_thang, 'YYYY-MM') and (k.chi_tiet ->> 'lop')::int = v_be.lop) then
    return public.loi_api('DU_LIEU_SAI', 'Khối này đã trao thưởng tháng đó rồi.', false);
  end if;
  if exists (select 1 from public.thuong_thang h where h.thang = p_thang and h.be_id = p_be) then
    return public.loi_api('DU_LIEU_SAI', 'Bé này đã được thưởng tháng đó rồi.', false);
  end if;
  -- Giữ nguyên loại gói nhà đó đang có, chỉ cộng ngày
  insert into public.quyen_dung as q (gia_dinh_id, goi_id, het_han_luc, cap_nhat)
  select v_be.gia_dinh_id, g.id, now() + interval '30 days', now() from public.goi g where g.ma = 'thang'
  on conflict (gia_dinh_id) do update set het_han_luc = greatest(q.het_han_luc, now()) + interval '30 days', cap_nhat = now()
  returning q.het_han_luc into v_het;
  insert into public.thuong_thang (thang, lop, be_id, ma, so_ngay, het_han_luc) values (p_thang, v_be.lop, p_be, v_ma, v_so, v_het);
  perform public.ghi_nhat_ky(auth.uid(), 'trao-thuong', v_be.gia_dinh_id::text, jsonb_build_object('thang', to_char(p_thang, 'YYYY-MM'), 'lop', v_be.lop, 'ma', v_ma, 'soNgay', v_so));
  return jsonb_build_object('ok', true, 'hetHanLuc', public.gio_iso(v_het));
end
$$;
