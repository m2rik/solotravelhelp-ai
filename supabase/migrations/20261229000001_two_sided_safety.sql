-- 1. Volunteer profiles (separate from traveler accounts)
create table public.volunteer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  city_code text not null,
  display_name text not null,
  languages text[] not null default '{}',
  is_verified boolean not null default false,
  max_concurrent_chats int not null default 3 check (max_concurrent_chats between 1 and 10),
  created_at timestamptz not null default now()
);

-- 2. Scheduled availability windows
create table public.volunteer_windows (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.volunteer_profiles(user_id) on delete cascade,
  city_code text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);

-- 3. Active help sessions (chat first, call later)
create type public.session_status as enum ('open', 'closed', 'reported');

create table public.help_sessions (
  id uuid primary key default gen_random_uuid(),
  traveler_id uuid not null references auth.users(id) on delete cascade,
  volunteer_id uuid not null references public.volunteer_profiles(user_id) on delete cascade,
  window_id uuid not null references public.volunteer_windows(id),
  city_code text not null,
  status public.session_status not null default 'open',
  call_requested boolean not null default false,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create unique index idx_one_session_per_window
  on public.help_sessions (traveler_id, volunteer_id, window_id);

-- 4. Chat messages
create table public.session_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.help_sessions(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create or replace function public.enforce_traveler_chat_cap()
returns trigger as $$
begin
  if (
    select count(*) from public.help_sessions
    where traveler_id = new.traveler_id and status = 'open'
  ) >= 2 then
    raise exception 'Traveler already has 2 active help sessions';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_traveler_chat_cap
  before insert on public.help_sessions
  for each row execute function public.enforce_traveler_chat_cap();

alter table public.volunteer_profiles enable row level security;
alter table public.volunteer_windows enable row level security;
alter table public.help_sessions enable row level security;
alter table public.session_messages enable row level security;

create policy "Read public volunteer profiles"
  on public.volunteer_profiles for select using (true);

create policy "Volunteer manages own profile"
  on public.volunteer_profiles for all using (auth.uid() = user_id);

create policy "Read active windows"
  on public.volunteer_windows for select using (ends_at > now());

create policy "Participants read own sessions"
  on public.help_sessions for select
  using (auth.uid() = traveler_id or auth.uid() = volunteer_id);

create policy "Traveler opens session"
  on public.help_sessions for insert
  with check (auth.uid() = traveler_id);

create policy "Participants read/send messages"
  on public.session_messages for all
  using (
    exists (
      select 1 from public.help_sessions s
      where s.id = session_id
        and (s.traveler_id = auth.uid() or s.volunteer_id = auth.uid())
    )
  );
