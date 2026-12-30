-- 1. Problem-solver claims (helpers vote/claim specific problems they can solve)
create table public.volunteer_problem_claims (
  volunteer_id uuid not null references public.volunteer_profiles(user_id) on delete cascade,
  problem_id text not null,
  city_code text not null,
  solved_count int not null default 0,
  claimed_at timestamptz not null default now(),
  primary key (volunteer_id, problem_id)
);

create index idx_claims_by_problem_city
  on public.volunteer_problem_claims (problem_id, city_code);

-- 2. Add auto-expiry & safety reporting columns to help_sessions
alter table public.help_sessions
  add column if not exists problem_id text,
  add column if not exists expires_at timestamptz not null default (now() + interval '4 hours'),
  add column if not exists report_reason text;

-- 3. Prevent bad actors & overloaded volunteers at the DB level
create or replace function public.enforce_session_safety_and_capacity()
returns trigger as $$
declare
  v_verified boolean;
  v_max_chats int;
  v_open_for_volunteer int;
  v_open_for_traveler int;
begin
  -- Verify target volunteer is actually verified
  select is_verified, max_concurrent_chats
    into v_verified, v_max_chats
  from public.volunteer_profiles
  where user_id = new.volunteer_id;

  if not coalesce(v_verified, false) then
    raise exception 'Only verified volunteers can accept live help sessions';
  end if;

  -- Check volunteer capacity (excluding expired sessions)
  select count(*) into v_open_for_volunteer
  from public.help_sessions
  where volunteer_id = new.volunteer_id
    and status = 'open'
    and expires_at > now();

  if v_open_for_volunteer >= v_max_chats then
    raise exception 'Volunteer is currently at max concurrent chat capacity';
  end if;

  -- Check traveler cap (max 2 active, non-expired chats)
  select count(*) into v_open_for_traveler
  from public.help_sessions
  where traveler_id = new.traveler_id
    and status = 'open'
    and expires_at > now();

  if v_open_for_traveler >= 2 then
    raise exception 'Traveler already has 2 active help sessions';
  end if;

  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_traveler_chat_cap on public.help_sessions;
create trigger trg_session_safety_and_capacity
  before insert on public.help_sessions
  for each row execute function public.enforce_session_safety_and_capacity();

-- 4. Fast lookup function for the "Right Problem Solvers" slide-over window
create or replace function public.get_active_solvers(
  p_problem_id text,
  p_city_code text
)
returns table (
  volunteer_id uuid,
  display_name text,
  languages text[],
  solved_count int,
  active_chats bigint,
  window_id uuid
) language sql stable as $$
  select
    vp.user_id as volunteer_id,
    vp.display_name,
    vp.languages,
    vpc.solved_count,
    (
      select count(*) from public.help_sessions hs
      where hs.volunteer_id = vp.user_id
        and hs.status = 'open'
        and hs.expires_at > now()
    ) as active_chats,
    vw.id as window_id
  from public.volunteer_problem_claims vpc
  join public.volunteer_profiles vp on vp.user_id = vpc.volunteer_id
  join public.volunteer_windows vw on vw.volunteer_id = vp.user_id
  where vpc.problem_id = p_problem_id
    and vpc.city_code = p_city_code
    and vp.is_verified = true
    and vw.starts_at <= now()
    and vw.ends_at > now()
  order by vpc.solved_count desc, active_chats asc;
$$;

-- Enable RLS on claims
alter table public.volunteer_problem_claims enable row level security;

create policy "Anyone can view verified problem claims"
  on public.volunteer_problem_claims for select using (true);

create policy "Volunteers manage own problem claims"
  on public.volunteer_problem_claims for all
  using (auth.uid() = volunteer_id)
  with check (auth.uid() = volunteer_id);
