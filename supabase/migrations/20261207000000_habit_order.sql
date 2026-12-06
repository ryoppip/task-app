-- 習慣の時間帯(朝・昼・夜・いつでも)と並び順を追加する

alter table public.habits
  add column time_of_day text not null default 'anytime'
    check (time_of_day in ('morning', 'daytime', 'evening', 'anytime')),
  add column sort_order integer not null default 0;

-- 今ある習慣は、作った順に並べておく
update public.habits h set sort_order = o.position
from (
  select id, (row_number() over (partition by user_id order by created_at) - 1)::integer as position
  from public.habits
) o
where h.id = o.id;

-- 新しい習慣は、そのユーザーの習慣のいちばん後ろに入れる
create or replace function public.set_habit_sort_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.sort_order := coalesce(
    (select max(sort_order) + 1 from public.habits where user_id = new.user_id),
    0
  );
  return new;
end;
$$;

create trigger habits_sort_order before insert on public.habits
  for each row execute function public.set_habit_sort_order();

-- 並べ替え。渡した順に 0, 1, 2… を振る(RLS がかかるので、自分の習慣だけが変わる)
create or replace function public.reorder_habits(p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.habits h set sort_order = (o.ord - 1)::integer
  from unnest(p_ids) with ordinality as o(id, ord)
  where h.id = o.id;
$$;

revoke execute on function public.reorder_habits(uuid[]) from public, anon;
grant execute on function public.reorder_habits(uuid[]) to authenticated;
