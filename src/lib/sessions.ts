import type { SupabaseClient } from '@supabase/supabase-js';
import type { ActiveSolver, HelpSession } from '@/types/solotravel';

export type SessionErrorKind =
  | 'offline'
  | 'unauthenticated'
  | 'traveler_chat_cap'
  | 'volunteer_at_capacity'
  | 'unverified_volunteer'
  | 'window_already_used'
  | 'unknown';

export interface SessionActionError {
  kind: SessionErrorKind;
  message: string;
}

export interface OpenSessionResult {
  session: HelpSession;
  currentUserId: string;
  reused: boolean;
}

export interface ActiveChatContext {
  session: HelpSession;
  currentUserId: string;
  volunteerName: string;
  problemTitle: string;
}

export function classifySessionError(err: {
  code?: string | null;
  message?: string | null;
  details?: string | null;
}): SessionActionError {
  const raw = `${err.message ?? ''} ${err.details ?? ''}`.toLowerCase();

  if (raw.includes('already has 2 active help sessions')) {
    return {
      kind: 'traveler_chat_cap',
      message:
        'You already have 2 active chats open (the maximum at one time). End an existing chat below to free up a slot, or wait for inactive chats to auto-expire after 4 hours.',
    };
  }

  if (raw.includes('max concurrent chat capacity')) {
    return {
      kind: 'volunteer_at_capacity',
      message:
        'This volunteer is currently at their maximum concurrent chat capacity. Please choose another online solver.',
    };
  }

  if (raw.includes('only verified volunteers')) {
    return {
      kind: 'unverified_volunteer',
      message:
        'Only verified volunteers can accept live help sessions. Please choose a verified solver.',
    };
  }

  if (err.code === '23505' || raw.includes('idx_one_session_per_window')) {
    return {
      kind: 'window_already_used',
      message:
        'You already had a session with this volunteer during their current availability window. Pick another online solver or try again in a later window.',
    };
  }

  return {
    kind: 'unknown',
    message: err.message || 'Unable to start live chat right now. Please try again.',
  };
}

export async function listOpenTravelerSessions(
  supabase: SupabaseClient,
  travelerId: string
): Promise<HelpSession[]> {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('help_sessions')
    .select('*')
    .eq('traveler_id', travelerId)
    .eq('status', 'open')
    .gt('expires_at', nowIso)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  return data as HelpSession[];
}

export async function openOrCreateHelpSession(
  supabase: SupabaseClient | null,
  params: {
    problemId: string;
    cityCode: string;
    solver: ActiveSolver;
  }
): Promise<{ data?: OpenSessionResult; error?: SessionActionError }> {
  if (!supabase) {
    return {
      error: {
        kind: 'offline',
        message:
          'Live volunteer chat is unavailable offline or before Supabase is configured. Use the cached steps and Tier 0 emergency contacts above.',
      },
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: {
        kind: 'unauthenticated',
        message:
          'Sign in to your traveler account to open a masked live chat with a verified volunteer.',
      },
    };
  }

  // Check if a session already exists for this (traveler, volunteer, window) slot
  const { data: existingSessions } = await supabase
    .from('help_sessions')
    .select('*')
    .eq('traveler_id', user.id)
    .eq('volunteer_id', params.solver.volunteer_id)
    .eq('window_id', params.solver.window_id)
    .limit(1);

  const existing = (existingSessions?.[0] as HelpSession | undefined) ?? undefined;
  if (existing) {
    const isNotExpired = new Date(existing.expires_at).getTime() > Date.now();
    if (existing.status === 'open' && isNotExpired) {
      return {
        data: {
          session: existing,
          currentUserId: user.id,
          reused: true,
        },
      };
    }

    return {
      error: {
        kind: 'window_already_used',
        message:
          'You already used your session with this volunteer during this availability window. Try another online solver or wait for their next window.',
      },
    };
  }

  const { data: created, error: insertError } = await supabase
    .from('help_sessions')
    .insert({
      traveler_id: user.id,
      volunteer_id: params.solver.volunteer_id,
      window_id: params.solver.window_id,
      city_code: params.cityCode,
      problem_id: params.problemId,
    })
    .select('*')
    .single();

  if (insertError || !created) {
    return {
      error: classifySessionError(insertError ?? {}),
    };
  }

  return {
    data: {
      session: created as HelpSession,
      currentUserId: user.id,
      reused: false,
    },
  };
}

export async function closeHelpSession(
  supabase: SupabaseClient | null,
  sessionId: string
): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: 'Cannot close session while offline.' };
  }

  const { error } = await supabase
    .from('help_sessions')
    .update({
      status: 'closed',
      closed_at: new Date().toISOString(),
    })
    .eq('id', sessionId);

  if (error) {
    return { error: error.message || 'Could not close chat session.' };
  }

  return {};
}
