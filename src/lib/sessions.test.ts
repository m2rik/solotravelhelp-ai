import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  classifySessionError,
  closeHelpSession,
  openOrCreateHelpSession,
} from './sessions';
import type { ActiveSolver, HelpSession } from '@/types/solotravel';

const mockSolver: ActiveSolver = {
  volunteer_id: 'vol-1',
  display_name: 'Kenji T.',
  languages: ['EN', 'JA'],
  solved_count: 14,
  active_chats: 1,
  window_id: 'win-1',
};

describe('classifySessionError', () => {
  it('classifies the 2-chat traveler cap trigger error', () => {
    const result = classifySessionError({
      message: 'Traveler already has 2 active help sessions',
    });
    expect(result.kind).toBe('traveler_chat_cap');
    expect(result.message).toMatch(/2 active chats/i);
  });

  it('classifies volunteer max concurrent capacity error', () => {
    const result = classifySessionError({
      message: 'Volunteer is currently at max concurrent chat capacity',
    });
    expect(result.kind).toBe('volunteer_at_capacity');
  });

  it('classifies unverified volunteer error', () => {
    const result = classifySessionError({
      message: 'Only verified volunteers can accept live help sessions',
    });
    expect(result.kind).toBe('unverified_volunteer');
  });

  it('classifies one-session-per-window unique index violation', () => {
    const result = classifySessionError({
      code: '23505',
      message: 'duplicate key value violates unique constraint "idx_one_session_per_window"',
    });
    expect(result.kind).toBe('window_already_used');
  });
});

describe('openOrCreateHelpSession', () => {
  it('returns offline error when supabase client is null', async () => {
    const res = await openOrCreateHelpSession(null, {
      problemId: 'tyo-delayed-flight',
      cityCode: 'TYO',
      solver: mockSolver,
    });
    expect(res.error?.kind).toBe('offline');
  });

  it('returns unauthenticated error when user is not signed in', async () => {
    const fakeSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as unknown as SupabaseClient;

    const res = await openOrCreateHelpSession(fakeSupabase, {
      problemId: 'tyo-delayed-flight',
      cityCode: 'TYO',
      solver: mockSolver,
    });
    expect(res.error?.kind).toBe('unauthenticated');
  });

  it('reuses an existing open non-expired session in the same window', async () => {
    const existing: HelpSession = {
      id: 'sess-existing',
      traveler_id: 'user-1',
      volunteer_id: 'vol-1',
      window_id: 'win-1',
      city_code: 'TYO',
      problem_id: 'tyo-delayed-flight',
      status: 'open',
      call_requested: false,
      expires_at: new Date(Date.now() + 3600_000).toISOString(),
      created_at: new Date().toISOString(),
    };

    const limitMock = vi.fn().mockResolvedValue({ data: [existing], error: null });
    const fakeSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null }),
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                limit: limitMock,
              }),
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    const res = await openOrCreateHelpSession(fakeSupabase, {
      problemId: 'tyo-delayed-flight',
      cityCode: 'TYO',
      solver: mockSolver,
    });

    expect(res.error).toBeUndefined();
    expect(res.data?.reused).toBe(true);
    expect(res.data?.session.id).toBe('sess-existing');
  });
});

describe('closeHelpSession', () => {
  it('updates session status to closed with closed_at timestamp', async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fakeSupabase = {
      from: vi.fn().mockReturnValue({ update: updateMock }),
    } as unknown as SupabaseClient;

    const res = await closeHelpSession(fakeSupabase, 'sess-1');
    expect(res.error).toBeUndefined();
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'closed',
        closed_at: expect.any(String),
      })
    );
    expect(eqMock).toHaveBeenCalledWith('id', 'sess-1');
  });
});
