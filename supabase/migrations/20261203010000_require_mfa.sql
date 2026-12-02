-- 二段階認証(TOTP)を有効にしたユーザーは、コードの確認まで済んだログイン(aal2)でなければ
-- データを読み書きできないようにする。有効にしていないユーザーは、これまでどおり使える。

-- 二段階認証の条件を満たしているか(有効にしていない、または aal2 でログインしている)
create or replace function public.is_mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = (select auth.uid()) and f.status = 'verified'
    );
$$;

revoke execute on function public.is_mfa_satisfied() from public, anon;
grant execute on function public.is_mfa_satisfied() to authenticated;

-- すべてのテーブルに「二段階認証の条件」を追加でかける(restrictive は既存のポリシーと AND になる)
create policy "二段階認証" on public.profiles as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));
create policy "二段階認証" on public.goals as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));
create policy "二段階認証" on public.habits as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));
create policy "二段階認証" on public.habit_logs as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));
create policy "二段階認証" on public.xp_transactions as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));
create policy "二段階認証" on public.tasks as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));
create policy "二段階認証" on public.daily_reviews as restrictive for all to authenticated
  using ((select public.is_mfa_satisfied())) with check ((select public.is_mfa_satisfied()));

-- 関数は RLS を通らないため、同じ条件を関数の中でも確かめる(本体は初期スキーマと同じ)
create or replace function public.complete_habit(p_habit_id uuid, p_log_date date)
returns public.habit_logs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_habit public.habits;
  v_log public.habit_logs;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if p_log_date > (now() at time zone 'Asia/Tokyo')::date then
    raise exception 'future_date' using errcode = '22023';
  end if;

  select * into v_log from public.habit_logs
    where habit_id = p_habit_id and log_date = p_log_date and user_id = v_user;
  if found then
    return v_log;
  end if;

  select * into v_habit from public.habits
    where id = p_habit_id and user_id = v_user
    for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_habit.archived_at is not null then
    raise exception 'archived_habit' using errcode = '22023';
  end if;

  insert into public.habit_logs (user_id, habit_id, log_date, xp_awarded)
    values (v_user, p_habit_id, p_log_date, v_habit.xp)
    on conflict (habit_id, log_date) do nothing
    returning * into v_log;
  if v_log.id is null then
    select * into v_log from public.habit_logs
      where habit_id = p_habit_id and log_date = p_log_date;
    return v_log;
  end if;

  insert into public.xp_transactions (user_id, habit_id, log_date, kind, amount)
    values (v_user, p_habit_id, p_log_date, 'earn', v_log.xp_awarded);
  return v_log;
end;
$$;

create or replace function public.cancel_habit(p_habit_id uuid, p_log_date date)
returns public.habit_logs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_log public.habit_logs;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;

  delete from public.habit_logs
    where habit_id = p_habit_id and log_date = p_log_date and user_id = v_user
    returning * into v_log;
  if v_log.id is null then
    return null;
  end if;

  insert into public.xp_transactions (user_id, habit_id, log_date, kind, amount)
    values (v_user, p_habit_id, p_log_date, 'revoke', -v_log.xp_awarded);
  return v_log;
end;
$$;

create or replace function public.end_goal(p_goal_id uuid, p_delete boolean)
returns public.goals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := now();
  v_today text := ((now() at time zone 'Asia/Tokyo')::date)::text;
  v_goal public.goals;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;

  update public.goals g set
    archived_at = coalesce(g.archived_at, v_now),
    deleted_at = case when p_delete then coalesce(g.deleted_at, v_now) else g.deleted_at end,
    pauses = coalesce((
      select jsonb_agg(
        case when p ->> 'resumeDate' is null
          then jsonb_set(p, '{resumeDate}', to_jsonb(v_today))
          else p end
        order by ordinality
      )
      from jsonb_array_elements(g.pauses) with ordinality as e(p, ordinality)
      where not (p ->> 'resumeDate' is null and p ->> 'startDate' = v_today)
    ), '[]'::jsonb)
  where g.id = p_goal_id and g.user_id = v_user
  returning * into v_goal;
  if v_goal.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  update public.habits set archived_at = v_now
    where goal_id = p_goal_id and user_id = v_user and archived_at is null;
  return v_goal;
end;
$$;
