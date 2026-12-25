-- Sửa thưởng tháng và báo cáo sau phản biện (24/12/2026):
-- 1. Một bé chỉ được thưởng một lần mỗi tháng, kể cả khi phụ huynh đổi lớp sau lần trao đầu.
-- 2. Phụ huynh dừng đồng bộ (rút đồng ý) thì bé không còn được xét và không còn được công bố.
-- 3. Không cất bản chép biệt danh: đổi biệt danh là danh sách công bố đổi theo.
-- 4. Xoá bé thì dòng thưởng còn lại nhưng không gắn với ai, để khối đó không bị trao lần hai.
-- 5. Báo cáo: số bé học đếm cả lượt ôn và bài làm dở; tiền tính cả khoản đến trễ hay sai số mà quản trị đã cấp gói.
alter table public.thuong_thang drop column ten;
alter table public.thuong_thang alter column be_id drop not null;
alter table public.thuong_thang drop constraint thuong_thang_be_id_fkey;
alter table public.thuong_thang add constraint thuong_thang_be_id_fkey foreign key (be_id) references public.be (id) on delete set null;
drop index public.thuong_thang_be_idx;
alter table public.thuong_thang add constraint thuong_thang_be_mot_lan unique (be_id, thang);
create index tra_loi_ngay_idx on public.tra_loi (ngay, be_id);

create or replace function public.thuong_cua_toi() returns jsonb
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
      select jsonb_agg(jsonb_build_object('thang', to_char(h.thang, 'YYYY-MM'), 'lop', h.lop, 'ten', btrim(b.biet_danh), 'ma', coalesce(t.ma, h.ma), 'cuaToi', b.gia_dinh_id = v_gd, 'moi', h.luc > now() - interval '30 days') order by h.thang desc, h.lop)
      from public.thuong_thang h join public.be b on b.id = h.be_id left join public.thuong_tham_gia t on t.be_id = b.id
      where h.thang >= (v_nay - interval '6 months')::date
        and (b.gia_dinh_id = v_gd or (t.be_id is not null and public.da_dong_y(b.gia_dinh_id)))), '[]'::jsonb));
end
$$;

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
      select jsonb_agg(jsonb_build_object('lop', h.lop, 'beId', coalesce(h.be_id::text, ''), 'ten', coalesce(btrim(b.biet_danh), 'Bé đã xoá hồ sơ'), 'ma', h.ma, 'soNgay', h.so_ngay) order by h.lop)
      from public.thuong_thang h left join public.be b on b.id = h.be_id where h.thang = p_thang), '[]'::jsonb));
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
  if exists (select 1 from public.thuong_thang h where h.thang = p_thang and h.lop = v_be.lop) then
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

create or replace function public.quan_tri_bao_cao() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_tu timestamptz := (v_nay - 29)::timestamp at time zone 'Asia/Ho_Chi_Minh';
  v_ra jsonb;
begin
  if v_loi is not null then return v_loi; end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-bao-cao', '', '{}'::jsonb);
  with
  thu as (select g.so_tien, to_char(g.luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') as thang from public.giao_dich g
          where g.ket_qua = 'da-mo-goi' or (g.da_xu_ly and exists (select 1 from public.don_hang d where d.id = g.don_id and d.trang_thai = 'da-tra'))),
  luot as (select l.be_id, l.ma_bai, l.so_cau, l.so_dung, l.ket_thuc, (l.ket_thuc at time zone 'Asia/Ho_Chi_Minh')::date as ngay
           from public.luot_hoc l where l.ket_thuc >= v_tu and l.ket_thuc < (v_nay + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'),
  hoc as (select distinct t.be_id, t.ngay from public.tra_loi t where t.ngay between v_nay - 29 and v_nay),
  bai as (select ma_bai, count(*)::int as luot, sum(so_cau)::int as cau, sum(so_dung)::int as dung from luot group by ma_bai)
  select jsonb_build_object('ok', true,
    'soNha', (select count(*) from public.gia_dinh g where not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'nhaMoi', (select count(*) from public.gia_dinh g where g.tao_luc >= v_tu and not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'beTheoLop', (select jsonb_agg(jsonb_build_object('lop', k, 'so', (select count(*) from public.be b where b.lop = k),
        'dangHoc', (select count(distinct h.be_id) from hoc h join public.be b on b.id = h.be_id where b.lop = k and h.ngay > v_nay - 7)) order by k) from generate_series(1, 5) k),
    'theoNgay', (select jsonb_agg(jsonb_build_object('ngay', to_char(d, 'YYYY-MM-DD'), 'be', (select count(*) from hoc where ngay = d::date),
        'luot', (select count(*) from luot where ngay = d::date)) order by d) from generate_series(v_nay - 29, v_nay, interval '1 day') d),
    'baiNhieu', coalesce((select jsonb_agg(jsonb_build_object('ma', x.ma_bai, 'luot', x.luot, 'dung', x.dung, 'cau', x.cau) order by x.luot desc, x.ma_bai) from (select * from bai order by luot desc, ma_bai limit 5) x), '[]'::jsonb),
    'baiKho', coalesce((select jsonb_agg(jsonb_build_object('ma', x.ma_bai, 'luot', x.luot, 'dung', x.dung, 'cau', x.cau) order by x.dung::numeric / x.cau, x.ma_bai)
        from (select * from bai where luot >= 5 and cau > 0 and dung < cau * 0.8 order by dung::numeric / cau, ma_bai limit 5) x), '[]'::jsonb),
    'vip', (select count(*) from public.vip),
    'conGoi', (select count(*) from public.quyen_dung where het_han_luc > now()),
    'sapHet', (select count(*) from public.quyen_dung where het_han_luc > now() and het_han_luc <= now() + interval '7 days'),
    'choXuLy', (select count(*) from public.giao_dich where ket_qua = 'cho-kiem-tra' and not da_xu_ly),
    'thu', (select jsonb_agg(jsonb_build_object('thang', to_char(t, 'YYYY-MM'),
        'tien', (select coalesce(sum(so_tien), 0) from thu where thu.thang = to_char(t, 'YYYY-MM')),
        'don', (select count(*) from thu where thu.thang = to_char(t, 'YYYY-MM'))) order by t)
        from generate_series(date_trunc('month', v_nay::timestamp) - interval '5 months', date_trunc('month', v_nay::timestamp), interval '1 month') t)
  ) into v_ra;
  return v_ra;
end
$$;
