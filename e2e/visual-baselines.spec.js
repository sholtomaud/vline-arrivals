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
    '4f632c05913716c6b0b3819ad5ffa095f7594d49f1d678e8ba3e478497199a67',
  'board-light-chromium-linux.png':
    '9f45decbec3e5e11fa24eb45ec398bfcc2350718dc7f5d8d01125daf4a2757b8',
  'on-the-train-chromium-linux.png':
    'ddeed25b562fa6e39c09eda44b843f54b9d2050ec8c6a0f24d68338d3ac6c550',
  'queensland-chromium-linux.png':
    'c2bad44add5d520b5aec1667b4ed1ba19aaadfab4210d8a5b37654e9cb4b6837',
  'settings-dark-chromium-linux.png':
    'e7489d728df0e1f7dbc3623f9d05905969a43aed2d16a87d5643e7b7dbbcb947',
  'settings-light-chromium-linux.png':
    'c87dd810a018b26cb49fd38fb345910ab16a55e7ea1e0eb5650e42e901c126ef',
  'timetable-chromium-linux.png':
    '25679a7b1ac4c5501375f88ac08a36a6995564eb4efe3264f89bd19193af4f65',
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
