-- V1: giới hạn 10 bé mỗi nhà chỉ áp cho dòng thật sự mới.
-- Upsert (INSERT ... ON CONFLICT DO UPDATE) luôn chạy trigger BEFORE INSERT kể cả khi rơi vào nhánh sửa,
-- nên nhà đủ 10 bé mà sửa một bé có sẵn bằng upsert bị từ chối nhầm. Đếm các bé khác id đang ghi:
-- sửa bé đã có thì tối đa 9 bé khác (qua), thêm bé thứ 11 thì có 10 bé khác (bị từ chối).
create or replace function public.bao_ve_be() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.gia_dinh_id is distinct from old.gia_dinh_id then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Không đổi được mã hoặc chủ của hồ sơ bé.';
    end if;
  else
    if (select count(*) from public.be b where b.gia_dinh_id = new.gia_dinh_id and b.id <> new.id) >= 10 then
      raise exception 'DU_LIEU_SAI' using errcode = 'PT400', detail = 'Mỗi gia đình có tối đa 10 bé.';
    end if;
  end if;
  return new;
end
$$;
