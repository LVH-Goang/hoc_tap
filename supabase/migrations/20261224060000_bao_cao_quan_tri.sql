-- Báo cáo ở trang quản trị: chỉ số tổng của cả web. Không trả tên bé, mã bé hay tên nhà nào.
create index if not exists luot_hoc_ket_thuc_idx on public.luot_hoc (ket_thuc);

-- quan_tri_bao_cao (RPC): chỉ quan-tri, bắt buộc aal2, ghi nhật ký. SECURITY DEFINER vì đếm trên dữ liệu của mọi nhà.
-- Ngày tính theo giờ Việt Nam. Bài ít hơn 5 lượt trong 30 ngày thì chưa xếp vào nhóm hay sai: quá ít để kết luận.
-- Tiền: chỉ những khoản đã nhận và đã mở gói; khoản chờ xử lý đếm riêng.
create function public.quan_tri_bao_cao() returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_loi jsonb := public.kiem_quan_tri();
  v_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_tu timestamptz := (v_nay - 29)::timestamp at time zone 'Asia/Ho_Chi_Minh';
  v_7 timestamptz := (v_nay - 6)::timestamp at time zone 'Asia/Ho_Chi_Minh';
  v_ra jsonb;
begin
  if v_loi is not null then return v_loi; end if;
  perform public.ghi_nhat_ky(auth.uid(), 'xem-bao-cao', '', '{}'::jsonb);
  with
  luot as (select l.be_id, l.ma_bai, l.so_cau, l.so_dung, l.ket_thuc, (l.ket_thuc at time zone 'Asia/Ho_Chi_Minh')::date as ngay
           from public.luot_hoc l where l.ket_thuc >= v_tu and l.ket_thuc < (v_nay + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'),
  bai as (select ma_bai, count(*)::int as luot, sum(so_cau)::int as cau, sum(so_dung)::int as dung from luot group by ma_bai)
  select jsonb_build_object('ok', true,
    'soNha', (select count(*) from public.gia_dinh g where not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'nhaMoi', (select count(*) from public.gia_dinh g where g.tao_luc >= v_tu and not exists (select 1 from public.vai_tro_quan_tri v where v.user_id = g.chu_id)),
    'beTheoLop', (select jsonb_agg(jsonb_build_object('lop', k, 'so', (select count(*) from public.be b where b.lop = k),
        'dangHoc', (select count(distinct l.be_id) from luot l join public.be b on b.id = l.be_id where b.lop = k and l.ket_thuc >= v_7)) order by k) from generate_series(1, 5) k),
    'theoNgay', (select jsonb_agg(jsonb_build_object('ngay', to_char(d, 'YYYY-MM-DD'), 'be', (select count(distinct be_id) from luot where ngay = d::date),
        'luot', (select count(*) from luot where ngay = d::date)) order by d) from generate_series(v_nay - 29, v_nay, interval '1 day') d),
    'baiNhieu', coalesce((select jsonb_agg(jsonb_build_object('ma', x.ma_bai, 'luot', x.luot, 'dung', x.dung, 'cau', x.cau) order by x.luot desc, x.ma_bai) from (select * from bai order by luot desc, ma_bai limit 5) x), '[]'::jsonb),
    'baiKho', coalesce((select jsonb_agg(jsonb_build_object('ma', x.ma_bai, 'luot', x.luot, 'dung', x.dung, 'cau', x.cau) order by x.dung::numeric / x.cau, x.ma_bai)
        from (select * from bai where luot >= 5 and cau > 0 and dung < cau * 0.8 order by dung::numeric / cau, ma_bai limit 5) x), '[]'::jsonb),
    'vip', (select count(*) from public.vip),
    'conGoi', (select count(*) from public.quyen_dung where het_han_luc > now()),
    'sapHet', (select count(*) from public.quyen_dung where het_han_luc > now() and het_han_luc <= now() + interval '7 days'),
    'choXuLy', (select count(*) from public.giao_dich where ket_qua = 'cho-kiem-tra' and not da_xu_ly),
    'thu', (select jsonb_agg(jsonb_build_object('thang', to_char(t, 'YYYY-MM'),
        'tien', (select coalesce(sum(g.so_tien), 0) from public.giao_dich g where g.ket_qua = 'da-mo-goi' and to_char(g.luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') = to_char(t, 'YYYY-MM')),
        'don', (select count(*) from public.giao_dich g where g.ket_qua = 'da-mo-goi' and to_char(g.luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') = to_char(t, 'YYYY-MM'))) order by t)
        from generate_series(date_trunc('month', v_nay::timestamp) - interval '5 months', date_trunc('month', v_nay::timestamp), interval '1 month') t)
  ) into v_ra;
  return v_ra;
end
$$;
revoke execute on function public.quan_tri_bao_cao() from public, anon;
grant execute on function public.quan_tri_bao_cao() to authenticated;
