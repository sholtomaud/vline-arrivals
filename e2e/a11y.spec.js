import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

// Every state of every screen must have no WCAG 2.2 A/AA or best-practice violations.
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

test.use({ serviceWorkers: 'block' });

async function expectAccessible(page, state) {
  const results = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa',
      'best-practice',
    ])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id}: ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
  );
  expect(summary, `${state}`).toEqual([]);
}

for (const colorScheme of ['light', 'dark']) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-04T06:57:00Z'));
      await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
      await page.route('**/data/timetables/fixture.json', (r) =>
        r.fulfill({ json: fixture })
      );
    });

    test('home: every state', async ({ page }) => {
      await page.goto('./');
      await expect(page.locator('.dep').first()).toBeVisible();
      await expectAccessible(page, 'idle');

      await page.getByRole('combobox', { name: 'To' }).click();
      await page.keyboard.type('bal');
      await expectAccessible(page, 'station picker open');
      await page.keyboard.press('Escape');

      await page.locator('.dep').nth(2).click();
      await expectAccessible(page, 'service selected');

      await page.getByRole('button', { name: /I'm on the/ }).click();
      await expectAccessible(page, 'trip under way');

      await page
        .getByText('How we worked this out', { exact: true })
        .last()
        .click();
      await expectAccessible(page, 'explanation open');
    });

    test('settings', async ({ page }) => {
      await page.goto('./settings');
      await expect(
        page.getByRole('heading', { name: 'Settings' })
      ).toBeVisible();
      await expectAccessible(page, 'settings');
      await page.getByLabel('Mobile number').fill('nope');
      await page.getByLabel('Mobile number').blur();
      await expect(
        page.getByText("doesn't look like a phone number")
      ).toBeVisible();
      await expectAccessible(page, 'settings with an error');
    });

    test('a shared trip, and offline', async ({ page, context }) => {
      await page.goto(
        './?trip=1&from=Southern+Cross&to=Wendouree&d=2026-12-04&b=1077&s=1058&e=1162&n=Sam'
      );
      await expect(
        page.getByRole('heading', { name: "Sam's trip" })
      ).toBeVisible();
      await expectAccessible(page, 'shared trip');
      await context.setOffline(true);
      await page.evaluate(() => dispatchEvent(new Event('offline')));
      await expect(page.locator('[data-offline]')).toBeVisible();
      await expectAccessible(page, 'offline');
    });
  });
}
