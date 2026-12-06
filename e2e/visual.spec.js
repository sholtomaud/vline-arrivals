import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// Screenshot tests: a few key screens at phone size, compared with reviewed
// reference images in e2e/visual.spec.js-snapshots/. They run in CI only, on
// Playwright's pinned Chromium, because other builds and computers draw text
// a little differently. To make new reference images, label the PR
// `update-screenshots` (see .github/workflows/update-screenshots.yml).
// visual-baselines.spec.js seals them by hash.

test.skip(
  !process.env.CI,
  'Screenshots are compared in CI only, on the pinned Chromium.'
);
// Playwright reads fixtures from the first argument, so it has to be a pattern.
// eslint-disable-next-line no-empty-pattern
test.beforeEach(({}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium',
    'One set of reference images: the Chromium dev-server project.'
  );
});

// The Ballarat line with real coordinates (scraper/tests/make_gtfs_onboard.py).
const routes = JSON.parse(
  fs.readFileSync(
    new URL(
      '../src/services/fixtures/gtfs-onboard-fixture.json',
      import.meta.url
    ),
    'utf8'
  )
).routes;
const index = {
  hash: 'visual',
  timetables: routes.map((r) => ({
    id: r.id,
    title: r.title,
    url: '',
    temporary: false,
    validFrom: '2026-11-29',
    validTo: '2027-01-30',
    source: 'gtfs',
    sha256: r.id,
    stations: r.stations,
  })),
};
// Ipswich to Roma Street every 15 minutes, for South East Queensland.
const SEQ = ['Ipswich', 'Darra', 'Roma Street'];
const seq = {
  id: 'gtfs-seq-IPRS',
  title: 'Ipswich - Roma Street',
  tables: [
    {
      direction: null,
      dayLabel: 'GTFS calendar',
      days: {
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        publicHolidays: false,
        dates: [],
      },
      stations: SEQ,
      services: Array.from({ length: 70 }, (_, i) => 300 + 15 * i).map(
        (start) => ({
          mode: 'TRAIN',
          note: null,
          stops: SEQ.map((_, k) => [
            k,
            start + [0, 25, 48][k],
            start + [0, 25, 48][k],
            '',
          ]),
        })
      ),
    },
  ],
};

const at = (hhmm) => new Date(`2026-12-04T${hhmm}:00+11:00`); // Friday, Melbourne
const HALFWAY_BM_BALLAN = { latitude: -37.64375, longitude: 144.33255 };
const SETTINGS = {
  // Someone who has chosen their network (no first-open welcome).
  regionConfirmed: true,
  from: 'Southern Cross',
  home: 'Wendouree',
  contactName: 'Mum',
  contactTel: '0412345678',
};

test.use({
  serviceWorkers: 'block',
  viewport: { width: 390, height: 844 },
  timezoneId: 'Australia/Melbourne',
  permissions: ['geolocation'],
  geolocation: { latitude: -37.8184, longitude: 144.9525 },
});

test.beforeEach(async ({ page }) => {
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) =>
    r.fulfill({ json: routes.find((x) => r.request().url().includes(x.id)) })
  );
  await page.route('**/data/regions/seq/index.json', (r) =>
    r.fulfill({
      json: {
        hash: 'seq',
        timetables: [
          {
            ...index.timetables[0],
            id: seq.id,
            title: seq.title,
            sha256: seq.id,
            stations: SEQ,
          },
        ],
      },
    })
  );
  await page.route('**/data/regions/seq/timetables/*.json', (r) =>
    r.fulfill({ json: seq })
  );
});

async function open(page, path, settings = SETTINGS) {
  await page.addInitScript(
    (s) => localStorage.setItem('vline-arrivals:settings', JSON.stringify(s)),
    settings
  );
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

const shot = { fullPage: false, maxDiffPixelRatio: 0.01 };

test('the board, light', async ({ page }) => {
  await page.clock.setFixedTime(at('17:40'));
  await open(page, './');
  await expect(page.locator('[data-eta]')).toHaveText('19:23');
  await expect(page).toHaveScreenshot('board-light.png', shot);
});

test('the board, dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.clock.setFixedTime(at('17:40'));
  await open(page, './');
  await expect(page.locator('[data-eta]')).toHaveText('19:23');
  await expect(page).toHaveScreenshot('board-dark.png', shot);
});

test('on the train, followed by GPS', async ({ page, context }) => {
  await page.clock.setFixedTime(at('17:40'));
  await open(page, './');
  await page.locator('.dep', { hasText: '17:38' }).click();
  await page.getByRole('button', { name: "I'm on the 17:38" }).click();
  await page.getByRole('button', { name: 'Follow by GPS' }).click();
  await page.clock.setFixedTime(new Date('2026-12-04T18:37:20+11:00'));
  await context.setGeolocation(HALFWAY_BM_BALLAN);
  await expect(page.locator('[data-chip]')).toHaveText('12 min late');
  await expect(page).toHaveScreenshot('on-the-train.png', shot);
});

test('the timetable', async ({ page }) => {
  await page.clock.setFixedTime(at('17:40'));
  await open(page, './');
  await expect(page.locator('[data-now-line]')).toBeVisible();
  // The timetable at the top of the screen, under the header.
  await page.evaluate(() => {
    const title = document.querySelector('[data-dep-title]');
    window.scrollTo(0, title.getBoundingClientRect().top + scrollY - 70);
  });
  await expect(page).toHaveScreenshot('timetable.png', shot);
});

test('Settings, light', async ({ page }) => {
  await page.clock.setFixedTime(at('17:40'));
  await open(page, './settings');
  await expect(page.getByRole('combobox', { name: 'Trains in' })).toHaveValue(
    'vic'
  );
  await expect(page).toHaveScreenshot('settings-light.png', shot);
});

test('Settings, dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.clock.setFixedTime(at('17:40'));
  await open(page, './settings');
  await expect(page.getByRole('combobox', { name: 'Trains in' })).toHaveValue(
    'vic'
  );
  await expect(page).toHaveScreenshot('settings-dark.png', shot);
});

test('South East Queensland', async ({ page }) => {
  // 07:05 in Brisbane.
  await page.clock.setFixedTime(new Date('2026-12-07T07:05:00+10:00'));
  await open(page, './', {
    region: 'seq',
    regionConfirmed: true,
    from: 'Ipswich',
    home: 'Roma Street',
  });
  await expect(page.locator('[data-eta]')).toHaveText('08:03');
  await expect(page).toHaveScreenshot('queensland.png', shot);
});
