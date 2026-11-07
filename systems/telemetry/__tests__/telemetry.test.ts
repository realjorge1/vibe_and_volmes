import { resetFakeDb } from '../../__testing__/nativeMocks';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROPERTY_ALLOWLIST,
  SESSION_BUCKETS,
  TELEMETRY_EVENTS,
  endingKind,
  isTelemetryEvent,
  sanitize,
  screenForPath,
  sessionBucket,
  weekMilestone,
} from '../events';
import { noopTelemetry, vendorAdapter } from '../adapter';
import { deleteInstallId, ensureInstallId, hasFired, markFired, peekInstallId } from '../installId';
import { clearDiagnostics, diagnostics, diagnosticsText, noteWeek } from '../diagnostics';
import { getTelemetry, telemetryActive, track, trackOnce, trackWeek, withdrawConsent } from '..';
import { fingerprint, getCrashReporter, reportCrash, stripError } from '../crash';
import { useSettingsStore } from '../../../store/settingsStore';

/**
 * Analytics is opt-in, anonymous, and incapable of carrying content. These
 * tests are the proof of each of those three claims, and they are the reason
 * the taxonomy is an allowlist rather than a convention.
 */

beforeEach(() => {
  resetFakeDb();
  clearDiagnostics();
  useSettingsStore.getState().reset();
});

// ─── The default: nothing wired, nothing granted ──────────────────────────

test('the default adapter is the no-op, and no vendor is configured', () => {
  assert.equal(vendorAdapter(), null, 'ANALYTICS_VENDOR is "none yet"');
  assert.equal(getTelemetry().id, 'noop');
  assert.equal(getTelemetry().online, false);
  assert.equal(telemetryActive(), false);
  assert.equal(noopTelemetry.online, false);
});

test('consent starts not-granted and nothing is recorded or stored', () => {
  assert.equal(useSettingsStore.getState().analyticsConsent, 'unknown');

  track('app_open');
  track('week_reached', { week: 10 });
  trackOnce('first_release');

  assert.equal(peekInstallId(), null, 'no id exists before consent');
  assert.equal(hasFired('first_release'), false, 'not even a one-shot mark is kept');
  assert.equal(telemetryActive(), false);
});

test('an event before consent is dropped, not queued for later', () => {
  track('first_advance');
  // Granting afterwards must not flush anything: there is no buffer to flush.
  useSettingsStore.getState().setAnalyticsConsent('granted');
  assert.equal(getTelemetry().online, false, 'still no vendor, so still nothing leaves');
  // The only thing that exists after granting is the random id.
  assert.match(peekInstallId() ?? '', /^[0-9a-f-]{36}$/);
});

// ─── Consent gating ───────────────────────────────────────────────────────

test('granting mints a random id; withdrawing deletes it', () => {
  useSettingsStore.getState().setAnalyticsConsent('granted');
  const id = peekInstallId();
  assert.ok(id, 'granting creates the install id');
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

  // One-shot marks live with it.
  markFired('first_release');
  assert.equal(hasFired('first_release'), true);

  useSettingsStore.getState().setAnalyticsConsent('denied');
  assert.equal(peekInstallId(), null, 'the id is deleted, not kept "just in case"');
  assert.equal(hasFired('first_release'), false, 'and so are the marks');
});

test('a new grant is a new identity, not the old one resumed', () => {
  useSettingsStore.getState().setAnalyticsConsent('granted');
  const first = peekInstallId();
  useSettingsStore.getState().setAnalyticsConsent('denied');
  useSettingsStore.getState().setAnalyticsConsent('granted');
  const second = peekInstallId();
  assert.ok(first && second);
  assert.notEqual(first, second);
});

test('withdrawConsent clears the id and the local dump', () => {
  useSettingsStore.getState().setAnalyticsConsent('granted');
  track('app_open');
  assert.ok(diagnostics().events.length > 0);
  withdrawConsent();
  assert.equal(peekInstallId(), null);
  assert.equal(diagnostics().events.length, 0);
});

test('a corrupted consent value reads as not-granted', () => {
  useSettingsStore.setState({ analyticsConsent: 'granted' });
  useSettingsStore.getState().save();
  // Something writes nonsense into the save.
  useSettingsStore.setState({ analyticsConsent: 'yes-please' as unknown as 'granted' });
  useSettingsStore.getState().save();
  useSettingsStore.getState().load();
  assert.equal(useSettingsStore.getState().analyticsConsent, 'unknown');
});

// ─── The schema: content cannot travel ────────────────────────────────────

test('every funnel event in the brief exists in the taxonomy', () => {
  for (const name of [
    'app_open',
    'onboarding_step',
    'onboarding_done',
    'first_advance',
    'week_reached',
    'session_end',
    'first_song_recorded',
    'first_release',
    'studio_opened',
    'ending_reached',
    'last_screen_on_background',
    'setting_changed',
    'consent_granted',
    'consent_denied',
  ]) {
    assert.ok(isTelemetryEvent(name), `${name} must be a known event`);
  }
  assert.equal(new Set(TELEMETRY_EVENTS).size, TELEMETRY_EVENTS.length, 'no duplicates');
});

