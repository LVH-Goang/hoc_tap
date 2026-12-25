-- Mỗi nhà tối đa 3 bé (chủ dự án quyết ngày 24/12/2026, trước đây là 10).
-- Chỉ chặn khi thêm bé thật sự mới: nhà cũ đang có nhiều hơn 3 bé vẫn sửa và đồng bộ được các bé đã có
-- (upsert luôn chạy trigger BEFORE INSERT, kể cả khi rơi vào nhánh sửa).
create or replace function public.bao_ve_be() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.gia_dinh_id is distinct from old.gia_dinh_id then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không đổi được mã hoặc chủ của hồ sơ bé.';
    end if;
  elsif not exists (select 1 from public.be b where b.gia_dinh_id = new.gia_dinh_id and b.id = new.id)
    and (select count(*) from public.be b where b.gia_dinh_id = new.gia_dinh_id and b.id <> new.id) >= 3 then
    raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Mỗi gia đình có tối đa 3 bé.';
  end if;
  return new;
end
$$;
