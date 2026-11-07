import type { GameEvent } from '../../types/events';
import { ALL_EVENTS } from '../../data/events';
import { eventText, loadBatch, printFindings, type ContentBatch, type Finding } from './lib/batch';

/**
 * DUPLICATE DETECTOR.
 *
 *   node --import tsx scripts/content/dupes.ts <batch> [--threshold 0.55]
 *
 * New content is worth nothing if the player has read it before under
 * another id. This compares each new event's text against every event
 * already in the game, and against the rest of the batch, on normalised word
 * trigrams — so a rewrite that only swaps a few words still gets caught.
 *
 * Slot tokens are stripped before comparing, because `{partner}` and
 * `{sibling}` in the same sentence is the same sentence.
 */

const DEFAULT_THRESHOLD = 0.55;

/** Lower case, tokens and punctuation gone, one space between words. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/\{[a-z0-9]+\}/gi, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Word trigrams; falls back to words for very short text. */
export function shingles(text: string): Set<string> {
  const words = normalize(text).split(' ').filter(Boolean);
  if (words.length < 3) return new Set(words);
  const out = new Set<string>();
  for (let i = 0; i + 2 < words.length; i++) out.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  return out;
}

/** 0..1 overlap of two texts (intersection over the smaller side). */
export function similarity(a: string, b: string): number {
  const A = shingles(a);
  const B = shingles(b);
  if (A.size === 0 || B.size === 0) return 0;
  let hits = 0;
  for (const s of A) if (B.has(s)) hits += 1;
  return hits / Math.min(A.size, B.size);
}

/** The body text of an event, as one string, for comparison. */
export function bodyOf(event: GameEvent): string {
  return eventText(event)
    .filter((t) => t.where === 'description' || t.where.endsWith('.description'))
    .map((t) => t.text)
    .join(' ');
}

export function findDuplicates(pathOrName: string, threshold = DEFAULT_THRESHOLD): Finding[] {
  return findDuplicatesIn(loadBatch(pathOrName), threshold);
}

/** The same check on an already-loaded batch (used by the tests). */
export function findDuplicatesIn(batch: ContentBatch, threshold = DEFAULT_THRESHOLD): Finding[] {
  const findings: Finding[] = [];

  const existing = ALL_EVENTS.map((e) => ({ id: e.id, body: bodyOf(e) }));

  batch.events.forEach((event, i) => {
    const body = bodyOf(event);
    if (!body) return;

    let worst = { id: '', score: 0 };
    for (const other of existing) {
      if (other.id === event.id) continue;
      const score = similarity(body, other.body);
      if (score > worst.score) worst = { id: other.id, score };
    }
    if (worst.score >= threshold) {
      findings.push({
        where: event.id,
        level: worst.score >= 0.8 ? 'error' : 'warn',
        message: `${Math.round(worst.score * 100)}% like the existing "${worst.id}" — the player has read this already`,
      });
    }

    // Inside the batch, too: five new events that are one event five times.
    for (let j = i + 1; j < batch.events.length; j++) {
      const score = similarity(body, bodyOf(batch.events[j]));
      if (score >= threshold) {
        findings.push({
          where: event.id,
          level: score >= 0.8 ? 'error' : 'warn',
          message: `${Math.round(score * 100)}% like "${batch.events[j].id}" in this same batch`,
        });
      }
    }

    // A variant that is the base text again is not a variant.
    for (const [vi, variant] of (event.variants ?? []).entries()) {
      const score = similarity(event.description, variant.description);
      if (score >= 0.7) {
        findings.push({
          where: `${event.id} variant[${vi}]`,
          level: 'warn',
          message: `${Math.round(score * 100)}% like the base description — a repeat would still read the same`,
        });
      }
    }
  });

  return findings;
}

if (process.argv[1]?.includes('dupes')) {
  const target = process.argv[2];
  if (!target) {
    console.error('usage: node --import tsx scripts/content/dupes.ts <batch-name|path> [--threshold 0.55]');
    process.exit(2);
  }
  const ti = process.argv.indexOf('--threshold');
  const threshold = ti >= 0 ? Number(process.argv[ti + 1]) : DEFAULT_THRESHOLD;
  const findings = findDuplicates(target, threshold);
  printFindings(`Duplicates (threshold ${threshold}): ${target}`, findings);
  if (findings.some((f) => f.level === 'error')) process.exitCode = 1;
}
