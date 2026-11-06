import type { LuxuryItem, StatusTier } from '../../types/status';
import { COLORS } from '../../constants/theme';

/**
 * The flex catalog. Data-driven — append a row and it shows up in the
 * store, gated by career level, priced for the income curve. Costs ramp
 * hard so luxury is a long-tail money sink that signals status, not a
 * quick stat buy. `upkeep` is charged every week the item is owned
 * (systems/life/assetTick.ts); one-off experiences cost nothing after.
 */
export const LUXURY_CATALOG: LuxuryItem[] = [
  // ── Fashion: the wardrobe ────────────────────────────────────────────
  // Every outfit owned lifts the artist's style (systems/look/style), which
  // decides best- or worst-dressed talk and what the posts say they wore.
  // Cosmetic and story only: clothes cost money and never pay any back.
  { id: 'thrift-fit', name: 'Thrifted Vintage Fit', category: 'fashion', cost: 90, statusValue: 1, levelReq: 1, tone: 'tasteful', upkeep: 0, flexLine: 'thrift store found a star today 🧵', wardrobe: { style: 2, piece: 'a thrifted vintage fit', vibes: ['grunge', 'retro'] } },
  { id: 'streetwear-drop', name: 'Limited Streetwear Drop', category: 'fashion', cost: 420, statusValue: 2, levelReq: 1, tone: 'flashy', upkeep: 0, flexLine: 'waited in line six hours for this. worth it.', wardrobe: { style: 3, piece: 'a limited streetwear drop', vibes: ['sport', 'y2k', 'minimal'] } },
  { id: 'leather-jacket', name: 'Vintage Leather Jacket', category: 'fashion', cost: 650, statusValue: 3, levelReq: 2, tone: 'tasteful', upkeep: 0, flexLine: 'this jacket has been on more stages than me. so far.', wardrobe: { style: 3, piece: 'a worn-in vintage leather jacket', vibes: ['grunge', 'noir', 'western'] } },
  { id: 'stage-two-piece', name: 'Custom Stage Two-Piece', category: 'fashion', cost: 2_400, statusValue: 5, levelReq: 3, tone: 'flashy', upkeep: 0, flexLine: 'had it made for the stage. the stage deserved it.', wardrobe: { style: 4, piece: 'a custom stage two-piece', vibes: ['futurist', 'y2k', 'luxe'], risk: 0.3 } },
  { id: 'courtside-tracksuit', name: 'Courtside Luxe Tracksuit', category: 'fashion', cost: 3_800, statusValue: 6, levelReq: 3, tone: 'flashy', upkeep: 0, flexLine: 'courtside energy, studio hours.', wardrobe: { style: 4, piece: 'a courtside luxe tracksuit', vibes: ['sport', 'y2k'] } },
  { id: 'western-set', name: 'Rhinestone Western Set', category: 'fashion', cost: 6_500, statusValue: 9, levelReq: 5, tone: 'flashy', upkeep: 0, flexLine: 'yeehaw is a state of mind 🤠', wardrobe: { style: 5, piece: 'a rhinestone western set and boots', vibes: ['western', 'retro'], risk: 0.35 } },
  { id: 'minimal-capsule', name: 'Minimalist Tailoring Capsule', category: 'fashion', cost: 7_500, statusValue: 9, levelReq: 5, tone: 'tasteful', upkeep: 0, flexLine: 'less, but better.', wardrobe: { style: 5, piece: 'a clean minimalist tailored look', vibes: ['minimal', 'noir'] } },
  { id: 'archive-lace', name: 'Archive Gothic Lace Look', category: 'fashion', cost: 9_000, statusValue: 11, levelReq: 6, tone: 'tasteful', upkeep: 0, flexLine: 'found it in an archive. it found me back.', wardrobe: { style: 5, piece: { woman: 'an archive black lace gown', man: 'an archive black lace suit' }, vibes: ['gothic', 'noir'], carpet: true, risk: 0.4 } },
  { id: 'designer-fit', name: 'Designer Runway Fit', category: 'fashion', cost: 12_000, statusValue: 14, levelReq: 4, tone: 'flashy', upkeep: 0, flexLine: 'new fit different. they not ready 🧵', wardrobe: { style: 6, piece: 'a runway look straight off the show', vibes: ['luxe', 'minimal', 'futurist'] } },
  { id: 'chrome-look', name: 'Liquid Chrome Look', category: 'fashion', cost: 15_000, statusValue: 16, levelReq: 7, tone: 'flashy', upkeep: 0, flexLine: 'came from the future to drop this.', wardrobe: { style: 6, piece: 'a liquid chrome look', vibes: ['futurist', 'y2k'], carpet: true, risk: 0.6 } },
  { id: 'red-carpet-custom', name: 'Custom Red Carpet Look', category: 'fashion', cost: 28_000, statusValue: 22, levelReq: 8, tone: 'tasteful', upkeep: 0, flexLine: 'fittings for three weeks. worth every pin.', wardrobe: { style: 7, piece: { woman: 'a custom red carpet gown', man: 'a custom tailored tuxedo' }, vibes: ['luxe', 'noir', 'minimal'], carpet: true, risk: 0.15 } },
  { id: 'stylist-team', name: 'Personal Styling Team', category: 'fashion', cost: 60_000, statusValue: 30, levelReq: 9, tone: 'tasteful', upkeep: 600, flexLine: 'shoutout the team. presentation is everything.', wardrobe: { style: 0, piece: 'a look from the styling team', vibes: [], stylist: true } },
  { id: 'velvet-couture', name: 'Velvet Couture Set', category: 'fashion', cost: 45_000, statusValue: 30, levelReq: 10, tone: 'tasteful', upkeep: 0, flexLine: 'velvet. obviously.', wardrobe: { style: 8, piece: { woman: 'a velvet couture gown', man: 'a velvet couture tuxedo' }, vibes: ['luxe', 'retro', 'gothic'], carpet: true, risk: 0.2 } },
  { id: 'couture-wardrobe', name: 'Full Couture Wardrobe', category: 'fashion', cost: 140_000, statusValue: 55, levelReq: 12, tone: 'iconic', upkeep: 150, flexLine: 'archive only from here on out.', wardrobe: { style: 9, piece: 'head-to-toe couture', vibes: ['luxe', 'minimal', 'noir', 'gothic', 'futurist'], carpet: true, risk: 0.2 } },
  { id: 'gala-one-of-one', name: 'One-of-One Gala Look', category: 'fashion', cost: 250_000, statusValue: 70, levelReq: 15, tone: 'iconic', upkeep: 0, flexLine: 'they built it on me. there is no second one.', wardrobe: { style: 10, piece: 'a one-of-one couture gala look', vibes: ['luxe', 'futurist', 'gothic'], carpet: true, risk: 0.5 } },

  // ── Jewelry ──────────────────────────────────────────────────────────
  { id: 'iced-chain', name: 'Iced-Out Chain', category: 'jewelry', cost: 45_000, statusValue: 28, levelReq: 6, tone: 'flashy', upkeep: 100, flexLine: 'chain heavier than the doubters 💎' },
  { id: 'grill-set', name: 'Custom Diamond Grill', category: 'jewelry', cost: 30_000, statusValue: 20, levelReq: 6, tone: 'flashy', upkeep: 0, flexLine: 'smile worth more than the advance.' },
  { id: 'one-of-one-piece', name: 'One-of-One Jeweler Piece', category: 'jewelry', cost: 500_000, statusValue: 90, levelReq: 18, tone: 'iconic', upkeep: 500, flexLine: 'there is exactly one of these on earth.' },

  // ── Watches ──────────────────────────────────────────────────────────
  { id: 'lux-watch', name: 'Luxury Swiss Watch', category: 'watch', cost: 85_000, statusValue: 34, levelReq: 8, tone: 'tasteful', upkeep: 100, flexLine: 'time is the only flex that matters ⌚' },
  { id: 'grail-watch', name: 'Grail Collector Watch', category: 'watch', cost: 650_000, statusValue: 95, levelReq: 20, tone: 'iconic', upkeep: 600, flexLine: 'waitlist was 6 years. I waited 0.' },

  // ── Cars ─────────────────────────────────────────────────────────────
  { id: 'first-whip', name: 'First Real Whip', category: 'car', cost: 70_000, statusValue: 26, levelReq: 5, tone: 'flashy', upkeep: 200, flexLine: 'remember the bus. never forget the bus. 🏎️' },
  { id: 'supercar', name: 'Italian Supercar', category: 'car', cost: 380_000, statusValue: 70, levelReq: 14, tone: 'flashy', upkeep: 900, flexLine: 'doors go up. opinions go down.' },
  { id: 'hypercar', name: 'Limited Hypercar', category: 'car', cost: 2_400_000, statusValue: 150, levelReq: 22, tone: 'iconic', upkeep: 2500, flexLine: 'only 30 made. one is mine.' },

  // ── Property ─────────────────────────────────────────────────────────
  { id: 'penthouse', name: 'City Penthouse', category: 'property', cost: 1_200_000, statusValue: 110, levelReq: 16, tone: 'tasteful', upkeep: 1500, flexLine: 'view costs more than the first deal did.' },
  { id: 'hills-mansion', name: 'Hills Mansion', category: 'property', cost: 6_500_000, statusValue: 220, levelReq: 22, tone: 'iconic', upkeep: 5000, flexLine: 'gate code longer than my first mixtape.' },
  { id: 'private-estate', name: 'Private Compound', category: 'property', cost: 22_000_000, statusValue: 400, levelReq: 26, tone: 'iconic', upkeep: 12000, flexLine: 'they need a flight plan to visit.' },

  // ── Jets / travel ────────────────────────────────────────────────────
  { id: 'jet-card', name: 'Private Jet Membership', category: 'jet', cost: 700_000, statusValue: 80, levelReq: 17, tone: 'flashy', upkeep: 1500, flexLine: 'commercial? I don’t know her. ✈️' },
  { id: 'own-jet', name: 'Own The Jet', category: 'jet', cost: 14_000_000, statusValue: 300, levelReq: 25, tone: 'iconic', upkeep: 15000, flexLine: 'tail number is my initials.' },

  // ── Parties / lifestyle ──────────────────────────────────────────────
  { id: 'yacht-week', name: 'Yacht Week', category: 'party', cost: 250_000, statusValue: 45, levelReq: 13, tone: 'flashy', upkeep: 0, flexLine: 'international waters, international numbers 🛥️' },
  { id: 'birthday-bash', name: 'Legendary Birthday Bash', category: 'party', cost: 900_000, statusValue: 85, levelReq: 18, tone: 'flashy', upkeep: 0, flexLine: 'the guest list WAS the headline.' },

  // ── Cosmetic / image ─────────────────────────────────────────────────
  { id: 'ink-sleeve', name: 'Custom Tattoo Sleeve', category: 'cosmetic', cost: 18_000, statusValue: 12, levelReq: 3, tone: 'tasteful', upkeep: 0, flexLine: 'every line is a chapter.' },
  { id: 'image-overhaul', name: 'Full Image Overhaul', category: 'cosmetic', cost: 120_000, statusValue: 40, levelReq: 11, tone: 'flashy', upkeep: 200, flexLine: 'new era, new face card. never declines.' },

  // ── Security ─────────────────────────────────────────────────────────
  { id: 'security-detail', name: 'Personal Security Detail', category: 'security', cost: 200_000, statusValue: 38, levelReq: 12, tone: 'tasteful', upkeep: 2000, flexLine: 'the love got dangerous. had to staff up.' },

  // ── Art ──────────────────────────────────────────────────────────────
  { id: 'blue-chip-art', name: 'Blue-Chip Art Collection', category: 'art', cost: 3_000_000, statusValue: 170, levelReq: 23, tone: 'iconic', upkeep: 1000, flexLine: 'the walls appreciate faster than the catalog.' },
];

export const STATUS_TIERS: StatusTier[] = [
  { min: 0,    label: 'Broke & Hungry', color: COLORS.textMuted },
  { min: 60,   label: 'Getting Money',  color: COLORS.accent },
  { min: 180,  label: 'Living Lavish',  color: COLORS.primary },
  { min: 420,  label: 'Certified Rich', color: COLORS.secondary },
  { min: 800,  label: 'Mogul Status',   color: COLORS.gold },
  { min: 1500, label: 'Untouchable Wealth', color: COLORS.gold },
];

export function statusTier(score: number): StatusTier {
  let t = STATUS_TIERS[0];
  for (const tier of STATUS_TIERS) if (score >= tier.min) t = tier;
  return t;
}

export function getLuxuryItem(id: string): LuxuryItem | undefined {
  return LUXURY_CATALOG.find((i) => i.id === id);
}