test('an unknown event name is refused', () => {
  const out = sanitize('exfiltrate_save', { week: 1 });
  assert.equal(out.ok, false);
  assert.deepEqual(out.props, {});
});

test('free text, names, lyrics, titles, photos and money are all impossible to send', () => {
  // Everything a career contains, thrown at the boundary at once.
  const everything = {
    artistName: 'LIL VIBE',
    realName: 'Jordan Carter',
    songTitle: 'Nightcrawler',
    lyrics: 'first verse, second verse',
    caption: 'me and the dog at the studio',
    city: 'Atlanta',
    money: 42_000,
    balance: 42_000,
    photoUri: 'file:///data/real-photos/real123.jpg',
    photoKind: 'pet',
    labels: 'Dog,Selfie',
    faces: 2,
    textCoverage: 0.3,
    email: 'someone@example.com',
    deviceId: 'abc-123',
    installId: 'abc-123',
    note: '',
  } as unknown as Record<string, string | number | boolean>;

  const out = sanitize('app_open', everything);
  assert.equal(out.ok, true, 'the event itself is fine');
  assert.deepEqual(out.props, {}, 'and not one property survived');
  assert.equal(out.dropped.length, Object.keys(everything).length);

  // None of those names is even on the allowlist, which is the real guarantee.
  for (const name of Object.keys(everything)) {
    assert.equal(PROPERTY_ALLOWLIST[name], undefined, `${name} must not be an allowed property`);
  }
});

test('allowed properties pass only with the right type, range and event', () => {
  assert.deepEqual(sanitize('onboarding_step', { step: 2 }).props, { step: 2 });
  assert.deepEqual(sanitize('week_reached', { week: 25 }).props, { week: 25 });
  assert.deepEqual(sanitize('session_end', { bucket: '3_10m' }).props, { bucket: '3_10m' });
  assert.deepEqual(sanitize('last_screen_on_background', { screen: 'studio' }).props, { screen: 'studio' });
  assert.deepEqual(sanitize('setting_changed', { key: 'realWorld' }).props, { key: 'realWorld' });
  assert.deepEqual(sanitize('ending_reached', { ending: 'burnout' }).props, { ending: 'burnout' });

  // Wrong type.
  assert.deepEqual(sanitize('onboarding_step', { step: '2' as unknown as number }).props, {});
  assert.deepEqual(sanitize('session_end', { ok: 1 as unknown as boolean }).props, {});
  // Out of range (a "step" of a million is not a step).
  assert.deepEqual(sanitize('onboarding_step', { step: 1_000_000 }).props, {});
  // Not a listed enum value — this is the hole free text would come through.
  assert.deepEqual(sanitize('last_screen_on_background', { screen: 'my-secret-screen' }).props, {});
  assert.deepEqual(sanitize('setting_changed', { key: 'artistName' }).props, {});
  // Right property, wrong event.
  assert.deepEqual(sanitize('app_open', { step: 1 }).props, {});
});

test('no allowlisted property accepts an arbitrary string', () => {
  for (const [name, spec] of Object.entries(PROPERTY_ALLOWLIST)) {
    if (spec.kind !== 'enum') continue;
    const event = (spec.on ?? TELEMETRY_EVENTS)[0];
    const out = sanitize(event, { [name]: 'anything at all' });
    assert.deepEqual(out.props, {}, `${name} must refuse a free string`);
    assert.ok((spec.values ?? []).length > 0, `${name} must have a closed list of values`);
    for (const value of spec.values ?? []) {
      assert.ok(value.length <= 32, `${name}: "${value}" is too long to be an enum label`);
    }
  }
});

// ─── Buckets and mappings keep raw values out ─────────────────────────────

test('a session is a bucket, never a duration', () => {
  assert.equal(sessionBucket(30_000), 'under_1m');
  assert.equal(sessionBucket(2 * 60_000), '1_3m');
  assert.equal(sessionBucket(5 * 60_000), '3_10m');
  assert.equal(sessionBucket(20 * 60_000), '10_30m');
  assert.equal(sessionBucket(90 * 60_000), 'over_30m');
  for (const b of SESSION_BUCKETS) assert.ok(b.length <= 10);
});

test('only milestone weeks are counted', () => {
  assert.equal(weekMilestone(10), 10);
  assert.equal(weekMilestone(200), 200);
  assert.equal(weekMilestone(11), null);
  assert.equal(weekMilestone(1), null);
});

