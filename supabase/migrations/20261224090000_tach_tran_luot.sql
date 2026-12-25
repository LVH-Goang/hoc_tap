-- Trần 300 lượt một giờ của cả web tính riêng cho đăng ký và cho quên mật khẩu: ai đó gửi dồn một bên thì bên kia vẫn dùng được.
alter table public.luot_dang_ky add column viec text not null default 'dang-ky' check (viec in ('dang-ky', 'quen'));

drop function public.xin_dang_ky(text);
-- xin_dang_ky (nội bộ, Edge dang-ky và quen-mat-khau): true nếu còn lượt. Mỗi nơi 5 lượt một giờ cho mỗi việc, cả web 300 lượt một giờ cho mỗi việc.
create function public.xin_dang_ky(p_noi text, p_viec text) returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('xin_dang_ky')); -- hai lượt cùng lúc không cùng lọt qua giới hạn
  delete from public.luot_dang_ky where luc < now() - interval '1 day';
  if (select count(*) from public.luot_dang_ky where noi = p_noi and viec = p_viec and luc > now() - interval '1 hour') >= 5
     or (select count(*) from public.luot_dang_ky where viec = p_viec and luc > now() - interval '1 hour') >= 300 then
    return false;
  end if;
  insert into public.luot_dang_ky (noi, viec) values (p_noi, p_viec);
  return true;
end
$$;
revoke execute on function public.xin_dang_ky(text, text) from public, anon, authenticated;
grant execute on function public.xin_dang_ky(text, text) to service_role;
