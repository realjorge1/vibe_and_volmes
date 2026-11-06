import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * THE WHOLE OUTBOUND SURFACE, PINNED.
 *
 * docs/ship-readiness/data-flow-audit.md enumerates every path by which
 * anything leaves the device, and the privacy policy and the Play Data Safety
 * answers are written from that list. A new network call added anywhere in the
 * app would silently make those documents wrong.
 *
 * So: this test greps the shipped app source for network primitives and fails
 * unless the set of files using one matches the audit exactly. If you are here
 * because this test failed, you added (or moved) a network call — update
 * docs/ship-readiness/data-flow-audit.md and then the list below.
 *
 * `backend/` is deliberately out of scope: it is a server, not the device.
 * `scripts/` is dev tooling that never ships in the bundle.
 */

/** Source roots that end up in the app bundle. */
const ROOTS = [
  'ai',
  'app',
  'audio',
  'components',
  'constants',
  'data',
  'database',
  'hooks',
  'modules',
  'store',
  'systems',
  'types',
  'utils',
];

/** Files allowed to talk to the network, and what the audit says each one is. */
const ALLOWED: Record<string, string> = {
  'ai/providers/openai.ts': 'AI text proxy: POST {BACKEND_URL}/ai/generate (off: no backend URL ships)',
  'systems/realworld/refresh.ts': 'Real-world news lane: GET public Google News/Trends RSS, no player data in the request',
  'systems/sync/cloudSync.ts': 'Community sync: GET/POST {BACKEND_URL}/community/* (off: no backend URL ships)',
};

/** Ways to start a request. Each pattern must not match a longer identifier. */
const NETWORK_PATTERNS: readonly RegExp[] = [
  /(?<![A-Za-z0-9_$.])fetch\s*\(/,
  /(?<![A-Za-z0-9_$.])XMLHttpRequest(?![A-Za-z0-9_$])/,
  /(?<![A-Za-z0-9_$.])WebSocket(?![A-Za-z0-9_$])/,
  /(?<![A-Za-z0-9_$.])EventSource(?![A-Za-z0-9_$])/,
  /(?<![A-Za-z0-9_$.])sendBeacon\s*\(/,
  /from\s+['"]axios['"]/,
  /require\(['"]axios['"]\)/,
];

function sourceFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return; // a root that does not exist yet is not a failure
    }
    for (const name of entries) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        // Tests may mock fetch; generated/native build output is not source.
        if (name === '__tests__' || name === '__testing__' || name === 'build' || name === '.gradle') continue;
        walk(full);
      } else if (/\.tsx?$/.test(name)) {
        out.push(full);
      }
    }
  };
  walk(join(process.cwd(), root));
  return out;
}

/** Strip comments so a `fetch` named in a doc comment is not a finding. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

test('only the audited files reach the network', () => {
  const found = new Map<string, string[]>();

  for (const root of ROOTS) {
    for (const file of sourceFiles(root)) {
      const code = stripComments(readFileSync(file, 'utf8'));
      const hits = NETWORK_PATTERNS.filter((re) => re.test(code)).map((re) => re.source);
      if (hits.length > 0) {
        found.set(relative(process.cwd(), file).split(sep).join('/'), hits);
      }
    }
  }

  const unexpected = [...found.keys()].filter((f) => !(f in ALLOWED)).sort();
  assert.deepEqual(
    unexpected,
    [],
    `New outbound network path(s). Update docs/ship-readiness/data-flow-audit.md first:\n${unexpected
      .map((f) => `  ${f} → ${found.get(f)?.join(', ')}`)
      .join('\n')}`
  );

  // The other direction: if an audited path is removed, the audit is stale too.
  const missing = Object.keys(ALLOWED).filter((f) => !found.has(f)).sort();
  assert.deepEqual(missing, [], `Audited network path(s) no longer present: ${missing.join(', ')}`);
});

test('every audited network call is gated by config, not reachable by default', () => {
  const ai = readFileSync(join(process.cwd(), 'ai/providers/openai.ts'), 'utf8');
  const sync = readFileSync(join(process.cwd(), 'systems/sync/cloudSync.ts'), 'utf8');
  const refresh = readFileSync(join(process.cwd(), 'systems/realworld/refresh.ts'), 'utf8');

  // Both backend paths build their URL from BACKEND_URL, which ships empty.
  assert.match(ai, /BACKEND_URL/, 'the AI provider must address the backend via BACKEND_URL');
  assert.match(sync, /BACKEND_URL/, 'cloud sync must address the backend via BACKEND_URL');

  // The news lane's only entry point must check its switch before it reads a
  // feed: inside refreshRealWorld, the gate has to come before the request.
  const entry = refresh.slice(refresh.indexOf('export function refreshRealWorld'));
  assert.ok(entry.length > 0, 'refreshRealWorld must stay the lane entry point');
  const gate = entry.search(/REALWORLD_ENABLED|isEnabled\(|\.realWorld\b/);
  const request = entry.indexOf('getText(');
  assert.ok(gate >= 0, 'refreshRealWorld must consult the news-lane switch');
  assert.ok(request >= 0, 'refreshRealWorld must be the one that requests feeds');
  assert.ok(gate < request, 'the news-lane switch must be checked before any feed request');
});
