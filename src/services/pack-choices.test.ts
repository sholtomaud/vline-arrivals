import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { IndexEntry } from './eta-service.ts';
import {
  needs,
  packMode,
  setPackMode,
  want,
  type PackInfo,
  type PackSettings,
} from './pack-choices.ts';

const entry = (
  id: string,
  stations: string[],
  pack?: string,
  sections = ['Train']
): IndexEntry => ({
  id,
  title: id,
  url: '',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: id,
  source: 'gtfs',
  stations,
  sections,
  ...(pack ? { pack } : {}),
});
const entries = [
  entry('vline', ['Southern Cross', 'Footscray', 'Wendouree']),
  entry('wer', ['Werribee', 'Footscray', 'Southern Cross'], 'metro', ['Metro']),
  entry('t96', ['St Kilda Beach', 'Southern Cross'], 'tram', ['Tram']),
  entry('t86', ['Bundoora', 'Southern Cross'], 'tram', ['Tram']),
];
const INFO: Record<string, PackInfo> = {
  metro: {
    title: 'Metro trains (Melbourne)',
    noun: 'Metro',
    plural: 'Metro trains',
  },
  tram: { title: 'Trams (Melbourne)', noun: 'tram', plural: 'trams' },
};

test("Metro keeps its own settings; other packs are 'lines' until chosen", () => {
  assert.equal(packMode({}, 'metro'), 'lines');
  assert.equal(packMode({ metro: 'off' }, 'metro'), 'off');
  assert.equal(packMode({}, 'tram'), 'lines');
  const s: PackSettings = setPackMode(
    setPackMode({} as PackSettings, 'tram', 'all'),
    'metro',
    'off'
  );
  assert.deepEqual(s, { packModes: { tram: 'all' }, metro: 'off' });
  assert.equal(packMode(s, 'tram'), 'all');
});

test('what to download: the lines your stations need, or whole packs', () => {
  assert.deepEqual(want({}, entries), { packs: [], lines: [] });
  const s: PackSettings = {
    metroStations: ['Werribee'],
    packStations: { tram: ['St Kilda Beach'] },
  };
  assert.deepEqual(want(s, entries), { packs: [], lines: ['t96', 'wer'] });
  assert.deepEqual(
    want({ ...s, packModes: { tram: 'all' as const } }, entries),
    {
      packs: ['tram'],
      lines: ['wer'],
    }
  );
  assert.deepEqual(want({ ...s, metro: 'off' as const }, entries), {
    packs: [],
    lines: ['t96'],
  });
});

test('picking a station only a pack serves adds its line, and says so', () => {
  const r = needs({}, entries, ['St Kilda Beach', 'Wendouree'], INFO);
  assert.deepEqual(r.settings, { packStations: { tram: ['St Kilda Beach'] } });
  assert.equal(r.note, 'Added the tram line for St Kilda Beach.');
  assert.equal(r.download, true);
  // Metro's wording is as before.
  const m = needs({}, entries, ['Werribee', 'Wendouree'], INFO);
  assert.deepEqual(m.settings, { metroStations: ['Werribee'] });
  assert.equal(m.note, 'Added the Metro line for Werribee.');
  // Already there: nothing to do.
  const again = needs(m.settings, entries, ['Werribee', 'Wendouree'], INFO);
  assert.deepEqual([again.download, again.note], [false, '']);
  // Turned off: say so, and don't download.
  const off = needs(
    { packModes: { tram: 'off' } },
    entries,
    ['Bundoora', 'Wendouree'],
    INFO
  );
  assert.deepEqual(
    [off.download, off.note],
    [false, 'Bundoora needs trams, which are turned off in Settings.']
  );
  assert.equal(
    needs({ metro: 'off' }, entries, ['Werribee', 'Wendouree'], INFO).note,
    'Werribee needs Metro trains, which are turned off in Settings.'
  );
});
