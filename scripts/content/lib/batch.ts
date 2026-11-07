import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { GameEvent } from '../../../types/events';

/**
 * A pending content batch: events written offline, waiting to be reviewed.
 *
 * A batch is JSON in `scripts/content/batches/` and the GAME NEVER LOADS IT.
 * Nothing in `data/` imports from here, so an unreviewed batch cannot reach a
 * player by accident — the only way in is `promote.ts`, which refuses
 * anything that is not marked APPROVED.
 *
 * No script in this folder calls a model or reads an API key. The tools check
 * text; writing it is a person's job (or a model's, outside this repo, with
 * the result pasted in as a batch and then checked here).
 */

export type ReviewState = 'UNREVIEWED' | 'APPROVED' | 'REJECTED';

export interface ContentBatch {
  /** File-safe name; becomes the module name on promote. */
  name: string;
  /** Which pool these belong to ("asset", "arc", …), for the report. */
  pool: string;
  review: ReviewState;
  /** Who wrote it, so a reviewer knows what they are reading. */
  authoredBy: string;
  /** Why this batch exists (which gap it fills). */
  notes?: string;
  events: GameEvent[];
}

export const BATCH_DIR = join(process.cwd(), 'scripts/content/batches');

export function batchPath(nameOrPath: string): string {
  if (nameOrPath.endsWith('.json')) return nameOrPath;
  return join(BATCH_DIR, `${nameOrPath}.json`);
}

export function listBatches(): string[] {
  if (!existsSync(BATCH_DIR)) return [];
  return readdirSync(BATCH_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => join(BATCH_DIR, f));
}

export function loadBatch(pathOrName: string): ContentBatch {
  const path = batchPath(pathOrName);
  const raw = readFileSync(path, 'utf8');
  const parsed = JSON.parse(raw) as Partial<ContentBatch>;
  if (!parsed || typeof parsed !== 'object') throw new Error(`${path}: not an object`);
  if (!parsed.name) throw new Error(`${path}: missing "name"`);
  if (!Array.isArray(parsed.events)) throw new Error(`${path}: missing "events"`);
  if (parsed.review !== 'UNREVIEWED' && parsed.review !== 'APPROVED' && parsed.review !== 'REJECTED') {
    throw new Error(`${path}: "review" must be UNREVIEWED, APPROVED or REJECTED`);
  }
  return {
    name: parsed.name,
    pool: parsed.pool ?? 'unsorted',
    review: parsed.review,
    authoredBy: parsed.authoredBy ?? 'unknown',
    notes: parsed.notes,
    events: parsed.events,
  };
}

/** One problem found by one of the tools. */
export interface Finding {
  /** The event it is about, or the batch itself. */
  where: string;
  level: 'error' | 'warn';
  message: string;
}

export function printFindings(title: string, findings: Finding[]): void {
  const errors = findings.filter((f) => f.level === 'error');
  const warns = findings.filter((f) => f.level === 'warn');
  console.log(`\n## ${title}: ${errors.length} error(s), ${warns.length} warning(s)`);
  for (const f of findings) {
    console.log(`${f.level === 'error' ? 'ERROR' : ' WARN'}  ${f.where}: ${f.message}`);
  }
  if (findings.length === 0) console.log('  clean');
}

/** Every string a player can read on an event. */
export function eventText(event: GameEvent): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const push = (where: string, text: string | undefined) => {
    if (typeof text === 'string' && text.length > 0) out.push({ where, text });
  };
  push('title', event.title);
  push('description', event.description);
  (event.variants ?? []).forEach((v, i) => {
    push(`variant[${i}].title`, v.title);
    push(`variant[${i}].description`, v.description);
  });
  event.choices?.forEach((c, i) => {
    push(`choice[${i}].text`, c.text);
    push(`choice[${i}].flavorText`, c.consequences?.flavorText);
    push(`choice[${i}].historyRecord.summary`, c.consequences?.historyRecord?.summary);
    push(`choice[${i}].plantSeed.note`, c.consequences?.plantSeed?.note);
    push(`choice[${i}].moment.headline`, c.consequences?.moment?.headline);
  });
  return out;
}
