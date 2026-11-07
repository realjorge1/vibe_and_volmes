import { listBatches, loadBatch, printFindings, type Finding } from './lib/batch';
import { validateBatch } from './validate';
import { findDuplicates } from './dupes';
import { toneFindings } from './tone';

/**
 * ONE COMMAND FOR A BATCH: schema + economy, duplicates, tone.
 *
 *   node --import tsx scripts/content/check.ts <batch>      # one batch
 *   node --import tsx scripts/content/check.ts --all        # every pending batch
 *
 * Exits non-zero if anything is an error, so it can gate a promote. No model
 * is called and no key is read: these tools only read text that is already in
 * the repo.
 */

function checkOne(target: string): { findings: Finding[]; ok: boolean } {
  const batch = loadBatch(target);
  console.log(`\n# ${batch.name} (${batch.events.length} events, pool "${batch.pool}", ${batch.review})`);
  console.log(`  by ${batch.authoredBy}${batch.notes ? ` — ${batch.notes}` : ''}`);

  const schema = validateBatch(target);
  printFindings('Schema and economy', schema);
  const dupes = findDuplicates(target);
  printFindings('Duplicates', dupes);
  const tone = toneFindings(target);
  printFindings('Tone', tone);

  const findings = [...schema, ...dupes, ...tone];
  const errors = findings.filter((f) => f.level === 'error').length;
  const warns = findings.filter((f) => f.level === 'warn').length;
  console.log(`\n→ ${batch.name}: ${errors} error(s), ${warns} warning(s) — ${errors === 0 ? 'READY FOR REVIEW' : 'NOT READY'}`);
  if (batch.review === 'UNREVIEWED') {
    console.log('  (still UNREVIEWED: a person has to read it before promote.ts will touch it)');
  }
  return { findings, ok: errors === 0 };
}

const target = process.argv[2];
if (!target) {
  console.error('usage: node --import tsx scripts/content/check.ts <batch-name|path|--all>');
  process.exit(2);
}

const targets = target === '--all' ? listBatches() : [target];
if (targets.length === 0) {
  console.log('no batches in scripts/content/batches/');
  process.exit(0);
}

let allOk = true;
for (const t of targets) {
  const { ok } = checkOne(t);
  allOk = allOk && ok;
}
if (!allOk) process.exitCode = 1;
