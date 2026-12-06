import { test } from 'node:test';
import assert from 'node:assert/strict';
import { locationRefused } from './location-help.ts';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

test('refused on an iPhone: where Safari keeps the setting', () => {
  assert.equal(
    locationRefused(IPHONE),
    'Location is turned off for this site. On iPhone: Settings › Apps › Safari › Location, choose Ask or Allow (and Settings › Privacy & Security › Location Services must be on for Safari Websites). Then try again.'
  );
});

test('refused on Android: the site settings', () => {
  assert.equal(
    locationRefused(ANDROID),
    'Location is turned off for this site. In Chrome, tap the icon left of the address, then Permissions › Location, and allow it. Then try again.'
  );
});

test('refused elsewhere: the browser settings', () => {
  assert.equal(
    locationRefused('Mozilla/5.0 (X11; Linux x86_64) Firefox/133.0'),
    "Location is turned off for this site. Allow it in your browser's settings for this site, then try again."
  );
});
