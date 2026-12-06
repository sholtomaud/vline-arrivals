import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CARDS,
  MODE_STYLE,
  contrast,
  railImage,
  seenAs,
  styleOf,
  difference,
} from './mode-style.ts';

const VISION = ['normal', 'protan', 'deutan', 'tritan'] as const;
const SERVICES = Object.keys(MODE_STYLE).filter((m) => m !== 'WALK');

test('every mode, walking included, has a style', () => {
  // Every mode modeName() knows (eta-service.ts).
  for (const mode of [
    'TRAIN',
    'COACH',
    'BUS',
    'TRAM',
    'LIGHT_RAIL',
    'METRO',
    'FERRY',
    'CABLE_CAR',
    'FUNICULAR',
    'MONORAIL',
    'WALK',
  ])
    assert.ok(styleOf(mode), mode);
  assert.deepEqual(styleOf('LIGHT_RAIL'), MODE_STYLE.TRAM);
  // Unknown modes fall back to the train's look rather than nothing.
  assert.deepEqual(styleOf('HOVERCRAFT'), MODE_STYLE.TRAIN);
});

test('lines and icons stand out from the card, light and dark (WCAG 1.4.11: 3:1)', () => {
  for (const [mode, s] of Object.entries(MODE_STYLE))
    for (const card of CARDS)
      assert.ok(
        contrast(s.colour, card) >= 4.5,
        `${mode} ${s.colour} on ${card}: ${contrast(s.colour, card).toFixed(2)}`
      );
});

test('colour is never the only difference: every mode has its own line pattern', () => {
  const patterns = Object.values(MODE_STYLE).map((s) =>
    JSON.stringify([s.width, s.dashes, s.double ?? false])
  );
  assert.equal(new Set(patterns).size, patterns.length);
});

test('services stay apart in colour for the common kinds of colour blindness', () => {
  for (const vision of VISION)
    for (let i = 0; i < SERVICES.length; i++)
      for (let k = i + 1; k < SERVICES.length; k++) {
        const [a, b] = [SERVICES[i], SERVICES[k]];
        const d = difference(
          seenAs(MODE_STYLE[a].colour, vision),
          seenAs(MODE_STYLE[b].colour, vision)
        );
        assert.ok(
          d >= 10,
          `${a}/${b} with ${vision} vision: ΔE ${d.toFixed(1)}`
        );
      }
});

test('simulated vision: grey stays grey; red and green meet for deuteranopia', () => {
  assert.ok(
    difference(seenAs('#808080', 'deutan'), seenAs('#808080', 'normal')) < 1
  );
  const red = seenAs('#d62728', 'deutan');
  const green = seenAs('#2ca02c', 'deutan');
  assert.ok(
    difference(red, green) <
      difference(seenAs('#d62728', 'normal'), seenAs('#2ca02c', 'normal')) / 2
  );
});

test('the rail is drawn from the pattern', () => {
  assert.equal(railImage(MODE_STYLE.TRAIN), 'none');
  assert.match(
    railImage(MODE_STYLE.WALK),
    /^repeating-linear-gradient\(to bottom, /
  );
});
