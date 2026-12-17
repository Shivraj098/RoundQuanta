import { expect, test } from '@playwright/test';

test('the RoundQuanta foundation page loads with its product identity', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveTitle('RoundQuanta — System Design Workload Estimator');
  await expect(
    page.getByRole('heading', {
      name: /make the numbers behind your design make sense/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /explore systemround estimation lessons/i }),
  ).toHaveAttribute(
    'href',
    'https://thesystemround.com/learn/quick-reference/estimation',
  );
});

test('the foundation remains readable at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Calculation engine')).toBeVisible();
});
