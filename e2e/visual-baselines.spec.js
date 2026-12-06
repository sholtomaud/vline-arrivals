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
    '48671ea7b28e1b7d8b2da4c0ffc6b2ff20996c1aef26548ea5ee71b4f3d4c8a9',
  'board-light-chromium-linux.png':
    '2a5912fdfcdb8ac3be29afb14c67896832ccde6fde7c9926c0ec8f6716e99e58',
  'on-the-train-chromium-linux.png':
    '3d0f3a46385494e6d97f5591cf8407309420cd35f15c3a9398013879f2230934',
  'queensland-chromium-linux.png':
    'e4d1cce5b0d147a0b00d4753d2657609ffe7257ee9745b9193d70704a55d4571',
  'settings-dark-chromium-linux.png':
    '96acd1f42f3cefb5430e11fa7e3c78198997a08f293ebe8ea7af46c5c9ce9819',
  'settings-light-chromium-linux.png':
    '4165d16453eaeeed803d4e37cdae719b8866acf0166e798933e341838d5f89fb',
  'timetable-chromium-linux.png':
    '52e31da7898010ead0c6ae4ad60afecd76f0d527dbba7e625db49e1526d12dec',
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
