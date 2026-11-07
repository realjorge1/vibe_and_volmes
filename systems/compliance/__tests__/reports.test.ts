import { resetFakeDb } from '../../__testing__/nativeMocks';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadReports, recordReport, reportSummary, openFeedback } from '../reports';
import { LEGAL_READY, feedbackHref, hasFeedback, hasPrivacy, hasTerms, MATURE_THEMES_NOTICE } from '../../../constants/legalConfig';
import { useSettingsStore } from '../../../store/settingsStore';

/**
 * The compliance plumbing: a report is a LOCAL record, the legal links are
 * absent until the owner configures them (and absent means hidden, never a
 * dead link), and the first-run notice is shown once.
 */

beforeEach(() => {
  resetFakeDb();
  useSettingsStore.getState().reset();
});

test('a report is recorded locally, and carries no text', () => {
  const row = recordReport('post-123', 'social-post', 1_700_000_000_000);
  assert.deepEqual(row, { id: 'post-123', kind: 'social-post', at: 1_700_000_000_000 });

  const stored = loadReports();
  assert.equal(stored.length, 1);
  // The record is three fields. Nothing the model wrote, nothing the player
  // typed, nothing about who they are.
  assert.deepEqual(Object.keys(stored[0]).sort(), ['at', 'id', 'kind']);
});

test('reports are newest-first, de-duplicated and capped', () => {
  for (let i = 0; i < 60; i++) recordReport(`post-${i}`, 'social-post', 1_700_000_000_000 + i);
  const all = loadReports();
  assert.equal(all.length, 50, 'the local log is capped');
  assert.equal(all[0].id, 'post-59', 'newest first');

  // Reporting the same thing twice keeps one row, with the newer timestamp.
  const before = loadReports().length;
  recordReport('post-59', 'social-post', 1_800_000_000_000);
  const after = loadReports();
  assert.equal(after.length, before);
  assert.equal(after[0].at, 1_800_000_000_000);
});

test('the summary is counts only (safe for a diagnostics dump)', () => {
  assert.deepEqual(reportSummary(), { count: 0, lastAt: null });
  recordReport('post-1', 'comment', 1_700_000_000_000);
  assert.deepEqual(reportSummary(), { count: 1, lastAt: 1_700_000_000_000 });
});

test('with no feedback channel configured, reporting still records and never throws', async () => {
  // This build has no URLs (the owner has not supplied them), which is
  // exactly the state a beta tester's build is in.
  assert.equal(hasFeedback, false);
  assert.equal(feedbackHref('Anything'), null);
  assert.equal(await openFeedback('Anything'), false, 'resolves false rather than rejecting');
  recordReport('post-9', 'news');
  assert.equal(reportSummary().count, 1, 'the report is kept for the diagnostics dump');
});

test('unconfigured legal links read as absent, so the UI hides them', () => {
  // Nothing is faked: an unset URL is empty, not a placeholder that would
  // open a dead page in front of a store reviewer.
  assert.equal(hasPrivacy, false);
  assert.equal(hasTerms, false);
  assert.equal(LEGAL_READY, false);
});

test('the first-run notice is one dismissal, and it persists', () => {
  assert.equal(useSettingsStore.getState().noticeSeen, false);
  useSettingsStore.getState().markNoticeSeen();
  assert.equal(useSettingsStore.getState().noticeSeen, true);

  // Survives a reload of the save...
  useSettingsStore.getState().reset();
  assert.equal(useSettingsStore.getState().noticeSeen, false, 'reset is a fresh career');
  useSettingsStore.getState().load();
  assert.equal(useSettingsStore.getState().noticeSeen, true, 'but the save remembers it');
});

test('the notice says what the game actually contains', () => {
  const text = MATURE_THEMES_NOTICE.toLowerCase();
  for (const theme of ['jail', 'relationships', 'burnout', 'scandal']) {
    assert.ok(text.includes(theme), `the notice should name ${theme} plainly`);
  }
  // And it repeats the one promise the game makes about the player's photos.
  assert.ok(text.includes('photos of your own'));
});
