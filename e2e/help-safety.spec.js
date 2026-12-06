import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const report = {
  builtAt: '2026-12-06T01:00:00.000Z',
  commit: 'abcdef1',
  commitUrl:
    'https://github.com/sholtomaud/vline-arrivals/commit/abcdef1234567890',
  buildUrl: 'https://github.com/sholtomaud/vline-arrivals/actions/runs/42',
  tests: { unit: 97, endToEnd: 42, screenshots: 7, scraper: 39 },
  sealedFiles: 59,
  attestation: {
    at: '2026-12-06T00:28:22Z',
    verdict: 'PASS',
    sha256: '5de87e91b5c519189a44966c110436aa39a79bef4a5bccd18a10f892576417c4',
  },
  thirdPartyCodeInApp: 0,
  contentSecurityPolicy: "default-src 'self'; connect-src 'self';",
};

test.use({ serviceWorkers: 'block', timezoneId: 'Australia/Melbourne' });

async function accessible(page, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa',
      'best-practice',
    ])
    .analyze();
  expect(
    violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`
    ),
    state
  ).toEqual([]);
}

test('Settings and the home screen link to Help and Safety', async ({
  page,
}) => {
  await page.goto('./settings');
  await page.getByRole('link', { name: 'Help: install on your phone' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help');
  await page.goto('./');
  await page.getByRole('link', { name: 'Is it safe?' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Is it safe?'
  );
});

test.describe('on an iPhone', () => {
  test.use({ userAgent: IPHONE, viewport: { width: 390, height: 844 } });
  test('Help opens at the iPhone steps', async ({ page }) => {
    await page.goto('./help');
    const iphone = page.locator('details', { hasText: 'iPhone and iPad' });
    await expect(iphone).toHaveAttribute('open', '');
    await expect(iphone).toContainText('Add to Home Screen');
    await expect(
      page.locator('details', { hasText: 'Android' }).first()
    ).not.toHaveAttribute('open', '');
    await expect(
      page.getByRole('heading', { name: 'Using it offline' })
    ).toBeVisible();
    await accessible(page, 'Help on an iPhone');
  });
});

test.describe('on Android', () => {
  test.use({ userAgent: ANDROID, viewport: { width: 412, height: 915 } });
  test('Help opens at the Android steps', async ({ page }) => {
    await page.goto('./help');
    const android = page.locator('details', { hasText: 'Android phones' });
    await expect(android).toHaveAttribute('open', '');
    await expect(android).toContainText('Samsung Internet');
    await expect(
      page.locator('details', { hasText: 'iPhone and iPad' })
    ).not.toHaveAttribute('open', '');
  });
});

test('Safety: what it is, what it keeps, the permissions, and the build report', async ({
  page,
}) => {
  await page.route('**/safety.json', (r) => r.fulfill({ json: report }));
  await page.goto('./safety');
  const main = page.getByRole('main');
  await expect(main).toContainText('not an app download');
  await expect(main).toContainText('no account');
  for (const p of [
    'Location',
    'Notifications',
    'Contacts',
    'Vibration and screen',
  ])
    await expect(
      main.getByRole('rowheader', { name: p, exact: false }).first()
    ).toBeVisible();
  const built = page.locator('[data-report]');
  await expect(built).toContainText('6 Dec 2026');
  await expect(built.getByRole('link', { name: 'abcdef1' })).toHaveAttribute(
    'href',
    report.commitUrl
  );
  await expect(built).toContainText('185 automated tests');
  await expect(built).toContainText('59 sealed files');
  await expect(built).toContainText('No third-party code');
  await accessible(page, 'Safety');
});

test('Safety without a build report (development)', async ({ page }) => {
  await page.route('**/safety.json', (r) => r.fulfill({ status: 404 }));
  await page.goto('./safety');
  await expect(page.locator('[data-report]')).toContainText(
    "The build report isn't available here"
  );
});
