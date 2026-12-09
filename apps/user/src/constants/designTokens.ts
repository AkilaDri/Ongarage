/**
 * The owner app's design scale (step 0 of the standardising work, 2026-12-09). New and touched styles take their numbers from here.
 * Owner app only: the garage, parts and technician apps and `packages/shared` have their own values until they are brought in.
 *
 * Radii (step 1): a small shape (a dot, a progress segment) stays 2 to 6; everything else is one of these. A circle or a pill keeps half its
 * height (or `RADIUS.pill`): never round a circle to a scale value.
 */
export const RADIUS = { sm: 8, md: 12, lg: 16, xl: 22, xxl: 26, pill: 999 } as const;

/** Spacing (step 2, applied at run time by the owner app switch): padding, margin and gap. The hairlines 1 to 3 stay as they are. */
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 40, giant: 48 } as const;

/** Type sizes (step 3, applied at run time by the owner app switch), each with the line height Sinhala needs. */
export const TYPE = {
  caption: { size: 12, line: 18 },
  small: { size: 13, line: 20 },
  body: { size: 15, line: 22 },
  large: { size: 17, line: 24 },
  title: { size: 20, line: 28 },
  display: { size: 24, line: 32 },
} as const;

/** The value a radius literal is brought to (step 1). Ties go up, for comfort. Returns the same number when it is already on the scale or too small or too large to be a shape. */
export const snapRadius = (r: number): number => {
  if (r <= 6 || r >= 30) return r;
  const scale = [8, 12, 16, 22, 26];
  let best = scale[0];
  for (const s of scale) if (Math.abs(s - r) < Math.abs(best - r) || (Math.abs(s - r) === Math.abs(best - r) && s > best)) best = s;
  return best;
};
