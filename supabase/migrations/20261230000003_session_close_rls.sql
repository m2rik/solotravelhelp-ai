-- Allow session participants (traveler or volunteer) to close or report their own sessions
-- so travelers can free up one of their 2 active chat slots without waiting for the 4h auto-expiry.
create policy "Participants close or report own sessions"
  on public.help_sessions for update
  using (auth.uid() = traveler_id or auth.uid() = volunteer_id)
  with check (
    (auth.uid() = traveler_id or auth.uid() = volunteer_id)
    and status in ('closed', 'reported')
  );
