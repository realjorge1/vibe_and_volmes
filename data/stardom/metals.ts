/** The metal of a record award, light to dark, by certification level. */
export const PLAQUE_METAL: Record<string, readonly [string, string, string]> = {
  gold: ['#FFE9A8', '#E9B949', '#9C6F12'],
  platinum: ['#FFFFFF', '#C9CED8', '#7D8594'],
  diamond: ['#E9FBFF', '#8FDDF2', '#3A8FB0'],
};

export function metalFor(level: string): readonly [string, string, string] {
  return PLAQUE_METAL[level] ?? PLAQUE_METAL.gold;
}
