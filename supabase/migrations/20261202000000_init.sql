-- Habit Quest の初期スキーマ
-- すべての行はログインユーザー(auth.uid())のものだけを読み書きできる(RLS)。
-- 達成記録(habit_logs)と XP 履歴(xp_transactions)は直接書き込めず、
-- 関数 complete_habit / cancel_habit を通して1つのトランザクションで更新する。

-- updated_at を自動で更新する
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- プロフィール ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 30),
  -- 目標ごとのキャラクターの導入前の設定(既存データの移行用)
  character_id text not null default 'shimaenaga',
  body_type text not null default 'slim' check (body_type in ('slim', 'chubby')),
  growth_period integer not null default 90 check (growth_period in (30, 60, 90, 180)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 目標 -----------------------------------------------------------------------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  reason text not null default '' check (char_length(reason) <= 200),
  start_date date not null,
  due_date date,
  -- [{ "startDate": "YYYY-MM-DD", "resumeDate": "YYYY-MM-DD" | null }]
  pauses jsonb not null default '[]'::jsonb check (jsonb_typeof(pauses) = 'array'),
  character_id text not null,
  body_type text not null check (body_type in ('slim', 'chubby')),
  growth_period integer not null check (growth_period in (30, 60, 90, 180)),
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date is null or due_date >= start_date)
);
create index goals_user_id_idx on public.goals (user_id);

-- 習慣(必ずどれかの目標に属する) -------------------------------------------
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id),
  name text not null check (char_length(name) between 1 and 30),
  category text not null check (category in ('fitness', 'learning', 'work', 'reading', 'life', 'other')),
  xp integer not null check (xp between 1 and 1000),
  -- { "type": "daily" } | { "type": "weekdays", "days": [0-6] } | { "type": "weekly", "times": 1-6 }
  frequency jsonb not null check (frequency ->> 'type' in ('daily', 'weekdays', 'weekly')),
  -- { "value": 1-999, "unit": "minutes" | "count" } | null
  target jsonb,
  icon text not null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index habits_user_id_idx on public.habits (user_id);
create index habits_goal_id_idx on public.habits (goal_id);

-- 達成記録(1つの習慣につき1日1件) -----------------------------------------
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id),
  log_date date not null,
  -- 付与した時点の XP。習慣の XP を後で変えても変わらない
  xp_awarded integer not null,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);
create index habit_logs_user_id_idx on public.habit_logs (user_id);

-- XP 履歴(合計が累計 XP) ----------------------------------------------------
create table public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id),
  log_date date not null,
  kind text not null check (kind in ('earn', 'revoke')),
  amount integer not null,
  created_at timestamptz not null default now(),
  check ((kind = 'earn' and amount >= 0) or (kind = 'revoke' and amount <= 0))
);
create index xp_transactions_user_id_idx on public.xp_transactions (user_id);

-- タスク(1回きり。完了しても XP は付かない) --------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 500),
  due_date date,
  priority text not null check (priority in ('high', 'medium', 'low')),
  goal_id uuid references public.goals (id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_user_id_idx on public.tasks (user_id);

-- 振り返り(1日1件) ---------------------------------------------------------
create table public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  review_date date not null,
  accomplishments text not null default '' check (char_length(accomplishments) <= 1000),
  impression text not null default '' check (char_length(impression) <= 1000),
  tomorrow text not null default '' check (char_length(tomorrow) <= 1000),
  memo text not null default '' check (char_length(memo) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, review_date)
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger goals_updated_at before update on public.goals
  for each row execute function public.set_updated_at();
create trigger habits_updated_at before update on public.habits
  for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger daily_reviews_updated_at before update on public.daily_reviews
  for each row execute function public.set_updated_at();

-- RLS ------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.tasks enable row level security;
alter table public.daily_reviews enable row level security;

create policy "自分のプロフィール" on public.profiles
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "自分の目標" on public.goals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 習慣は自分の取り組み中の目標にだけ入れられる
create policy "自分の習慣を読む" on public.habits
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "自分の習慣を作る" on public.habits
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = (select auth.uid())
        and g.archived_at is null and g.deleted_at is null
    )
  );
create policy "自分の習慣を変える" on public.habits
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = (select auth.uid())
        and g.archived_at is null and g.deleted_at is null
    )
  );

-- 達成記録と XP 履歴は読むだけ(書き込みは関数から)
create policy "自分の達成記録を読む" on public.habit_logs
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "自分の XP 履歴を読む" on public.xp_transactions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "自分のタスク" on public.tasks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      goal_id is null
      or exists (select 1 from public.goals g where g.id = goal_id and g.user_id = (select auth.uid()))
    )
  );

