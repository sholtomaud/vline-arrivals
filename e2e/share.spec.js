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
const FRIDAY_1757 = new Date('2026-12-04T06:57:00Z');
const FRIDAY_1830 = new Date('2026-12-04T07:30:00Z');

test.use({ serviceWorkers: 'block' });

async function withData(context) {
  await context.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await context.route('**/data/timetables/fixture.json', (r) =>
    r.fulfill({ json: fixture })
  );
}

async function shareFromSender(browser, { link = true } = {}) {
  const sender = await browser.newContext();
  await withData(sender);
  // Capture what the phone's share sheet would receive.
  await sender.addInitScript(() => {
    navigator.share = async (data) => {
      window.__shared = data;
    };
  });
  const page = await sender.newPage();
  await page.clock.setFixedTime(FRIDAY_1757);
  await page.goto('./settings');
  await page.getByLabel('Your first name, used with the live link').fill('Sam');
  await page
    .getByLabel('Your first name, used with the live link')
    .dispatchEvent('change');
  if (link) await page.getByLabel('Add a live link', { exact: false }).check();
  await page.goto('./');
  await expect(page.getByRole('button', { name: /Send my ETA/ })).toBeHidden();
  await page.getByRole('button', { name: 'Departing now' }).click();
  await page.getByRole('button', { name: /Send my ETA/ }).click();
  const shared = await page.evaluate(() => window.__shared);
  await sender.close();
  return shared;
}

test('by default the message is just the text, no link', async ({
  browser,
}) => {
  const shared = await shareFromSender(browser, { link: false });
  expect(shared).toEqual({ text: 'Leaving now 🚆 ETA Wendouree 19:22' });
});

test('with the live link on, the sender shares a message and a link', async ({
  browser,
}) => {
  const shared = await shareFromSender(browser);
  expect(shared.text).toBe(
    '🚆 Sam is on the 17:38 from Southern Cross, running about 19 min late. ETA Wendouree 19:22, all things being equal.'
  );
  expect(shared.url).toContain('trip=1');
  expect(shared.url).toContain('n=Sam');
});

test('the recipient sees the trip, recalculated on their own phone', async ({
  browser,
}) => {
  const shared = await shareFromSender(browser);
  const recipient = await browser.newContext();
  await withData(recipient);
  const page = await recipient.newPage();
  await page.clock.setFixedTime(FRIDAY_1830);
  await page.goto('./' + new URL(shared.url).search);
  const card = page.locator('[data-shared]');
  await expect(card).toBeVisible();
  await expect(page.locator('[data-shared-title]')).toHaveText("Sam's trip");
  await expect(page.locator('[data-shared-eta]')).toHaveText('19:22');
  await expect(page.locator('[data-shared-countdown]')).toHaveText('in 52 min');
  await expect(page.locator('[data-shared-detail]')).toContainText(
    '19 min late'
  );
  await expect(page).not.toHaveURL(/trip=1/);
  // It's their trip, not the recipient's own: no trip of their own, settings untouched.
  await expect(page.locator('[data-clear]')).toBeHidden();
  expect(
    await page.evaluate(() => localStorage.getItem('vline-arrivals:settings'))
  ).toBeNull();

  // Still there after closing and reopening the app, until dismissed.
  await page.reload();
  await expect(page.locator('[data-shared-eta]')).toHaveText('19:22');
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(card).toBeHidden();
  await page.reload();
  await expect(card).toBeHidden();
  await recipient.close();
});

test("a recipient without timetables yet sees the sender's estimate", async ({
  browser,
}) => {
  const shared = await shareFromSender(browser);
  const recipient = await browser.newContext();
  await recipient.route('**/data/**', (r) => r.fulfill({ status: 503 }));
  const page = await recipient.newPage();
  await page.clock.setFixedTime(FRIDAY_1830);
  await page.goto('./' + new URL(shared.url).search);
  await expect(page.locator('[data-shared-eta]')).toHaveText('19:22');
  await expect(page.locator('[data-shared-detail]')).toContainText(
    "their app's estimate"
  );
  await recipient.close();
});

test('without a share sheet, the message is copied instead', async ({
  browser,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'clipboard permissions are Chromium-only'
  );
  const context = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  await withData(context);
  await context.addInitScript(() => {
    delete Navigator.prototype.share;
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(FRIDAY_1757);
  await page.goto('./');
  await page.getByRole('button', { name: 'Departing now' }).click();
  await page.getByRole('button', { name: /Send my ETA/ }).click();
  await expect(page.locator('[data-share-status]')).toContainText('Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe('Leaving now 🚆 ETA Wendouree 19:22');
  await context.close();
});
