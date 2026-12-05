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

async function saveContact(page, name, tel) {
  await page.goto('./settings');
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Mobile number').fill(tel);
  await page.getByLabel('Mobile number').dispatchEvent('change');
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.goto('./');
}

test('one tap opens Messages to the saved person with the ETA', async ({
  page,
}) => {
  await saveContact(page, 'Mum', '0412 345 678');
  const text = page.getByRole('link', { name: 'Text Mum: ETA 19:22' });
  await expect(page.locator('[data-text]')).toBeHidden(); // only once a trip is under way
  await page.getByRole('button', { name: 'Departing now' }).click();
  await expect(text).toBeVisible();
  await expect(text).toHaveAttribute(
    'href',
    'sms:0412345678?&body=Leaving%20now%20%F0%9F%9A%86%20ETA%20Wendouree%2019%3A22'
  );
  // Saved as a default; the trip too.
  await page.reload();
  await expect(text).toBeVisible();
});

test('on a service you chose, the text says which one', async ({ page }) => {
  await saveContact(page, 'Mum', '0412 345 678');
  await page.locator('.dep', { hasText: '17:58' }).click();
  await page.getByRole('button', { name: "I'm on the 17:58" }).click();
  await expect(
    page.getByRole('link', { name: 'Text Mum: ETA 19:27' })
  ).toHaveAttribute(
    'href',
    'sms:0412345678?&body=On%20the%2017%3A58%20%F0%9F%9A%86%20ETA%20Wendouree%2019%3A27'
  );
});

test('without a number there is no text button', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Departing now' }).click();
  await expect(page.locator('[data-text]')).toBeHidden();
  await expect(page.getByRole('button', { name: /Send my ETA/ })).toBeVisible();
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
  await page.goto('./settings');
  await page.getByRole('button', { name: 'Choose from contacts' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Jane');
  await expect(page.getByLabel('Mobile number')).toHaveValue('+61 412 345 678');
  await page.goto('./');
  await page.getByRole('button', { name: 'Departing now' }).click();
  await expect(page.locator('[data-text]')).toHaveAttribute(
    'href',
    /^sms:\+61412345678\?&body=/
  );
});
