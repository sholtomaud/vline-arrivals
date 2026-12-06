import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrast } from './mode-style.ts';

// The board's card in sunlight: what matters is the difference in lightness,
// so text on it meets WCAG AAA (7:1), and the amber change labels AA (4.5:1).
const css = readFileSync(
  new URL('../styles/global.css', import.meta.url),
  'utf8'
);
const light = css.slice(
  css.indexOf(':root'),
  css.indexOf('@media (prefers-color-scheme: dark)')
);
const dark = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
const token = (block: string, name: string, fallback?: string): string => {
  const m = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (m) return m[1];
  assert.ok(fallback, `--${name} not found`);
  return fallback;
};

for (const [theme, block] of [
  ['light', light],
  ['dark', dark],
] as const) {
  test(`text on the board's card, ${theme} theme`, () => {
    const card = token(block, 'line', token(light, 'line'));
    for (const [name, min] of [
      ['on-line', 7],
      ['on-line-soft', 7],
      ['amber', 4.5],
    ] as const) {
      const colour = token(block, name, token(light, name));
      const ratio = contrast(colour, card);
      assert.ok(
        ratio >= min,
        `--${name} ${colour} on ${card}: ${ratio.toFixed(2)}`
      );
    }
  });
}
