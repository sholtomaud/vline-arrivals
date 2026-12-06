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
// Britomart to Papakura every 10 minutes from 05:00, 52 minutes end to end.
const AKL = ['Britomart', 'Newmarket', 'Otahuhu', 'Papakura'];
const akl = {
  id: 'gtfs-akl-STH',
  title: 'Southern Line',
  tables: [table(AKL, [0, 9, 24, 52], every(5 * 60, 10, 110))],
};

// A phone set to New Zealand time.
test.use({ serviceWorkers: 'block', timezoneId: 'Pacific/Auckland' });

async function accessible(page, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations, `${state}: ${JSON.stringify(violations)}`).toEqual([]);
}

test("a phone in New Zealand: Auckland is suggested, and runs on Auckland's clock", async ({
  page,
}) => {
  const asked = [];
  await page.route('**/data/regions/akl/index.json', (r) => {
    asked.push('akl');
    r.fulfill({ json: indexOf(akl, AKL, 'akl') });
  });
  await page.route('**/data/regions/akl/timetables/*.json', (r) =>
    r.fulfill({ json: akl })
  );
  await page.route('**/data/index.json', (r) => r.fulfill({ status: 404 }));
  // 08:03 on Monday 7 December in Auckland (NZDT, +13): 06:03 in Melbourne.
  await page.clock.setFixedTime(new Date('2026-12-07T08:03:00+13:00'));
  await page.goto('./');

  const welcome = page.getByRole('region', {
    name: 'Where do you catch the train?',
  });
  const nz = welcome.getByRole('group', { name: 'New Zealand' });
  await expect(nz.getByRole('button')).toHaveText([/^Auckland.*Suggested/]);
  await accessible(page, 'welcome in New Zealand');
  await nz.getByRole('button', { name: /^Auckland/ }).click();
  await expect(welcome).toBeHidden();
  await expect(
    page.getByRole('banner').getByRole('combobox', { name: 'Region' })
  ).toHaveValue('akl');
  await expect.poll(() => asked).toContain('akl');

  const from = page.getByRole('combobox', { name: 'From' });
  const to = page.getByRole('combobox', { name: 'To' });
  await from.fill('Britomart');
  await page.getByRole('option', { name: 'Britomart', exact: true }).click();
  await to.fill('Papakura');
  await page.getByRole('option', { name: 'Papakura', exact: true }).click();
  // Auckland's 08:03, not Melbourne's 06:03: the 08:10 is next, in at 09:02.
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 08:10'
  );
  await expect(page.locator('[data-eta]')).toHaveText('09:02');
  // "How we worked this out" credits Auckland Transport and the licence.
  await expect(page.locator('[data-credit]')).toContainText(
    'Auckland Transport timetable data, licensed under CC BY 4.0'
  );
  await accessible(page, 'a trip in Auckland');
});
