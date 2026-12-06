/**
 * Lists the built files the service worker should cache on install, so the
 * app works offline from the first visit.
 *
 *   node scripts/precache.ts [dist]
 *
 * Writes dist/precache.json: { version, files }. The version is a hash of
 * every listed file, so a new deploy installs a new cache. iOS splash
 * screens, screenshots and 404.html are left out: iOS fetches its splash when
 * the app is added to the home screen, and the rest is never needed offline.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const skip = [
  /^404\.html$/,
  /^precache\.json$/,
  /^data\//,
  /^icons\/splash-/,
  /^icons\/screenshot-/,
  /^social-card\.png$/, // only for link previews
  /^sw\.js$/,
  /^safety\.json$/, // always fetched fresh by the Safety page
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const hash = createHash('sha256');
const files = walk(dist)
  .map((path) => relative(dist, path).split(sep).join('/'))
  .filter((file) => !skip.some((re) => re.test(file)))
  .sort();
for (const file of files)
  hash.update(file).update(readFileSync(join(dist, file)));
writeFileSync(
  join(dist, 'precache.json'),
  JSON.stringify({
    version: hash.digest('hex').slice(0, 16),
    files: ['./', ...files.filter((f) => f !== 'index.html')],
  })
);
console.log(`precache.json: ${files.length} files`);
