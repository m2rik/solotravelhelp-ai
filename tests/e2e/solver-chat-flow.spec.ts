import { test, expect } from '@playwright/test';

const MOCK_SUPABASE = 'https://e2e-mock.supabase.local';

function createMockSupabaseSessionCookie() {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    access_token: 'e2e-mock-access-token',
    refresh_token: 'e2e-mock-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: nowSec + 3600,
    user: {
      id: 'traveler-1',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'solo@example.com',
    },
  };
  return `base64-${Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')}`;
}

test('prompts traveler to sign in when unauthenticated', async ({ page }) => {
  await page.route(`${MOCK_SUPABASE}/rest/v1/rpc/get_active_solvers`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          volunteer_id: 'vol-kenji',
          display_name: 'Kenji T.',
          languages: ['EN', 'JA'],
          solved_count: 18,
          active_chats: 1,
          window_id: 'win-tyo-1',
        },
      ]),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Live Help for This Problem/i }).first().click();
  await expect(page.getByText('Kenji T.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Chat$/i }).click();
  await expect(page.getByText(/Sign in to your traveler account/i)).toBeVisible();
});

test('opens solver drawer, handles 2-chat cap by freeing a slot, opens VolunteerChatPanel, sends message, and closes session', async ({
  page,
  context,
}) => {
  const futureExpiry = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
  const nowIso = new Date().toISOString();

  await context.addCookies([
    {
      name: 'sb-e2e-mock-auth-token',
      value: createMockSupabaseSessionCookie(),
      domain: 'localhost',
      path: '/',
    },
  ]);

  let openSessions = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      traveler_id: 'traveler-1',
      volunteer_id: 'vol-old-1',
      window_id: 'win-old-1',
      city_code: 'LIS',
      problem_id: 'lis-transit-strike',
      status: 'open',
      call_requested: false,
      expires_at: futureExpiry,
      created_at: nowIso,
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      traveler_id: 'traveler-1',
      volunteer_id: 'vol-old-2',
      window_id: 'win-old-2',
      city_code: 'BKK',
      problem_id: 'bkk-late-arrival',
      status: 'open',
      call_requested: false,
      expires_at: futureExpiry,
      created_at: nowIso,
    },
  ];

  // Mock Supabase Auth getUser
  await page.route(`${MOCK_SUPABASE}/auth/v1/user`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'traveler-1',
        aud: 'authenticated',
        role: 'authenticated',
        email: 'solo@example.com',
      }),
    });
  });

  // Mock get_active_solvers RPC
  await page.route(`${MOCK_SUPABASE}/rest/v1/rpc/get_active_solvers`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          volunteer_id: 'vol-kenji',
          display_name: 'Kenji T.',
          languages: ['EN', 'JA'],
          solved_count: 18,
          active_chats: 1,
          window_id: 'win-tyo-1',
        },
      ]),
    });
  });

  // Mock help_sessions REST endpoints (select, insert with 2-chat cap, patch to close)
  await page.route(`${MOCK_SUPABASE}/rest/v1/help_sessions*`, async (route) => {
    const req = route.request();
    const method = req.method();
    const url = req.url();

    if (method === 'GET') {
      // Querying for existing (traveler, volunteer, window) returns empty unless already created
      if (url.includes('volunteer_id=eq.vol-kenji')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
        return;
      }
      // Querying open sessions for traveler_id
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(openSessions),
      });
      return;
    }

    if (method === 'POST') {
      if (openSessions.length >= 2) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 'P0001',
            message: 'Traveler already has 2 active help sessions',
          }),
        });
        return;
      }

      const body = req.postDataJSON() as Record<string, string>;
      const created = {
        id: '33333333-3333-3333-3333-333333333333',
        traveler_id: body.traveler_id,
        volunteer_id: body.volunteer_id,
        window_id: body.window_id,
        city_code: body.city_code,
        problem_id: body.problem_id,
        status: 'open',
        call_requested: false,
        expires_at: futureExpiry,
        created_at: nowIso,
      };
      openSessions = [...openSessions, created];

      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(created),
      });
      return;
    }

    if (method === 'PATCH') {
      const match = /id=eq\.([^&]+)/.exec(url);
      if (match) {
        const closedId = decodeURIComponent(match[1]);
        openSessions = openSessions.filter((s) => s.id !== closedId);
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
      return;
    }

    await route.continue();
  });

  // Mock session_messages endpoints
  const storedMessages: Array<{
    id: string;
    session_id: string;
    sender_id: string;
    body: string;
    created_at: string;
  }> = [];

  await page.route(`${MOCK_SUPABASE}/rest/v1/session_messages*`, async (route) => {
    const req = route.request();
    if (req.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(storedMessages),
      });
      return;
    }
    if (req.method() === 'POST') {
      const payload = req.postDataJSON() as { session_id: string; sender_id: string; body: string };
      const msg = {
        id: `msg-${storedMessages.length + 1}`,
        ...payload,
        created_at: new Date().toISOString(),
      };
      storedMessages.push(msg);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(msg),
      });
      return;
    }
    await route.continue();
  });

  await page.goto('/');

  // Open solver drawer for first Tokyo problem card
  await page.getByRole('button', { name: /Live Help for This Problem/i }).first().click();
  await expect(page.getByText('Kenji T.', { exact: true })).toBeVisible();

  // First attempt hits 2-chat cap gracefully
  await page.getByRole('button', { name: /^Chat$/i }).click();
  await expect(page.getByText(/Active chat limit reached \(2\/2\)/i)).toBeVisible();
  await expect(page.getByText(/LIS · lis-transit-strike/i)).toBeVisible();

  // Free an existing chat slot directly inside the drawer
  await page.getByRole('button', { name: /End & Free Slot/i }).first().click();
  await expect(page.getByText(/Chat slot freed/i)).toBeVisible();

  // Retry Chat -> creates help_sessions row and mounts VolunteerChatPanel
  await page.getByRole('button', { name: /^Chat$/i }).click();
  await expect(page.getByText('Masked Chat')).toBeVisible();
  await expect(page.getByText('Voice calls unlock in Phase 2')).toBeVisible();

  // Send a message inside VolunteerChatPanel
  await page.getByPlaceholder('Message volunteer securely...').fill('Stuck at Haneda T3, is the onsen open?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Stuck at Haneda T3, is the onsen open?')).toBeVisible();

  // Close/free up slot from VolunteerChatPanel
  await page.getByRole('button', { name: /End chat and free slot/i }).click();
  await expect(page.getByText(/Chat ended — your active chat slot is now free/i)).toBeVisible();
});
