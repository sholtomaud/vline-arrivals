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
    '771ce55318ddae83662f05c93127047067db941db238e0980cb0a7d0eec8e54d',
  'board-light-chromium-linux.png':
    '3afbde1c850a596e9ebba09ff1ce32396748399641ad75536e6ebda83072f04f',
  'on-the-train-chromium-linux.png':
    '8a3df7ebf04a7937e6922aa1e3f05703f5b79ec55b1250ad493c57682c69a314',
  'queensland-chromium-linux.png':
    'a3716661e5c84546ed5891c08f594702ee353193c2e83cd15158a54bb82ef274',
  'settings-dark-chromium-linux.png':
    'e7489d728df0e1f7dbc3623f9d05905969a43aed2d16a87d5643e7b7dbbcb947',
  'settings-light-chromium-linux.png':
    'c87dd810a018b26cb49fd38fb345910ab16a55e7ea1e0eb5650e42e901c126ef',
  'timetable-chromium-linux.png':
    '340cfc892e930185d8b1dc81e4fa65e676fdd90954302a32d019ae03bdb34893',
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
