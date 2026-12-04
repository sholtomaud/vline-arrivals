import { test, expect } from '@playwright/test';
import fs from 'node:fs';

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

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T06:57:00Z')); // Friday 17:57 in Melbourne
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/fixture.json', (r) =>
    r.fulfill({ json: fixture })
  );
});

test('one tap opens Messages to the saved person with the ETA', async ({
  page,
}) => {
  await page.goto('./');
  await expect(
    page.getByRole('button', { name: 'Choose contact' })
  ).toBeHidden(); // no picker in desktop Chromium
  await page.locator('input[name=contactName]').fill('Mum');
  await page.locator('input[name=contactTel]').fill('0412 345 678');
  await page.locator('input[name=contactTel]').dispatchEvent('change');
  const text = page.locator('[data-text]');
  await expect(text).toBeHidden(); // only once a trip is under way
  await page.getByRole('button', { name: /departing now/i }).click();
  await expect(text).toBeVisible();
  await expect(text).toHaveText('💬 Text Mum: ETA 19:22');
  await expect(text).toHaveAttribute(
    'href',
    'sms:0412345678?&body=Leaving%20now%20%F0%9F%9A%86%20ETA%20Wendouree%2019%3A22'
  );
  // Saved as a default.
  await page.reload();
  await expect(page.locator('input[name=contactName]')).toHaveValue('Mum');
  await expect(text).toHaveText('💬 Text Mum: ETA 19:22');
});

test('without a number there is no text button', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: /departing now/i }).click();
  await expect(page.locator('[data-text]')).toBeHidden();
  await expect(
    page.getByRole('button', { name: /share my eta/i })
  ).toBeVisible();
});

test('the contact picker fills in the person (Chrome on Android)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'contacts', {
      value: {
        select: async () => [
          { name: ['Jane Smith'], tel: ['call me', '+61 412 345 678'] },
        ],
      },
    });
  });
  await page.goto('./');
  await page.getByRole('button', { name: 'Choose contact' }).click();
  await expect(page.locator('input[name=contactName]')).toHaveValue('Jane');
  await expect(page.locator('input[name=contactTel]')).toHaveValue(
    '+61 412 345 678'
  );
  await page.getByRole('button', { name: /departing now/i }).click();
  await expect(page.locator('[data-text]')).toHaveAttribute(
    'href',
    /^sms:\+61412345678\?&body=/
  );
});
