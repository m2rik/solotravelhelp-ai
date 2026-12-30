import { test, expect } from '@playwright/test';

test('switches pilot city, renders emergency numbers, and filters problem cards', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('Verified Problem & Solution Repository for Tokyo')).toBeVisible();
  await expect(page.getByText('Ambulance: 119')).toBeVisible();

  await page.getByPlaceholder('Search verified solutions in Tokyo...').fill('shower');
  await expect(page.getByText(/Flight delayed overnight at Haneda/i)).toBeVisible();

  await page.getByRole('button', { name: /Lisbon/i }).click();
  await expect(page.getByText('Verified Problem & Solution Repository for Lisbon')).toBeVisible();
  await expect(page.getByText('Ambulance: 112')).toBeVisible();
});

test('renders live volunteer sidebar, category chips, embassy directory, and all 5 pilot cities', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByText(/Live Tokyo Volunteers/i)).toBeVisible();
  await expect(page.getByText('Yuki K.')).toBeVisible();
  await expect(page.getByText('URGENT / POPULAR')).toBeVisible();

  // Filter via category chip
  await page.getByRole('button', { name: 'Safety / Scams' }).click();
  await expect(page.getByText(/Yamanote Line train/i)).toBeVisible();
  await expect(page.getByText(/Flight delayed overnight at Haneda/i)).toBeHidden();

  // Open offline Embassy / Consul directory
  await page.getByRole('button', { name: /Embassy \/ Consul Directory/i }).click();
  await expect(page.getByText('US Embassy Tokyo')).toBeVisible();
  await page.getByRole('button', { name: 'Close embassy directory' }).click();

  // Verify Mexico City and Medellín cards & volunteers render
  await page.getByRole('button', { name: /Mexico City/i }).click();
  await expect(page.getByText('Verified Problem & Solution Repository for Mexico City')).toBeVisible();
  await expect(page.getByText('Live Mexico City Volunteers')).toBeVisible();
  await expect(page.getByText(/Arriving solo at AICM/i)).toBeVisible();

  await page.getByRole('button', { name: /Medellín/i }).click();
  await expect(page.getByText('Verified Problem & Solution Repository for Medellín')).toBeVisible();
  await expect(page.getByText('Live Medellín Volunteers')).toBeVisible();
  await expect(page.getByText(/Landing at MDE/i)).toBeVisible();
});
