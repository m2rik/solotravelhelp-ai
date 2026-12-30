begin;
select plan(4);

select is(
  (select count(*) from pg_tables
   where schemaname = 'public'
     and tablename in ('volunteer_profiles', 'help_sessions', 'session_messages', 'volunteer_problem_claims')
     and rowsecurity = true),
  4::bigint,
  'RLS must be enabled on all core safety and claims tables'
);

select has_index(
  'public', 'help_sessions', 'idx_one_session_per_window',
  'Must enforce one session/call per traveler-volunteer-window'
);

select has_trigger(
  'public', 'help_sessions', 'trg_session_safety_and_capacity',
  'Must enforce verified-only volunteers, volunteer capacity, and max 2 concurrent active chats per traveler'
);

select has_function(
  'public', 'get_active_solvers', array['text', 'text'],
  'Must provide get_active_solvers RPC for the slide-over window'
);

select * from finish();
rollback;
