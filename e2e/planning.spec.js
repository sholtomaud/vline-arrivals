import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

// A synthetic line with a service every 20 minutes all day, both ways.
const STATIONS = [
  'Southern Cross',
  'Footscray',
  'Bacchus Marsh',
  'Ballarat',
  'Wendouree',
];
const HOPS = [0, 8, 38, 76, 85];
const table = (names, hops) => ({
  direction: null,
  dayLabel: 'Every day',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations: names,
  services: Array.from({ length: 54 }, (_, i) => 5 * 60 + 20 * i).map(
    (start) => ({
      mode: 'TRAIN',
      note: null,
      stops: names.map((_, k) => [k, start + hops[k], start + hops[k], '']),
    })
  ),
});
const line = {
  id: 'line',
  title: 'Ballarat line',
  tables: [table(STATIONS, HOPS), table([...STATIONS].reverse(), HOPS)],
};
const lineIndex = {
  hash: 'line',
  timetables: [
    {
      id: 'line',
      title: line.title,
      url: '',
      temporary: false,
      validFrom: null,
      validTo: null,
      sha256: 'l',
      stations: STATIONS,
    },
  ],
};
const at = (date, hhmm) => new Date(`${date}T${hhmm}:00+11:00`);
const rec = (date, weekday, hhmm, from, to, dep) => ({
  date,
  weekday,
  minutes: Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)),
  from,
  to,
  ...(dep ? { dep: Number(dep.slice(0, 2)) * 60 + Number(dep.slice(3)) } : {}),
});

test.use({ serviceWorkers: 'block' });

async function serveLine(page) {
  await page.route('**/data/index.json', (r) => r.fulfill({ json: lineIndex }));
  await page.route('**/data/timetables/line.json', (r) =>
    r.fulfill({ json: line })
  );
}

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

test('the whole day in the page, from now; earlier services a tap away', async ({
  page,
}) => {
  await serveLine(page);
  await page.clock.setFixedTime(at('2026-12-04', '12:05'));
  await page.goto('./');
  await expect(page.locator('[data-now-line]')).toHaveText('Now, 12:05');
  // From the last service that left (12:00) to the end of the day.
  await expect(page.locator('.dep:visible')).toHaveCount(33);
  await expect(page.locator('.dep:visible').first()).toContainText('12:00');
  // No box of its own to scroll: the page scrolls.
  const nested = await page.locator('[data-upcoming]').evaluate((el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const o = getComputedStyle(e).overflowY;
      if (o === 'auto' || o === 'scroll') return true;
    }
    return false;
  });
  expect(nested).toBe(false);
  const last = page.locator('.dep', { hasText: '22:40' }).first();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await accessible(page, 'timetable');

  const earlier = page.getByRole('button', {
    name: 'Show 21 earlier services',
  });
  await expect(earlier).toHaveAttribute('aria-expanded', 'false');
  await earlier.click();
  const hide = page.getByRole('button', { name: 'Hide earlier services' });
  await expect(hide).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.dep:visible')).toHaveCount(54);
  await expect(page.locator('.dep:visible').first()).toContainText('05:00');
  await accessible(page, 'timetable with earlier services');
  await hide.click();
  await expect(page.locator('.dep:visible')).toHaveCount(33);
});

test('your usual direction for the time of day', async ({ page, context }) => {
  await context.addInitScript(
    (history) =>
      localStorage.setItem('vline-arrivals:history', JSON.stringify(history)),
    [
      rec('2026-11-30', 0, '07:05', 'Wendouree', 'Southern Cross', '07:00'),
      rec('2026-11-30', 0, '17:40', 'Southern Cross', 'Wendouree', '17:40'),
      rec('2026-12-01', 1, '07:04', 'Wendouree', 'Southern Cross', '07:00'),
      rec('2026-12-01', 1, '17:41', 'Southern Cross', 'Wendouree', '17:40'),
    ]
  );
  await serveLine(page);
  await page.clock.setFixedTime(at('2026-12-04', '06:50'));
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue(
    'Wendouree'
  );
  await expect(page.getByRole('combobox', { name: 'To' })).toHaveValue(
    'Southern Cross'
  );
  await expect(page.locator('[data-commute-note]')).toHaveText(
    'Showing your usual morning trip.'
  );
  await expect(
    page.locator('.dep', { hasText: '07:00' }).first()
  ).toContainText('your usual');
});

