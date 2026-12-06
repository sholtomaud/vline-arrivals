import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const every = (first, gap, n) =>
  Array.from({ length: n }, (_, i) => first + gap * i);
const table = (names, hops, starts) => ({
  direction: null,
  dayLabel: 'GTFS calendar',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations: names,
  services: starts.map((start) => ({
    mode: 'TRAIN',
    note: null,
    stops: names.map((_, k) => [k, start + hops[k], start + hops[k], '']),
  })),
});
const indexOf = (t, stations, hash) => ({
  hash,
  timetables: [
    {
      id: t.id,
      title: t.title,
      url: '',
      source: 'gtfs',
      temporary: false,
      validFrom: null,
      validTo: null,
      sha256: t.id,
      stations,
      sections: ['Train'],
    },
  ],
});
// Ipswich to Roma Street every 15 minutes; Southern Cross to Wendouree every 20.
const SEQ = ['Ipswich', 'Darra', 'Roma Street'];
const seq = {
  id: 'gtfs-seq-IPRS',
  title: 'Ipswich - Roma Street',
  tables: [table(SEQ, [0, 25, 48], every(5 * 60, 15, 70))],
};
const VIC = ['Southern Cross', 'Footscray', 'Wendouree'];
const vic = {
  id: 'gtfs-1-BAL',
  title: 'Ballarat',
  tables: [table(VIC, [0, 8, 85], every(5 * 60, 20, 54))],
};

test.use({ serviceWorkers: 'block', timezoneId: 'Australia/Brisbane' });

async function serve(page) {
  await page.route('**/data/regions/seq/index.json', (r) =>
    r.fulfill({ json: indexOf(seq, SEQ, 'seq') })
  );
  await page.route('**/data/regions/seq/timetables/*.json', (r) =>
    r.fulfill({ json: seq })
  );
  await page.route('**/data/index.json', (r) =>
    r.fulfill({ json: indexOf(vic, VIC, 'vic') })
  );
  await page.route('**/data/timetables/*.json', (r) =>
    r.fulfill({ json: vic })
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

const BRISBANE_0705 = new Date('2026-12-07T07:05:00+10:00');

test('first open: find or choose your network, then it stays chosen', async ({
  page,
}) => {
  await serve(page);
  await page.clock.setFixedTime(BRISBANE_0705);
  await page.goto('./');
  const welcome = page.getByRole('region', {
    name: 'Where do you catch the train?',
  });
  await expect(welcome).toBeVisible();
  // What's covered, said plainly.
  await expect(welcome).toContainText('4 networks so far');
  await expect(
    welcome.getByRole('button', { name: 'Find my network' })
  ).toBeVisible();
  const choices = welcome.getByRole('list', { name: 'Networks' });
  await expect(choices.getByRole('button')).toHaveText([
    /^Victoria/,
    /^SE Queensland.*Suggested/,
    /^Perth/,
    /^Auckland/,
  ]);
  await expect(
    welcome.getByRole('link', { name: 'Ask for your network' })
  ).toHaveAttribute('href', /issues\/new/);
  await accessible(page, 'welcome');

  await choices.getByRole('button', { name: /^Victoria/ }).click();
  await expect(welcome).toBeHidden();
  await expect(
    page.getByRole('banner').getByRole('combobox', { name: 'Region' })
  ).toHaveValue('vic');
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue(
    'Southern Cross'
  );
  await page.reload();
  await expect(page.locator('[data-board-title]')).toBeVisible();
  await expect(welcome).toBeHidden();
});

test('"Find my network" uses GPS once, with a tap', async ({
  page,
  context,
}) => {
  await serve(page);
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -33.8688, longitude: 151.2093 });
  await page.clock.setFixedTime(BRISBANE_0705);
  await page.goto('./');
  const welcome = page.getByRole('region', {
    name: 'Where do you catch the train?',
  });
  // Sydney isn't covered yet: say so, and leave the list to choose from.
  await welcome.getByRole('button', { name: 'Find my network' }).click();
  await expect(welcome.locator('[data-welcome-status]')).toHaveText(
    "Your area isn't covered yet. Choose a network below, or ask for yours."
  );
  await expect(welcome).toBeVisible();

  await context.setGeolocation({ latitude: -27.4698, longitude: 153.0251 });
  await welcome.getByRole('button', { name: 'Find my network' }).click();
  await expect(welcome).toBeHidden();
  await expect(
    page.getByRole('banner').getByRole('combobox', { name: 'Region' })
  ).toHaveValue('seq');
  await expect(page.locator('[data-commute-note]')).toHaveText(
    "You're in SE Queensland. Change it any time at the top of the screen."
  );
});

test('choosing in the header counts too; Help lists where it works', async ({
  page,
}) => {
  await serve(page);
  await page.clock.setFixedTime(BRISBANE_0705);
  await page.goto('./');
  await page
    .getByRole('banner')
    .getByRole('combobox', { name: 'Region' })
    .selectOption('perth');
  await expect(
    page.getByRole('region', { name: 'Where do you catch the train?' })
  ).toBeHidden();
  await page.goto('./help');
  const where = page.getByRole('list', { name: 'Where it works' });
  await expect(where.getByRole('listitem')).toHaveText([
    'Victoria: V/Line',
    'South East Queensland: Queensland Rail',
    'Perth: Perth trains',
    'Auckland: Auckland trains',
  ]);
  await accessible(page, 'Help with coverage');
});
