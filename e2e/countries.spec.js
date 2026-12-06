import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ serviceWorkers: 'block', timezoneId: 'Australia/Brisbane' });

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

test('regions say their country, and the lists are grouped by country', async ({
  page,
}) => {
  await page.route('**/data/**', (r) => r.fulfill({ status: 404 }));
  await page.goto('./');
  // The header: "SE Qld, AU", from a list grouped under Australia.
  const region = page
    .getByRole('banner')
    .getByRole('combobox', { name: 'Region' });
  await expect(region.locator('option:checked')).toHaveText('SE Qld, AU');
  await expect(region.locator('optgroup')).toHaveCount(2);
  await expect(region.locator('optgroup').first()).toHaveAttribute(
    'label',
    'Australia'
  );
  await expect(region.locator('optgroup').nth(1)).toHaveAttribute(
    'label',
    'New Zealand'
  );
  await expect(region.locator('optgroup option')).toHaveText([
    'Vic, AU',
    'SE Qld, AU',
    'Perth, AU',
    'Auckland, NZ',
  ]);

  // The welcome card: networks under their country.
  const welcome = page.getByRole('region', {
    name: 'Where do you catch the train?',
  });
  const australia = welcome.getByRole('group', { name: 'Australia' });
  await expect(australia.getByRole('button')).toHaveText([
    /^Victoria/,
    /^SE Queensland/,
    /^Perth/,
  ]);
  const newZealand = welcome.getByRole('group', { name: 'New Zealand' });
  await expect(newZealand.getByRole('button')).toHaveText([/^Auckland/]);
  await accessible(page, 'welcome by country');

  // Settings: the same grouping, with full names.
  await page.goto('./settings');
  const select = page.getByRole('combobox', { name: 'Trains in' });
  await expect(select.locator('optgroup')).toHaveCount(2);
  await expect(select.locator('optgroup').first()).toHaveAttribute(
    'label',
    'Australia'
  );
  await expect(select.locator('optgroup').nth(1)).toHaveAttribute(
    'label',
    'New Zealand'
  );
  await expect(select.locator('optgroup option')).toHaveText([
    'Victoria (V/Line)',
    'South East Queensland (Queensland Rail)',
    'Perth (Perth trains)',
    'Auckland (Auckland trains)',
  ]);
});