test('a route becomes one of nine words, never the path', () => {
  assert.equal(screenForPath('/(game)/studio'), 'studio');
  assert.equal(screenForPath('/(create)/finalize'), 'create');
  assert.equal(screenForPath('/phone-app?platform=flashpic&n=post-123'), 'social');
  assert.equal(screenForPath('/onboarding'), 'onboarding');
  assert.equal(screenForPath('/some/unknown/route'), 'other');
  // The tell-tale: no param ever survives.
  assert.ok(!screenForPath('/phone-app?n=post-123').includes('post-123'));
});

test('an ending becomes one of five words', () => {
  assert.equal(endingKind('burnout', 'quit'), 'burnout');
  assert.equal(endingKind('cancelled', 'quit'), 'cancelled');
  assert.equal(endingKind('died-reckless', 'died'), 'died');
  assert.equal(endingKind('retirement', 'retired'), 'retired');
  assert.equal(endingKind('something-new', 'quit'), 'other');
});

// ─── Diagnostics: local only, names only ──────────────────────────────────

test('the diagnostics dump holds event names, a version and a week — no content', () => {
  noteWeek(37);
  track('app_open');
  track('studio_opened', { at_week: 37 });
  trackWeek(50);

  const d = diagnostics();
  assert.equal(d.week, 50, 'the week follows the career');
  assert.ok(d.events.length >= 3);
  for (const e of d.events) {
    assert.ok(isTelemetryEvent(e.name));
    assert.deepEqual(Object.keys(e).sort(), ['name', 't'], 'an entry is a name and a time, nothing else');
  }

  const text = diagnosticsText();
  assert.match(text, /Vibe & Volumes/);
  assert.match(text, /studio_opened/);
  // Nothing from the career is in there.
  assert.ok(!/LIL VIBE|Jordan|Atlanta|\$/.test(text));
});

test('the dump works with no consent and no vendor (that is its point)', () => {
  assert.equal(useSettingsStore.getState().analyticsConsent, 'unknown');
  track('first_advance');
  assert.ok(diagnosticsText().includes('first_advance'));
});

test('the ring buffer is bounded', () => {
  for (let i = 0; i < 200; i++) track('app_open');
  assert.ok(diagnostics().events.length <= 50);
});

// ─── Crash reporting ──────────────────────────────────────────────────────

test('crash reporting is off without consent and has no vendor with it', () => {
  assert.equal(getCrashReporter().online, false);
  useSettingsStore.getState().setAnalyticsConsent('granted');
  assert.equal(getCrashReporter().online, false, 'no CRASH_VENDOR is configured');
});

test('a crash report carries no message text', () => {
  const error = new Error('Cannot read property of undefined — artist "LIL VIBE" at Atlanta');
  const report = stripError(error, true, 42);
  assert.deepEqual(Object.keys(report).sort(), ['at', 'fatal', 'kind', 'week']);
  assert.equal(report.kind, 'Error');
  assert.equal(report.fatal, true);
  assert.equal(report.week, 42);
  const text = JSON.stringify(report);
  assert.ok(!text.includes('LIL VIBE'));
  assert.ok(!text.includes('Atlanta'));
  assert.ok(!text.includes('Cannot read property'));
});

test('a stack becomes one file:line, with no absolute paths', () => {
  const stack = [
    'TypeError: nope',
    '    at weeklyTick (C:\\Users\\George\\vibe_and_volumes\\systems\\weekEngine.ts:235:7)',
    '    at node_modules/react-native/index.js:1:1',
  ].join('\n');
  const at = fingerprint(stack);
  assert.match(at, /weekEngine\.ts:235$/);
  assert.ok(!at.includes('Users'), 'no path above the app root');
  assert.equal(fingerprint(undefined), 'unknown');
  assert.equal(fingerprint('TypeError: nope'), 'unknown');
});

test('reporting a crash never throws, whatever it is handed', () => {
  reportCrash(new Error('boom'), { fatal: true, week: 3 });
  reportCrash('a string', {});
  reportCrash(undefined);
  reportCrash({ name: 'Weird<script>', message: 'LIL VIBE' });
  assert.equal(diagnostics().crashes, 4, 'the local dump counts them');
});

// ─── The call sites cannot misbehave ──────────────────────────────────────

test('track and trackOnce never throw, even with nonsense props', () => {
  track('app_open', { nope: Symbol('x') as unknown as string });
  track('week_reached', { week: Number.NaN });
  trackOnce('first_song_recorded', { ok: true });
  assert.ok(true);
});

test('a one-shot event fires once per install, once consent is given', () => {
  useSettingsStore.getState().setAnalyticsConsent('granted');
  assert.equal(hasFired('first_release'), false);
  trackOnce('first_release');
  assert.equal(hasFired('first_release'), true);
  trackOnce('first_release');
  assert.equal(hasFired('first_release'), true, 'still once');
});

test('deleting the install id leaves the telemetry table empty', () => {
  useSettingsStore.getState().setAnalyticsConsent('granted');
  ensureInstallId();
  markFired('first_advance');
  deleteInstallId();
  assert.equal(peekInstallId(), null);
  assert.equal(hasFired('first_advance'), false);
});
