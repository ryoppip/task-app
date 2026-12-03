-- ログイン中のユーザーが、自分のアカウントを削除する。
-- パスワードを確かめてから auth.users を削除し、目標・習慣・記録などは外部キーの
-- on delete cascade でまとめて消える。二段階認証が有効な人は、コード確認後(aal2)だけ。
-- (20261203010000_require_mfa.sql の is_mfa_satisfied を使うため、その後に実行する)
create or replace function public.delete_account(p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_hash text;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;

  select encrypted_password into v_hash from auth.users where id = v_user;
  if v_hash is null or v_hash = ''
    or extensions.crypt(p_password, v_hash) <> v_hash then
    raise exception 'invalid_password' using errcode = '28P01';
  end if;

  delete from auth.users where id = v_user;
end;
$$;

revoke execute on function public.delete_account(text) from public, anon;
grant execute on function public.delete_account(text) to authenticated;
