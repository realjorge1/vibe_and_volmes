import type { UnlockRule } from '../../types/character';

export interface CosmeticUnlockContext {
  level: number;
  achievement?: ReadonlySet<string>;
  milestone?: ReadonlySet<string>;
  career?: ReadonlySet<string>;
  meta?: ReadonlySet<string>;
  premium?: ReadonlySet<string>;
}

export function isCosmeticUnlocked(rule: UnlockRule, context: CosmeticUnlockContext): boolean {
  switch (rule.kind) {
    case 'starter': return true;
    case 'level': return context.level >= rule.minimum;
    default: return context[rule.kind]?.has(rule.id) ?? false;
  }
}
