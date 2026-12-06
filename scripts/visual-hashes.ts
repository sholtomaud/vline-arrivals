/**
 * Writes the SHA-256 of each screenshot reference image into
 * e2e/visual-baselines.spec.js, between its BEGIN and END markers. Run by
 * the update-screenshots workflow after it makes new images.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../e2e/visual.spec.js-snapshots/', import.meta.url);
const spec = new URL('../e2e/visual-baselines.spec.js', import.meta.url);

const lines = readdirSync(dir)
  .filter((f) => f.endsWith('.png'))
  .sort()
  .map((f) => {
    const sha = createHash('sha256')
      .update(readFileSync(new URL(f, dir)))
      .digest('hex');
    return `  '${f}':\n    '${sha}',`;
  });

const text = readFileSync(spec, 'utf8');
const next = text.replace(
  /( *\/\/ BEGIN BASELINES\n)[\s\S]*?( *\/\/ END BASELINES)/,
  (_, begin: string, end: string) =>
    `${begin}${lines.map((l) => `${l}\n`).join('')}${end}`
);
if (next === text && lines.length) throw new Error('markers not found');
writeFileSync(spec, next);
console.log(`${lines.length} reference images hashed`);
