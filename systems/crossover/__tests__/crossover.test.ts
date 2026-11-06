import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Person } from '../../../types/people';
import { BRANDS, ROLE_TIERS } from '../../../data/crossover/crossover';
import { STAFF_ROLES } from '../../../data/team/staff';
import { brandFee, credGain, offerChance, pickOffer, reviewOf, reviewScore, roleFee, type OfferContext } from '../crossoverEngine';
import { candidatesFor, hireableRoles, riskMultFor, salaryFor, teamEffects } from '../../team/teamEngine';

function seq(...values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

const CTX: OfferContext = {
  week: 40,
  fans: 3_000_000,
  fameLevel: 6,
  reputation: 60,
  actingCred: 0,
  activeBrandIds: [],
  burnedBrandIds: [],
  filming: false,
  pendingKinds: [],
  feeMult: 1,
};

// ─── Crossover ────────────────────────────────────────────────────────────────

test('nobody calls an unknown; the phone rings more as fame grows', () => {
  assert.equal(offerChance(3), 0);
  assert.ok(offerChance(8) > offerChance(5));
  assert.ok(offerChance(9) < 0.15, 'a famous career sees offers, not one a month');
});

test('fees grow with fans and stop at the brand’s cap', () => {
  const b = BRANDS[0];
  assert.ok(brandFee(b, 5_000_000) > brandFee(b, 50_000));
  assert.ok(brandFee(b, 1e12) <= b.cap);
  assert.ok(brandFee(b, 1_000_000, 1.4) > brandFee(b, 1_000_000), 'an agent gets more');
  const lead = ROLE_TIERS.find((t) => t.tier === 'lead')!;
  assert.ok(roleFee(lead, 50_000_000) <= lead.cap);
});

test('pickOffer: brands fit the fame, no repeats with a brand already signed or burned', () => {
  for (let i = 0; i < 30; i++) {
    const o = pickOffer({ ...CTX, activeBrandIds: ['stride'], burnedBrandIds: ['fizzle'] }, seq(0.1, i / 30, 0.5));
    if (o?.kind === 'brand') {
      const b = BRANDS.find((x) => x.id === o.brandId)!;
      assert.ok(b.minFame <= CTX.fameLevel);
      assert.notEqual(o.brandId, 'stride');
      assert.notEqual(o.brandId, 'fizzle');
    }
  }
  assert.equal(pickOffer({ ...CTX, fameLevel: 3 }), null);
});

test('roles: lead roles need credibility; no role offer while filming', () => {
  for (let i = 0; i < 20; i++) {
    const o = pickOffer({ ...CTX, fameLevel: 9, actingCred: 0 }, seq(0.9, i / 20));
    if (o?.kind === 'role') assert.notEqual(o.tier, 'lead');
  }
  const filming = pickOffer({ ...CTX, filming: true, pendingKinds: ['brand'] }, seq(0.9));
  assert.equal(filming, null);
});

test('reviews: charisma and credibility help; panned roles cost credibility', () => {
  const good = reviewScore({ charisma: 90, creativity: 80, discipline: 70 }, 80, 'supporting', () => 0.5);
  const bad = reviewScore({ charisma: 20, creativity: 20, discipline: 20 }, 0, 'lead', () => 0.5);
  assert.equal(reviewOf(good), 'acclaimed');
  assert.equal(reviewOf(bad), 'panned');
  assert.ok(credGain('lead', 'acclaimed') > credGain('cameo', 'acclaimed'));
  assert.ok(credGain('lead', 'panned') < 0);
});

// ─── The team ─────────────────────────────────────────────────────────────────

function staff(role: Person['role'], skill: number): Person {
  return { id: role, name: role, role, title: `your ${role}`, affinity: 20, traits: ['staff'], sinceWeek: 1, lastSeenWeek: 1, salary: 1000, skill, temperament: 'steady' };
}

test('team: hireable by fame, priced by kind, two different candidates', () => {
  assert.deepEqual(hireableRoles(3), []);
  assert.ok(hireableRoles(9).length === STAFF_ROLES.length);
  assert.ok(salaryFor('publicist', 1_000_000, 'shark') > salaryFor('publicist', 1_000_000, 'flake'));
  const c = candidatesFor('agent', 2_000_000, seq(0.1, 0.7, 0.3, 0.9, 0.5));
  assert.equal(c.length, 2);
  assert.notEqual(c[0].temperament, c[1].temperament);
});

test('team effects: a publicist makes every push safer, a stylist the looks-driven ones', () => {
  const none = teamEffects([]);
  assert.equal(riskMultFor('toktalk-push', none), 1);
  const fx = teamEffects([staff('publicist', 80), staff('stylist', 80), staff('agent', 80)]);
  assert.ok(riskMultFor('toktalk-push', fx) < 1);
  assert.ok(riskMultFor('magazine-cover', fx) < riskMultFor('toktalk-push', fx), 'the stylist helps the cover');
  assert.ok(fx.offerMult > 1 && fx.feeMult > 1 && fx.commission > 0);
  assert.equal(fx.payroll, 3000);
});
