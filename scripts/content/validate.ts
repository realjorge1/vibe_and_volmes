import type { EventChoice, EventConsequence, GameEvent, TriggerType } from '../../types/events';
import { ALL_EVENTS } from '../../data/events';
import { eventText, loadBatch, printFindings, type Finding } from './lib/batch';

/**
 * SCHEMA AND ECONOMY CHECK for a pending batch.
 *
 *   node --import tsx scripts/content/validate.ts <batch>
 *
 * Shape first (so a batch cannot be promoted into something that will not
 * compile), then the one rule content can quietly break: the economy. The
 * game has ONE capped economy — every money source is bounded — so a new
 * event may not open an uncapped faucet into `player.money`.
 *
 * Run as part of `check.ts`. Exits non-zero on any error.
 */

/** Trigger names the engine understands, read off the type union at build time. */
const TRIGGER_TYPES: readonly TriggerType[] = [
  'stat_gte', 'stat_lte', 'fans_gte', 'fans_lte', 'week_gte', 'has_tag', 'lacks_tag',
  'has_released_track', 'random', 'always', 'has_contract', 'lacks_contract', 'on_tour',
  'controversy_active', 'no_controversy', 'career_phase', 'mental_gte', 'mental_lte',
  'rivalry_intensity_gte', 'era_is', 'genre_saturated', 'genre_ascendant', 'age_gte',
  'age_lte', 'life_stage', 'has_partner', 'has_child', 'child_age_gte', 'has_person',
  'lacks_person', 'person_affinity_lte', 'person_affinity_gte', 'owns_asset',
  'lacks_asset', 'home_is', 'money_lte', 'has_trait', 'lacks_trait', 'seed_ripe',
  'era_persona', 'comeback_active', 'year_week', 'career_year_gte', 'in_jail',
  'not_in_jail', 'case_pending', 'has_legend', 'owns_label', 'has_signee',
  'label_owns_masters',
];

const CATEGORIES = ['career', 'drama', 'social', 'personal', 'rivalry', 'opportunity'];

/**
 * ECONOMY CAPS. The largest money swing any single existing event choice
 * carries is $150K in and $120K out; a new event that pays more than the
 * biggest in the game is either a mistake or a design decision that needs a
 * person, not a script, to make.
 */
const MAX_MONEY_IN = 150_000;
const MAX_MONEY_OUT = 120_000;
/** A free, repeatable payout with no cost and no cooldown is a faucet. */
const FAUCET_FREE_MONEY = 2_000;
/** Fans a single choice may add outright. */
const MAX_FANS_IN = 250_000;
/** A stat is 0..100; a single choice should not move one by more than this. */
const MAX_STAT_DELTA = 25;
/** Longest a title / body / choice may be before it stops being readable. */
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 420;
const MAX_CHOICE = 120;

function cost(c: EventConsequence): number {
  const money = c.moneyDelta ?? 0;
  const stats = (c.statChanges ?? []).reduce((s, x) => s + Math.min(0, x.delta), 0);
  return (money < 0 ? -money : 0) + -stats;
}

