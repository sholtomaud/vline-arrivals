import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// Service workers only run in the production build, served on port 3000.
test.skip(
  ({ baseURL }) => !baseURL?.includes(':3000'),
  'production build only'
);

const fixture = JSON.parse(
  fs.readFileSync(
    new URL('../src/services/fixtures/ballarat-fixture.json', import.meta.url),
    'utf8'
  )
);
const index = {
  hash: 'h1',
  timetables: [
    {
      id: 'fixture',
      title: fixture.title,
      url: '',
      temporary: false,
      validFrom: '2026-08-23',
      validTo: null,
      sha256: 'abc',
      stations: [...new Set(fixture.tables.flatMap((t) => t.stations))],
    },
  ],
};

test('works offline from the last timetables it loaded', async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-04T06:57:00Z'));
  await context.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await context.route('**/data/timetables/fixture.json', (r) =>
    r.fulfill({ json: fixture })
  );
  await page.goto('./');
  await expect(page.locator('[data-status]')).toContainText('1 just updated');
  // Wait until the service worker has installed the app shell and controls the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener('controllerchange', r, {
          once: true,
        })
      );
    }
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('[data-offline]')).toContainText("You're offline");
  await expect(page.locator('[data-offline]')).toContainText(
    '1 timetable saved on this device'
  );
  await page.getByRole('button', { name: /departing now/i }).click();
  await expect(page.locator('[data-eta]')).toHaveText('19:22');
});

test('the home-screen shortcut starts a trip', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T06:57:00Z'));
  await context.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await context.route('**/data/timetables/fixture.json', (r) =>
    r.fulfill({ json: fixture })
  );
  await page.goto('./?depart=1');
  await expect(page.locator('[data-eta]')).toHaveText('19:22');
  await expect(page).not.toHaveURL(/depart=1/);
});

test('manifest, icons and splash screens are all there', async ({
  page,
  request,
  baseURL,
}) => {
  const res = await request.get(`${baseURL}/manifest.webmanifest`);
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.display).toBe('standalone');
  expect(
    manifest.icons.some(
      (i) => i.purpose === 'maskable' && i.sizes === '512x512'
    )
  ).toBe(true);
  expect(
    manifest.icons.some((i) => i.sizes === '192x192' && i.purpose === 'any')
  ).toBe(true);
  const srcs = [
    ...manifest.icons.map((i) => i.src),
    ...manifest.screenshots.map((i) => i.src),
    ...manifest.shortcuts.flatMap((s) => s.icons.map((i) => i.src)),
  ];
  await page.goto('./');
  const linked = await page.$$eval(
    'link[rel=icon], link[rel=apple-touch-icon], link[rel=apple-touch-startup-image]',
    (ls) => ls.map((l) => l.getAttribute('href'))
  );
  expect(
    linked.filter((h) => h.includes('splash-')).length
  ).toBeGreaterThanOrEqual(17);
  for (const src of [...srcs, ...linked]) {
    const r = await request.get(`${baseURL}/${src}`);
    expect(r.ok(), src).toBe(true);
  }
});
