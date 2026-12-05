import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_FAVOURITES,
  defaultFavourite,
  isFavourite,
  removeFavourite,
  setDefault,
  toggleFavourite,
} from './favourites.ts';

const home = { from: 'Southern Cross', to: 'Wendouree' };
const work = { from: 'Wendouree', to: 'Southern Cross' };
const geelong = { from: 'Geelong', to: 'Wendouree' };
const bendigo = { from: 'Bendigo', to: 'Wendouree' };

test('save and unsave a trip; names match loosely', () => {
  let r = toggleFavourite([], home);
  assert.deepEqual(r, { list: [home], added: true, full: false });
  assert.ok(isFavourite(r.list, { from: 'southern cross', to: 'WENDOUREE ' }));
  assert.ok(!isFavourite(r.list, work), 'the way back is its own trip');
  r = toggleFavourite(r.list, { from: 'southern cross', to: 'Wendouree' });
  assert.deepEqual(r, { list: [], added: false, full: false });
});

test('at most three; a fourth is refused, not swapped in', () => {
  let list = [home, work, geelong];
  assert.equal(MAX_FAVOURITES, 3);
  const r = toggleFavourite(list, bendigo);
  assert.deepEqual(r, { list, added: false, full: true });
  list = toggleFavourite(list, work).list;
  assert.deepEqual(toggleFavourite(list, bendigo).list, [
    home,
    geelong,
    bendigo,
  ]);
});

test('one default at most; removing it leaves none', () => {
  let list = setDefault([home, work], 1);
  assert.deepEqual(defaultFavourite(list), work);
  list = setDefault(list, 0);
  assert.deepEqual(defaultFavourite(list), home);
  assert.equal(list.filter((f) => f.default).length, 1);
  assert.equal(defaultFavourite(setDefault(list, null)), undefined);
  assert.equal(defaultFavourite(removeFavourite(list, 0)), undefined);
  assert.deepEqual(removeFavourite(list, 1), [{ ...home, default: true }]);
});

test('a saved list from storage is cleaned', () => {
  const messy = [
    home,
    { from: '', to: 'x' },
    'junk',
    work,
    home,
    geelong,
    bendigo,
  ];
  assert.deepEqual(
    toggleFavourite(messy as never, { from: 'A', to: 'B' }).list,
    [home, work, geelong]
  );
});
