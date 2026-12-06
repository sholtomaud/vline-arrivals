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
    '09ddca3cbf6dcca77655ba09b6fba1a947e192cd28e0d869fa60362276b22f94',
  'board-light-chromium-linux.png':
    'b6ce20746fc05fdcc924d3a8df1c8872e65cdd0728a1aaa60ab4c7433d69672a',
  'on-the-train-chromium-linux.png':
    '69998471793b4283c435efd119050759400c6d3afc46bb30d64a4d7effc4268b',
  'queensland-chromium-linux.png':
    'f529ce2df52f357bd7ec3db43c52332df06f2dc4c5f072bb2225d47a1655f56b',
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
