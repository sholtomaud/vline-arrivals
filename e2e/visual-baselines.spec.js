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
    '8c229f3fd09749af93641669852baad6fc9a872ea0efc2df9729f11b7d71f88f',
  'board-light-chromium-linux.png':
    '752696e0c1af64c7f589f0e4fc5bcf1bc77266a82a74c03ab648643115489593',
  'on-the-train-chromium-linux.png':
    'c999af0ec5fa925533931f81d8fcf4d257c181a15305dbc7e2d703e7ac3dc1c4',
  'queensland-chromium-linux.png':
    'c78d3cf6e6f71cc96da15e3f6be58b3bd9c5c4ea6135b46d324f4bad67cb3003',
  'settings-dark-chromium-linux.png':
    'a6e805d88c55a46264220ad82f9da43da79d853a68c7e44580f6f4f8ae6d8678',
  'settings-light-chromium-linux.png':
    'c87dd810a018b26cb49fd38fb345910ab16a55e7ea1e0eb5650e42e901c126ef',
  'timetable-chromium-linux.png':
    'ade737614c042dfc97672dc1397fd0650489b3f69d0d55357b237507f54e5288',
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
