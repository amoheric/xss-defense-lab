import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { platform, arch } from 'node:os';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const write = (path, obj) => writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
const ids = Array.from({ length: 6 }, (_, i) =>
  Array.from({ length: 4 }, (_, j) => `T-00${i + 1}-0${j + 1}`)).flat();
// Playwright owns and cleans test-results; keep other reports separate.
const runtimePath = 'ci-input/runtime.json';

if (process.argv[2] === 'runtime') {
  if (process.env.LAB_TEST_CHROMIUM) throw new Error('Browser override is forbidden in G6.');
  const { chromium } = await import('playwright');
  const { DatabaseSync } = await import('node:sqlite');
  const pin = read('node_modules/playwright-core/browsers.json').browsers.find(b => b.name === 'chromium-headless-shell');
  const browser = await chromium.launch({ headless: true });
  let observed;
  try { observed = browser.version(); } finally { await browser.close(); }
  const db = new DatabaseSync(':memory:');
  const sqlite = db.prepare('SELECT sqlite_version() AS version').get().version;
  db.close();
  const node = process.version;
  const npm = execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim();
  const playwright = read('node_modules/@playwright/test/package.json').version;
  const matching = observed === pin.browserVersion && node === 'v24.24.0' &&
    npm === '11.21.3' && playwright === '1.66.1' && pin.revision === '1260';
  const result = { node, npm, sqlite, playwright, expectedChromium: pin.browserVersion,
    chromiumRevision: pin.revision, observedChromium: observed, matching, os: platform(), arch: arch(),
    runnerImage: process.env.ImageOS ?? null, runnerImageVersion: process.env.ImageVersion ?? null };
  mkdirSync('ci-input', { recursive: true });
  write(runtimePath, result);
  console.log(JSON.stringify(result));
  if (!matching) process.exitCode = 1;
} else if (process.argv[2] === 'summarize') {
  const problems = [];
  function collect(name, path, parse) {
    try { return parse(read(path)); }
    catch { problems.push(`${name}: missing or invalid report`); return []; }
  }
  const vitest = name => collect(name, `ci-input/${name}.json`, r => {
    if (!Array.isArray(r.testResults)) throw new Error('Invalid report');
    return r.testResults.flatMap(f => f.assertionResults.map(t => ({
      title: t.fullName, status: t.status
    })));
  });
  const browser = collect('browser', 'test-results/browser-results.json', r => {
    const tests = [];
    function walk(s, parents) {
      const path = [...parents, s.title];
      for (const spec of s.specs) for (const t of spec.tests) {
        const passed = t.expectedStatus === 'passed' && t.status === 'expected' &&
          t.results.length === 1 && t.results[0].status === 'passed';
        tests.push({ title: spec.title, profile: path[0] === 'defensive.spec.ts' ? path[1] : path[0],
          status: passed ? 'passed' : t.status === 'skipped' ? 'skipped' : 'failed' });
      }
      for (const child of s.suites ?? []) walk(child, path);
    }
    for (const suite of r.suites) walk(suite, []);
    if (r.stats.unexpected || r.stats.flaky || r.stats.skipped || r.errors?.length)
      problems.push('Browser report contains nonpassing outcomes or errors');
    return tests;
  });
  const suites = [ ['unit', vitest('unit'), 7], ['integration', vitest('integration'), 13],
    ['browser', browser, 56] ].map(([name, tests, expected]) => {
    const passed = tests.filter(t => t.status === 'passed').length;
    const skipped = tests.filter(t => ['skipped', 'pending', 'todo', 'disabled'].includes(t.status)).length;
    const failed = tests.length - passed - skipped;
    if (passed !== expected || failed || skipped) problems.push(`${name}: baseline not met`);
    return { name, expected, passed, failed, skipped, tests };
  });
  const profiles = Object.fromEntries(['primary', 'default'].map(profile => {
    const found = browser.filter(t => t.profile === profile && t.status === 'passed')
      .map(t => t.title.match(/^T-\d{3}-\d{2}\b/)?.[0]);
    if (found.length !== ids.length || new Set(found).size !== ids.length || ids.some(id => !found.includes(id)))
      problems.push(`${profile}: scenario coverage incomplete`);
    return [profile, found];
  }));
  if (browser.filter(t => t.profile === 'functional.spec.ts' && t.status === 'passed').length !== 6 ||
      browser.filter(t => t.profile === 'policy.spec.ts' && t.status === 'passed').length !== 2)
    problems.push('Functional or cross-cutting baseline incomplete');
  let runtime = null;
  try { runtime = read(runtimePath); } catch { problems.push('Missing runtime evidence'); }
  if (!runtime?.matching) problems.push('Matching-browser runtime not verified');
  const previous = process.env.PRIOR_STATUS;
  if (previous !== 'success') problems.push('Prior workflow steps did not succeed');
  const commit = process.env.GITHUB_SHA ?? null;
  const runId = process.env.GITHUB_RUN_ID ?? null;
  const runAttempt = process.env.GITHUB_RUN_ATTEMPT ?? null;
  if (!/^[a-f0-9]{40}$/.test(commit ?? '') || !/^\d+$/.test(runId ?? '') || !/^\d+$/.test(runAttempt ?? ''))
    problems.push('Missing GitHub CI identity');
  const summary = { checkpoint: 'G6', commit, runId, runAttempt, event: process.env.GITHUB_EVENT_NAME ?? null,
    runtime, previous, suites, profiles, problems, result: problems.length ? 'FAIL' : 'PASS' };
  mkdirSync('ci-evidence', { recursive: true });
  write('ci-evidence/summary.json', summary);
  const { suites: reports, ...rest } = summary;
  console.log(JSON.stringify({ ...rest, suites: reports.map(({ tests, ...counts }) => counts) }));
  if (problems.length) process.exitCode = 1;
} else {
  throw new Error('Usage: node scripts/ci-evidence.mjs runtime|summarize');
}