create policy "自分の振り返り" on public.daily_reviews
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 新規登録したらプロフィールを作る -------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 達成(冪等。すでに達成済みならその記録を返す) -----------------------------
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
    -- 同時に押された場合は、先に入った記録を返す
    select * into v_log from public.habit_logs
      where habit_id = p_habit_id and log_date = p_log_date;
    return v_log;
  end if;

  insert into public.xp_transactions (user_id, habit_id, log_date, kind, amount)
    values (v_user, p_habit_id, p_log_date, 'earn', v_log.xp_awarded);
  return v_log;
end;
$$;

-- 取り消し(冪等。記録がなければ null) ---------------------------------------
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

-- 目標を終える・削除する。取り組み中の習慣も一緒にアーカイブし、停止中なら停止を閉じる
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

-- このブラウザ(localStorage)のデータをまとめて取り込む。
-- まだ何も記録していないユーザーだけが使え、全部入るか何も入らないかのどちらか
create or replace function public.import_local_data(p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if exists (select 1 from public.goals where user_id = v_user)
    or exists (select 1 from public.habits where user_id = v_user)
    or exists (select 1 from public.tasks where user_id = v_user)
    or exists (select 1 from public.daily_reviews where user_id = v_user) then
    raise exception 'already_has_data' using errcode = '23505';
  end if;

  insert into public.goals (id, user_id, name, reason, start_date, due_date, pauses,
      character_id, body_type, growth_period, archived_at, deleted_at, created_at, updated_at)
    select r.id, v_user, r.name, r.reason, r.start_date, r.due_date, r.pauses,
      r.character_id, r.body_type, r.growth_period, r.archived_at, r.deleted_at, r.created_at, r.updated_at
    from jsonb_populate_recordset(null::public.goals, p_data -> 'goals') r;

  insert into public.habits (id, user_id, goal_id, name, category, xp, frequency, target,
      icon, archived_at, created_at, updated_at)
    select r.id, v_user, r.goal_id, r.name, r.category, r.xp, r.frequency, r.target,
      r.icon, r.archived_at, r.created_at, r.updated_at
    from jsonb_populate_recordset(null::public.habits, p_data -> 'habits') r;

  insert into public.habit_logs (id, user_id, habit_id, log_date, xp_awarded, created_at)
    select r.id, v_user, r.habit_id, r.log_date, r.xp_awarded, r.created_at
    from jsonb_populate_recordset(null::public.habit_logs, p_data -> 'habit_logs') r;

  insert into public.xp_transactions (id, user_id, habit_id, log_date, kind, amount, created_at)
    select r.id, v_user, r.habit_id, r.log_date, r.kind, r.amount, r.created_at
    from jsonb_populate_recordset(null::public.xp_transactions, p_data -> 'xp_transactions') r;

  insert into public.tasks (id, user_id, name, description, due_date, priority, goal_id,
      completed_at, created_at, updated_at)
    select r.id, v_user, r.name, r.description, r.due_date, r.priority, r.goal_id,
      r.completed_at, r.created_at, r.updated_at
    from jsonb_populate_recordset(null::public.tasks, p_data -> 'tasks') r;

  insert into public.daily_reviews (id, user_id, review_date, accomplishments, impression,
      tomorrow, memo, created_at, updated_at)
    select r.id, v_user, r.review_date, r.accomplishments, r.impression, r.tomorrow,
      r.memo, r.created_at, r.updated_at
    from jsonb_populate_recordset(null::public.daily_reviews, p_data -> 'daily_reviews') r;

  return jsonb_build_object(
    'goals', jsonb_array_length(coalesce(p_data -> 'goals', '[]'::jsonb)),
    'habits', jsonb_array_length(coalesce(p_data -> 'habits', '[]'::jsonb)),
    'habit_logs', jsonb_array_length(coalesce(p_data -> 'habit_logs', '[]'::jsonb))
  );
end;
$$;

-- 関数はログインユーザーだけが呼べる
revoke execute on function public.complete_habit(uuid, date) from public, anon;
revoke execute on function public.cancel_habit(uuid, date) from public, anon;
revoke execute on function public.end_goal(uuid, boolean) from public, anon;
revoke execute on function public.import_local_data(jsonb) from public, anon;
grant execute on function public.complete_habit(uuid, date) to authenticated;
grant execute on function public.cancel_habit(uuid, date) to authenticated;
grant execute on function public.end_goal(uuid, boolean) to authenticated;
grant execute on function public.import_local_data(jsonb) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
