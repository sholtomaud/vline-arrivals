import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildReport } from './safety-report.ts';

function repo() {
  const root = mkdtempSync(join(tmpdir(), 'safety-'));
  const put = (path: string, text: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  put(
    'src/services/a.test.ts',
    "test('one', () => {});\ntest('two', async () => {});\n"
  );
  put('scripts/b.test.ts', "test('three', () => {});\n");
  put('e2e/c.spec.js', "test('four', async ({ page }) => {});\n");
  put(
    'e2e/visual.spec.js',
    "test('board', async () => {});\ntest('settings', async () => {});\n"
  );
  put(
    'scraper/tests/test_x.py',
    'class X:\n    def test_a(self):\n        pass\n    def test_b(self):\n        pass\n'
  );
  put(
    'package.json',
    JSON.stringify({ devDependencies: { vite: '1' }, scripts: {} })
  );
  put(
    'proof-lock.json',
    JSON.stringify({ files: { a: 'x', b: 'y', c: 'z' }, rootSha256: 'abc' })
  );
  put(
    'PROOF_CHANGELOG.md',
    [
      '## 2026-12-05T20:00:00Z — `1111111` (PASS)',
      '- **Verdict:** `PASS`',
      '- **Attestation SHA-256:** `old`',
      '',
      '## 2026-12-06T00:28:22Z — `7dbb998` (PASS)',
      '- **Timestamp:** `2026-12-06T00:28:22Z`',
      '- **Verdict:** `PASS`',
      '- **Attestation SHA-256:** `5de87e91b5c5`',
    ].join('\n')
  );
  put(
    'index.html',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' ws:;" />`
  );
  // The published page: the deploy drops ws: (only the development server needs it).
  put(
    'dist/index.html',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self';" />`
  );
  return root;
}

test('what the build report says, from the repository itself', () => {
  const report = buildReport(
    repo(),
    'dist',
    {
      GITHUB_SHA: 'abcdef1234567890',
      GITHUB_SERVER_URL: 'https://github.com',
      GITHUB_REPOSITORY: 'sholtomaud/vline-arrivals',
      GITHUB_RUN_ID: '42',
    },
    new Date('2026-12-06T01:00:00Z')
  );
  assert.deepEqual(report, {
    builtAt: '2026-12-06T01:00:00.000Z',
    commit: 'abcdef1',
    commitUrl:
      'https://github.com/sholtomaud/vline-arrivals/commit/abcdef1234567890',
    buildUrl: 'https://github.com/sholtomaud/vline-arrivals/actions/runs/42',
    tests: { unit: 3, endToEnd: 1, screenshots: 2, scraper: 2 },
    sealedFiles: 3,
    attestation: {
      at: '2026-12-06T00:28:22Z',
      verdict: 'PASS',
      sha256: '5de87e91b5c5',
    },
    thirdPartyCodeInApp: 0,
    // As published (from dist/index.html).
    contentSecurityPolicy: "default-src 'self'; connect-src 'self';",
  });
});

test('outside CI: no commit or build links', () => {
  const report = buildReport(
    repo(),
    'dist',
    {},
    new Date('2026-12-06T01:00:00Z')
  );
  assert.equal(report.commit, null);
  assert.equal(report.commitUrl, null);
  assert.equal(report.buildUrl, null);
});
