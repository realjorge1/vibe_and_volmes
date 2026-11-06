import '../../__testing__/nativeMocks';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  FEATURE_FLAGS,
  flagReport,
  isEnabled,
  resetFlagsForTests,
  setFlagForTests,
  type FeatureFlagId,
} from '../../../constants/featureFlags';

/**
 * The flag registry's own contract, plus the one claim it makes that could
 * quietly rot: `wired`. A flag marked wired must have a call site, or the
 * owner would flip it expecting a change and get none.
 */

const IDS = Object.keys(FEATURE_FLAGS) as FeatureFlagId[];

test('every flag declares a default, a reason and a wired claim', () => {
  assert.ok(IDS.length > 0);
  for (const id of IDS) {
    const flag = FEATURE_FLAGS[id];
    assert.equal(typeof flag.default, 'boolean', `${id}: default must be a boolean`);
    assert.equal(typeof flag.wired, 'boolean', `${id}: wired must be a boolean`);
    assert.ok(flag.why.length >= 40, `${id}: say why, so a later reader can judge the default`);
  }
});

test('isEnabled returns the declared default with no overrides', () => {
  resetFlagsForTests();
  for (const id of IDS) {
    assert.equal(isEnabled(id), FEATURE_FLAGS[id].default, `${id} should resolve to its default`);
  }
});

test('the news lane and community publishing ship off', () => {
  resetFlagsForTests();
  assert.equal(isEnabled('realWorldLane'), false, 'the news lane is off for launch (A10)');
  assert.equal(isEnabled('communityPublish'), false, 'nothing may upload a career without a deliberate flip');
});

test('a test override wins, and resets cleanly', () => {
  resetFlagsForTests();
  const before = isEnabled('realWorldLane');
  setFlagForTests('realWorldLane', !before);
  assert.equal(isEnabled('realWorldLane'), !before);
  assert.equal(flagReport().find((f) => f.id === 'realWorldLane')?.source, 'test');
  resetFlagsForTests();
  assert.equal(isEnabled('realWorldLane'), before);
  assert.equal(flagReport().find((f) => f.id === 'realWorldLane')?.source, 'default');
});

test('flagReport covers every flag exactly once', () => {
  resetFlagsForTests();
  const report = flagReport();
  assert.equal(report.length, IDS.length);
  assert.deepEqual([...report.map((r) => r.id)].sort(), [...IDS].sort());
});

/** Every .ts/.tsx under the shipped source roots. */
function appSources(): string[] {
  const roots = ['ai', 'app', 'audio', 'components', 'constants', 'data', 'database', 'hooks', 'modules', 'store', 'systems', 'utils'];
  const out: string[] = [];
  const walk = (dir: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name === '__tests__' || name === '__testing__' || name === 'build' || name === '.gradle') continue;
        walk(full);
      } else if (/\.tsx?$/.test(name)) {
        out.push(full);
      }
    }
  };
  for (const root of roots) walk(join(process.cwd(), root));
  return out;
}

test('a flag marked wired is actually consulted somewhere', () => {
  const sources = appSources().filter((f) => !f.endsWith(join('constants', 'featureFlags.ts')));
  const code = sources.map((f) => readFileSync(f, 'utf8')).join('\n');

  const wired = IDS.filter((id) => FEATURE_FLAGS[id].wired);
  const unconsulted = wired.filter((id) => !code.includes(`isEnabled('${id}')`));
  assert.deepEqual(
    unconsulted,
    [],
    `flags claim wired: true but nothing reads them: ${unconsulted.join(', ')}. ` +
      'Either wire the gate or set wired: false (and describe the gate in golden-path.md).'
  );

  // Sanity: the two gates this pass wired are the ones we think they are.
  assert.ok(code.includes("isEnabled('cloudAi')"), 'the AI router must consult cloudAi');
  assert.ok(code.includes("isEnabled('communityPublish')"), 'cloudSync must consult communityPublish');
});
