import { writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { GameEvent } from '../../types/events';
import { loadBatch } from './lib/batch';
import { validateBatch } from './validate';
import { findDuplicates } from './dupes';
import { toneFindings } from './tone';

/**
 * APPROVED BATCH → A TS DATA MODULE.
 *
 *   node --import tsx scripts/content/promote.ts <batch>
 *
 * The only path from the review queue into the game, and it refuses:
 *   - a batch not marked "review": "APPROVED" (a person has to read it);
 *   - a batch with any error from check.ts (schema, economy, dupes, tone);
 *   - overwriting an existing data module.
 *
 * It writes `data/events/<name>Events.ts` and then prints the two lines the
 * owner adds to `data/events/index.ts` by hand. That last step is deliberate:
 * wiring new content into the game is a diff somebody reviews, not something
 * a script does while nobody is looking.
 */

function constName(name: string): string {
  return `${name.replace(/[^a-z0-9]+/gi, '_').replace(/_+/g, '_').toUpperCase()}_EVENTS`;
}

function moduleName(name: string): string {
  const camel = name.replace(/[^a-z0-9]+(.)/gi, (_m, c: string) => c.toUpperCase());
  return `${camel}Events`;
}

/** JSON with single quotes and trailing commas, i.e. what the repo looks like. */
function render(events: GameEvent[]): string {
  const json = JSON.stringify(events, null, 2);
  return json
    .replace(/^\[/, '')
    .replace(/\]$/, '')
    .split('\n')
    .map((l) => (l.startsWith('  ') ? l.slice(2) : l))
    .join('\n')
    .trim();
}

const target = process.argv[2];
if (!target) {
  console.error('usage: node --import tsx scripts/content/promote.ts <batch-name|path>');
  process.exit(2);
}

const batch = loadBatch(target);

if (batch.review !== 'APPROVED') {
  console.error(
    `refusing to promote "${batch.name}": review is ${batch.review}.\n` +
      'A person reads the batch and sets "review": "APPROVED" before it can ship.'
  );
  process.exit(1);
}

const findings = [...validateBatch(target), ...findDuplicates(target), ...toneFindings(target)];
const errors = findings.filter((f) => f.level === 'error');
if (errors.length > 0) {
  console.error(`refusing to promote "${batch.name}": ${errors.length} error(s) from check.ts:`);
  for (const f of errors) console.error(`  ${f.where}: ${f.message}`);
  process.exit(1);
}

const file = join(process.cwd(), 'data/events', `${moduleName(batch.name)}.ts`);
if (existsSync(file)) {
  console.error(`refusing to overwrite ${file}. Rename the batch, or merge by hand.`);
  process.exit(1);
}

const CONST = constName(batch.name);
const header = [
  "import type { GameEvent } from '../../types/events';",
  '',
  '/**',
  ` * ${batch.pool} events, promoted from the review queue`,
  ` * (scripts/content/batches/${batch.name}.json).`,
  ` * Written by: ${batch.authoredBy}.`,
  batch.notes ? ` * ${batch.notes}` : null,
  ' *',
  ' * Content only — no logic. Edit the text here; the batch file is history.',
  ' */',
  `export const ${CONST}: GameEvent[] = [`,
]
  .filter((l): l is string => l !== null)
  .join('\n');

writeFileSync(file, `${header}\n${render(batch.events)}\n];\n`, 'utf8');

console.log(`wrote ${file} (${batch.events.length} events)`);
console.log('\nAdd these two lines to data/events/index.ts:');
console.log(`  import { ${CONST} } from './${moduleName(batch.name)}';`);
console.log(`  ...${CONST},            // inside RAW_EVENTS`);
console.log('\nThen: npx tsc --noEmit && npm test, and re-run the playtest bot to see the new pool.');
