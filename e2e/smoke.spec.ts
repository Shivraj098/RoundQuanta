import { expect, test } from '@playwright/test';

test('the estimator loads with its product identity and reference results', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveTitle('RoundQuanta — System Design Workload Estimator');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'RoundQuanta — System Design Workload Estimator',
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /roundquanta-social-card\.png$/,
  );
  await expect(
    page.getByRole('heading', { name: 'Estimate your system workload.' }),
  ).toBeVisible();
  await expect(page.getByLabel('Daily active users (DAU)')).toHaveValue('1000000');
  await expect(page.getByRole('article', { name: 'Average throughput' })).toContainText(
    '231.48 RPS',
  );
  await expect(
    page.getByRole('link', { name: /explore estimation lessons/i }),
  ).toHaveAttribute(
    'href',
    'https://thesystemround.com/learn/quick-reference/estimation',
  );
});

test('the estimator recalculates when workload assumptions change', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByLabel('Daily active users (DAU)').fill('2000000');

  await expect(page.getByRole('article', { name: 'Average throughput' })).toContainText(
    '462.96 RPS',
  );
  await expect(
    page.getByRole('article', { name: 'Estimated peak throughput' }),
  ).toContainText('1,388.89 RPS');
});

test('the estimator remains usable at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: 'Estimate your system workload.' }),
  ).toBeVisible();
  await expect(page.getByLabel('Daily active users (DAU)')).toBeVisible();
  await expect(page.getByRole('article', { name: 'Average throughput' })).toContainText(
    '231.48 RPS',
  );
});

test('cache and storage assumptions update their corresponding estimates', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByLabel('Cache hit rate (%)').fill('95');

  const cachePanel = page.getByRole('region', {
    name: 'Cache impact on origin traffic',
  });

  await expect(cachePanel).toContainText('197.92 RPS');
  await expect(cachePanel).toContainText('10.42 RPS');
  await expect(cachePanel).toContainText('33.56 RPS');

  await page.getByLabel('Use a separate stored data size per write').check();
  await page.getByLabel('Stored data per write').fill('2');

  await expect(
    page.getByRole('article', { name: 'Annual storage growth' }),
  ).toContainText('1.46 TB');
});

test('a copied workload URL restores the exact assumptions', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('Daily active users (DAU)').fill('2500000');
  await page.getByLabel('Requests per user / day').fill('12');
  await page.getByLabel('Cache hit rate (%)').fill('87.5');
  await page.getByRole('button', { name: '5× users' }).click();

  const shareUrlValue = await page.getByLabel('Shareable workload URL').inputValue();
  const shareUrl = new URL(shareUrlValue);

  expect(shareUrl.searchParams.has('rq')).toBe(true);
  await page.goto(shareUrl.toString());

  await expect(page.getByLabel('Daily active users (DAU)')).toHaveValue('2500000');
  await expect(page.getByLabel('Requests per user / day')).toHaveValue('12');
  await expect(page.getByLabel('Cache hit rate (%)')).toHaveValue('87.5');
  await expect(page.getByRole('button', { name: '5× users' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText(/Shared workload loaded/)).toBeVisible();

  await page.getByRole('button', { name: 'Copy estimate summary' }).click();
  await expect(page.getByText('Estimate summary copied.')).toBeVisible();
  const summary = await page.evaluate(() => navigator.clipboard.readText());
  expect(summary).toContain('Daily active users: 2.5M');
  expect(summary).toContain('Cache hit rate assumption: 87.5%');
  expect(summary).toContain('AUDIENCE GROWTH SCENARIO (5×)');
});

test('the estimate summary can be copied for a design discussion', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');

  await page.getByRole('button', { name: '5× users' }).click();
  await page.getByRole('button', { name: 'Copy estimate summary' }).click();

  await expect(page.getByText('Estimate summary copied.')).toBeVisible();

  const summary = await page.evaluate(() => navigator.clipboard.readText());
  expect(summary).toContain('ROUNDQUANTA | SYSTEM DESIGN WORKLOAD ESTIMATE');
  expect(summary).toContain('Average throughput: 231.48 RPS');
  expect(summary).toContain('AUDIENCE GROWTH SCENARIO (5×)');
  expect(summary).toContain('REPRODUCIBLE WORKLOAD LINK');
});

test('scale comparison responds to the selected growth factor', async ({ page }) => {
  await page.goto('/');

  const scalePanel = page.getByRole('region', { name: 'Explore user growth' });
  await scalePanel.getByRole('button', { name: '10× users' }).click();

  await expect(scalePanel.getByText('10M DAU')).toBeVisible();
  await expect(scalePanel.getByRole('row', { name: /Peak throughput/ })).toContainText(
    '6,944.44 RPS',
  );
  await expect(scalePanel).toContainText('10× scenario');
});
