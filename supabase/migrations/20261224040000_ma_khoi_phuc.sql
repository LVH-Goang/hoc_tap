-- Quên mật khẩu tự làm: mỗi tài khoản đăng nhập bằng tên có một mã khôi phục, dùng một lần, dùng xong được mã mới (chủ dự án chọn 24/12/2026).
-- Chỉ lưu bản băm SHA-256 của "tên:mã". Mã do máy tạo khoảng 59 bit nên không dò ngược từ bản băm được.
alter table public.tai_khoan_cap add column ma_bam text check (ma_bam ~ '^[0-9a-f]{64}$');

-- dat_ma_khoi_phuc (nội bộ): gắn mã cho tài khoản vừa tạo, vừa được đặt lại mật khẩu, hoặc vừa gõ đúng mật khẩu để xin mã mới
create function public.dat_ma_khoi_phuc(p_ten text, p_bam text) returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.tai_khoan_cap set ma_bam = p_bam where ten = p_ten;
  return found;
end
$$;

-- dung_ma_khoi_phuc (nội bộ): đúng tên và mã thì đổi ngay sang mã mới trong cùng một câu lệnh (hai yêu cầu cùng lúc chỉ một cái được),
-- đăng xuất mọi máy, trả mã người dùng. Sai thì null, không nói sai tên hay sai mã.
create function public.dung_ma_khoi_phuc(p_ten text, p_bam_cu text, p_bam_moi text) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  update public.tai_khoan_cap set ma_bam = p_bam_moi where ten = p_ten and ma_bam = p_bam_cu returning user_id into v_id;
  if v_id is not null then delete from auth.sessions where user_id = v_id; end if;
  return v_id;
end
$$;

revoke execute on function public.dat_ma_khoi_phuc(text, text) from public, anon, authenticated;
revoke execute on function public.dung_ma_khoi_phuc(text, text, text) from public, anon, authenticated;
grant execute on function public.dat_ma_khoi_phuc(text, text) to service_role;
grant execute on function public.dung_ma_khoi_phuc(text, text, text) to service_role;
