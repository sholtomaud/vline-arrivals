/**
 * The build report the app's Safety page shows: when and from which commit
 * it was built, how many tests guard it, the proof lock's latest
 * attestation, third-party code in the app (none) and the published
 * content security policy. Facts read from the repository and the built
 * page, not typed by hand. The deploy runs: node scripts/safety-report.ts dist
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export interface SafetyReport {
  builtAt: string;
  commit: string | null;
  commitUrl: string | null;
  buildUrl: string | null;
  tests: {
    unit: number;
    endToEnd: number;
    screenshots: number;
    scraper: number;
  };
  sealedFiles: number;
  attestation: { at: string; verdict: string; sha256: string } | null;
  thirdPartyCodeInApp: number;
  contentSecurityPolicy: string | null;
}

function files(dir: string): string[] {
  try {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory()
        ? name === 'node_modules'
          ? []
          : files(path)
        : [path];
    });
  } catch {
    return [];
  }
}

const count = (paths: string[], re: RegExp) =>
  paths.reduce(
    (n, p) => n + (readFileSync(p, 'utf8').match(re) ?? []).length,
    0
  );

export function buildReport(
  root: string,
  dist: string,
  env: Record<string, string | undefined>,
  now = new Date()
): SafetyReport {
  const src = files(join(root, 'src'));
  const testCall = /^\s*test\(/gm;
  const unit = [...src, ...files(join(root, 'scripts'))].filter((f) =>
    f.endsWith('.test.ts')
  );
  const e2e = files(join(root, 'e2e')).filter((f) => f.endsWith('.spec.js'));
  const visual = e2e.filter((f) => f.endsWith('visual.spec.js'));
  const py = files(join(root, 'scraper', 'tests')).filter((f) =>
    /test_.*\.py$/.test(relative(root, f).split('/').pop() ?? '')
  );

  const lock = JSON.parse(readFileSync(join(root, 'proof-lock.json'), 'utf8'));
  const sealed = Array.isArray(lock.files)
    ? lock.files.length
    : Object.keys(lock.files ?? {}).length;

  const changelog = readFileSync(join(root, 'PROOF_CHANGELOG.md'), 'utf8');
  const last = changelog.split(/^## /m).pop() ?? '';
  const field = (name: string) =>
    last.match(new RegExp(`\\*\\*${name}:\\*\\* \`([^\`]+)\``))?.[1];
  const at = last.match(/^(\S+) —/)?.[1];
  const verdict = field('Verdict');
  const sha256 = field('Attestation SHA-256');

  // Anything the app imports that isn't a file in this repository.
  const thirdParty = src
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .flatMap(
      (f) => readFileSync(f, 'utf8').match(/from '(?![./]|node:)[^']+'/g) ?? []
    ).length;

  let csp: string | null = null;
  try {
    csp =
      readFileSync(resolve(root, dist, 'index.html'), 'utf8').match(
        /Content-Security-Policy"\s+content="([^"]+)"/
      )?.[1] ?? null;
  } catch {
    csp = null;
  }

  const repo =
    env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY
      ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}`
      : null;
  return {
    builtAt: now.toISOString(),
    commit: env.GITHUB_SHA ? env.GITHUB_SHA.slice(0, 7) : null,
    commitUrl:
      repo && env.GITHUB_SHA ? `${repo}/commit/${env.GITHUB_SHA}` : null,
    buildUrl:
      repo && env.GITHUB_RUN_ID
        ? `${repo}/actions/runs/${env.GITHUB_RUN_ID}`
        : null,
    tests: {
      unit: count(unit, testCall),
      endToEnd: count(
        e2e.filter((f) => !visual.includes(f)),
        testCall
      ),
      screenshots: count(visual, testCall),
      scraper: count(py, /^\s*def test_/gm),
    },
    sealedFiles: sealed,
    attestation: at && verdict && sha256 ? { at, verdict, sha256 } : null,
    thirdPartyCodeInApp: thirdParty,
    contentSecurityPolicy: csp,
  };
}

// node scripts/safety-report.ts dist: writes dist/safety.json.
if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = process.argv[2] ?? 'dist';
  const report = buildReport('.', dist, process.env);
  writeFileSync(resolve(dist, 'safety.json'), JSON.stringify(report, null, 2));
  console.log(
    `safety.json: ${JSON.stringify(report.tests)}, ${report.sealedFiles} sealed files`
  );
}