export function validateEvent(event: GameEvent, knownIds: Set<string>): Finding[] {
  const out: Finding[] = [];
  const at = (where: string, message: string, level: Finding['level'] = 'error') =>
    out.push({ where: `${event.id ?? '(no id)'} ${where}`, level, message });

  // ─── Shape ───
  if (!event.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(event.id)) {
    at('id', 'must be lowercase kebab-case');
  } else if (knownIds.has(event.id)) {
    at('id', 'already exists in the game');
  }
  if (!CATEGORIES.includes(event.category)) at('category', `must be one of ${CATEGORIES.join(', ')}`);
  if (typeof event.weight !== 'number' || event.weight <= 0 || event.weight > 30) {
    at('weight', 'must be a number in 1..30 (the heaviest existing event is 30)');
  }
  if (!Array.isArray(event.tags)) at('tags', 'must be an array (use [] when there are none)');
  if (!Array.isArray(event.triggers)) {
    at('triggers', 'must be an array');
  } else {
    for (const t of event.triggers) {
      if (!TRIGGER_TYPES.includes(t.type)) at('triggers', `unknown trigger type "${t.type}"`);
    }
  }
  if (event.cooldown !== undefined && (event.cooldown < 0 || event.cooldown > 520)) {
    at('cooldown', 'must be 0..520 weeks');
  }
  if (!Array.isArray(event.choices) || event.choices.length === 0) {
    at('choices', 'needs at least one choice');
    return out;
  }
  if (event.choices.length > 5) at('choices', 'more than five choices does not fit the card', 'warn');

  const choiceIds = new Set<string>();
  event.choices.forEach((c: EventChoice, i) => {
    const w = `choice[${i}]`;
    if (!c.id || !/^[a-z0-9-]+$/.test(c.id)) at(w, 'id must be lowercase kebab-case');
    if (choiceIds.has(c.id)) at(w, `duplicate choice id "${c.id}"`);
    choiceIds.add(c.id);
    if (!c.text) at(w, 'needs text');
    if (!c.consequences) {
      at(w, 'needs consequences');
      return;
    }
    if (!c.consequences.flavorText) at(w, 'needs consequences.flavorText (the outcome line)');

    // ─── Economy ───
    const money = c.consequences.moneyDelta ?? 0;
    if (money > MAX_MONEY_IN) at(w, `moneyDelta ${money} is above the cap of ${MAX_MONEY_IN}`);
    if (money < -MAX_MONEY_OUT) at(w, `moneyDelta ${money} is below the floor of -${MAX_MONEY_OUT}`);
    if (money > FAUCET_FREE_MONEY && cost(c.consequences) === 0 && (event.cooldown ?? 0) === 0) {
      at(
        w,
        `pays ${money} with no cost and no cooldown — that is an uncapped faucet. ` +
          'Give the event a cooldown, or the choice a cost (money, energy or a stat).'
      );
    }
    const fans = c.consequences.fansDelta ?? 0;
    if (fans > MAX_FANS_IN) at(w, `fansDelta ${fans} is above the cap of ${MAX_FANS_IN}`);
    for (const s of c.consequences.statChanges ?? []) {
      if (Math.abs(s.delta) > MAX_STAT_DELTA) {
        at(w, `statChanges ${s.stat} ${s.delta} moves a 0..100 stat by more than ${MAX_STAT_DELTA}`);
      }
    }
    if (c.consequences.triggerEventId && !knownIds.has(c.consequences.triggerEventId)) {
      at(w, `triggerEventId "${c.consequences.triggerEventId}" is not an event in the game`, 'warn');
    }
  });

  // Every choice paying out and none costing anything is a faucet too.
  const total = event.choices.reduce((s, c) => s + (c.consequences?.moneyDelta ?? 0), 0);
  if (total > MAX_MONEY_IN) {
    at('choices', `every path pays (${total} in total): at least one choice should cost something`);
  }

  // ─── Readability ───
  for (const { where, text } of eventText(event)) {
    const max = where.includes('title') ? MAX_TITLE : where.includes('choice[') && where.endsWith('.text') ? MAX_CHOICE : MAX_DESCRIPTION;
    if (text.length > max) at(where, `${text.length} characters is over the ${max} the UI reads well at`, 'warn');
  }
  return out;
}

export function validateBatch(pathOrName: string): Finding[] {
  const batch = loadBatch(pathOrName);
  const knownIds = new Set(ALL_EVENTS.map((e) => e.id));
  const findings: Finding[] = [];
  const seen = new Set<string>();
  for (const event of batch.events) {
    if (seen.has(event.id)) findings.push({ where: event.id, level: 'error', message: 'duplicate id inside this batch' });
    seen.add(event.id);
    findings.push(...validateEvent(event, knownIds));
  }
  if (batch.events.length === 0) {
    findings.push({ where: batch.name, level: 'error', message: 'the batch is empty' });
  }
  return findings;
}

if (process.argv[1]?.includes('validate')) {
  const target = process.argv[2];
  if (!target) {
    console.error('usage: node --import tsx scripts/content/validate.ts <batch-name|path>');
    process.exit(2);
  }
  const findings = validateBatch(target);
  printFindings(`Schema and economy: ${target}`, findings);
  if (findings.some((f) => f.level === 'error')) process.exitCode = 1;
}
