import { test, expect } from '@playwright/test';

const MOCK_SUPABASE = 'https://e2e-mock.supabase.local';

test('serves PWA manifest, icon, and registers service worker', async ({ page, request }) => {
  const manifestRes = await request.get('/manifest.webmanifest');
  expect(manifestRes.status()).toBe(200);
  const manifest = await manifestRes.json();
  expect(manifest.name).toBe('solotravelhelp.ai');
  expect(manifest.display).toBe('standalone');
  expect(manifest.background_color).toBe('#000000');

  const iconRes = await request.get('/icon.svg');
  expect(iconRes.status()).toBe(200);

  await page.goto('/');
  await expect(page.getByTestId('offline-ready-badge')).toBeVisible();

  const swActive = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active);
  });
  expect(swActive).toBe(true);
});

test('loads cached playbooks, Tier 0 emergency contacts, and offline fallback with zero signal', async ({
  page,
  context,
}) => {
  await page.goto('/');

  // Wait for SW activation, then reload once online so static chunks flow through SW cache
  await page.evaluate(async () => {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.ready;
    }
  });
  await page.reload({ waitUntil: 'networkidle' });

  // Verify localStorage offline playbook cache was populated
  const cachedCount = await page.evaluate(() => {
    const raw = window.localStorage.getItem('solotravelhelp:playbook:v1');
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { problems?: unknown[] };
    return parsed.problems?.length ?? 0;
  });
  expect(cachedCount).toBeGreaterThan(0);

  // Drop network completely
  await context.setOffline(true);

  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await expect(page.getByTestId('offline-badge')).toBeVisible();

  // Switch cities while completely offline -> Tier 0 emergency numbers & cards still work
  await page.getByRole('button', { name: /Bangkok/i }).click();
  await expect(page.getByText('Ambulance: 1669')).toBeVisible();
  await expect(page.getByText('Police: 191')).toBeVisible();
  await expect(page.getByText(/Arriving late at BKK without cash or SIM/i)).toBeVisible();

  // Open solver drawer on a Tier 0 card while offline -> Tier 0 warning + offline fallback
  await page.getByRole('button', { name: /Live Help for This Problem/i }).first().click();
  await expect(page.getByText(/Immediate safety issue\? Call emergency services first\./i)).toBeVisible();
  await expect(page.getByText(/Live solver directory unavailable/i)).toBeVisible();

  // Reload the app while completely offline -> served from Service Worker cache
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Verified Problem & Solution Repository for Tokyo')).toBeVisible();
  await expect(page.getByText('Ambulance: 119')).toBeVisible();
  await expect(page.getByTestId('offline-banner')).toBeVisible();

  await context.setOffline(false);
});

test('gracefully falls back to cached steps and emergency guidance on HTTP 500 from solver RPC', async ({
  page,
}) => {
  await page.route(`${MOCK_SUPABASE}/rest/v1/rpc/get_active_solvers`, async (route) => {
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Internal Server Error' }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Bangkok/i }).click();
  await page.getByRole('button', { name: /Live Help for This Problem/i }).first().click();

  await expect(page.getByText(/Immediate safety issue\? Call emergency services first\./i)).toBeVisible();
  await expect(page.getByText(/Live solver directory unavailable/i)).toBeVisible();
  await expect(
    page.getByText(/Use the cached steps on the problem card or official Tier 0 emergency contacts above/i)
  ).toBeVisible();
});