test('"On your usual 17:40?" when it is under way and nothing was pressed', async ({
  page,
  context,
}) => {
  await context.addInitScript(
    (history) =>
      localStorage.setItem('vline-arrivals:history', JSON.stringify(history)),
    [
      rec('2026-11-30', 0, '17:40', 'Southern Cross', 'Wendouree', '17:40'),
      rec('2026-12-01', 1, '17:41', 'Southern Cross', 'Wendouree', '17:40'),
    ]
  );
  await serveLine(page);
  await page.clock.setFixedTime(at('2026-12-04', '17:52'));
  await page.goto('./');
  await expect(page.locator('[data-board-title]')).toHaveText(
    'On your usual 17:40?'
  );
  await expect(page.locator('[data-eta]')).toHaveText('19:05');
  await page.getByRole('button', { name: "I'm on the 17:40" }).click();
  await expect(page.locator('[data-board-title]')).toHaveText(
    'On the 17:40 train'
  );
  await accessible(page, 'usual prompt answered');
});

test('works ahead: replacement coaches on the coming days', async ({
  page,
}) => {
  // GTFS fixture: weekday trains, replaced Mon 30 Nov - Fri 4 Dec by a train and coach.
  const routes = JSON.parse(
    fs.readFileSync(
      new URL('../src/services/fixtures/gtfs-fixture.json', import.meta.url),
      'utf8'
    )
  ).routes;
  const base = {
    url: '',
    temporary: false,
    validFrom: '2026-11-25',
    validTo: '2027-01-30',
    source: 'gtfs',
  };
  await page.route('**/data/index.json', (r) =>
    r.fulfill({
      json: {
        hash: 'g',
        timetables: routes.map((x) => ({
          ...base,
          id: x.id,
          title: x.title,
          sha256: x.id,
          stations: x.stations,
        })),
      },
    })
  );
  await page.route('**/data/timetables/*.json', (r) =>
    r.fulfill({ json: routes.find((x) => r.request().url().includes(x.id)) })
  );
  await page.clock.setFixedTime(at('2026-11-29', '09:00'));
  await page.goto('./');
  const works = page.getByRole('region', { name: 'Changes to your trip' });
  await expect(works).toBeVisible();
  await expect(works.getByRole('listitem')).toHaveText([
    'Mon 30 Nov to Fri 4 Dec: coach from Ballarat, about 14 min longer',
  ]);
  await accessible(page, 'works ahead');
});

test('the pick-up message', async ({ page, context }) => {
  await serveLine(page);
  await page.clock.setFixedTime(at('2026-12-04', '17:41'));
  await page.goto('./settings');
  await page.getByLabel('Name', { exact: true }).fill('Mum');
  await page.getByLabel('Mobile number').fill('0412 345 678');
  await page.getByLabel(/A pick-up time/).check();
  await expect(page.locator('[data-example]')).toHaveText(
    'Hi Mum, please pick me up at Wendouree station at 19:22 🚆'
  );
  await accessible(page, 'settings with message choice');
  await page.goto('./');
  await page.getByRole('button', { name: 'Departing now' }).click();
  await expect(page.locator('[data-text]')).toHaveAttribute(
    'href',
    'sms:0412345678?&body=Hi%20Mum%2C%20please%20pick%20me%20up%20at%20Wendouree%20station%20at%2019%3A06%20%F0%9F%9A%86'
  );
  void context;
});
