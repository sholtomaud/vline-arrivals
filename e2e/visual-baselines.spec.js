import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import fs from 'node:fs';

// The reviewed reference images for visual.spec.js, by SHA-256. This file is
// sealed by the proof lock, so a changed image (or a new or missing one)
// needs the maintainer's allow-test-change label, like any test change.
// Rewritten by scripts/visual-hashes.ts (the update-screenshots workflow).
const BASELINES = {
  // BEGIN BASELINES
  'board-dark-chromium-linux.png':
    'efa5ef633df29d8254f1148ce661008b86e5b89e6ef6d1c09b5e0612086debf6',
  'board-light-chromium-linux.png':
    '166cf726d1ace62dcd0ac20bb0d4e1414f6213fc239e949384a520d524bc2e1e',
  'on-the-train-chromium-linux.png':
    '4898ef73120babe6d9d4d8b3e7365ecb6985f9bb6b781ca6c3bd8c8604d5ee5e',
  'queensland-chromium-linux.png':
    '418f995c586b9526d53ce75f714f779c3bc55919cbd9daebfe18725121ee9b34',
  'settings-dark-chromium-linux.png':
    '5f0b84a1c4f8649d46d1a99495c7a62baa49670fa7c11124b5672c36e39bcdf7',
  'settings-light-chromium-linux.png':
    '8ec36df840f8aba50f7d751b3d3708d3f03f920696c0294436c22597474ee426',
  'timetable-chromium-linux.png':
    '290977abac055af54fe54536d0398c9026aed786b0447174b92913055749c3f8',
  // END BASELINES
};

const DIR = new URL('./visual.spec.js-snapshots/', import.meta.url);

test('the screenshot reference images are the reviewed ones', () => {
  const files = fs.existsSync(DIR)
    ? fs.readdirSync(DIR).filter((f) => f.endsWith('.png'))
    : [];
  expect(files.sort()).toEqual(Object.keys(BASELINES).sort());
  for (const file of files) {
    const sha = createHash('sha256')
      .update(fs.readFileSync(new URL(file, DIR)))
      .digest('hex');
    expect(sha, file).toBe(BASELINES[file]);
  }
  // visual.spec.js has seven screens.
  expect(files.length).toBe(7);
});
