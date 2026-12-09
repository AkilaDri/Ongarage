/**
 * The design scale, switched on per app. Only the app that calls `setDesignScale` (today the owner app) gets it: every other app keeps the values it has
 * (a shared component is the same file in all four apps, so the scale is a switch, not an edit of its numbers).
 *
 * Spacing (step 2): padding, margin and gap on 4, 8, 12, 16, 20, 24, 32, 40, 48 (the nearest, ties up); 1 to 3 (hairlines, optical nudges), negative values and anything above 48 stay.
 * Type (step 3): font sizes 12, 13, 15, 17, 20, 24, each with its line height (18, 20, 22, 24, 28, 32; every pair is 1.4 or more, so Sinhala marks keep room); a style with no line height keeps none, and sizes above 26 (big numbers) stay.
 * Radii (step 1): 8, 12, 16, 22, 26 and the pill; a small shape (2 to 6) stays; a circle or pill keeps half its height.
 */
export type DesignScale = { radii?: boolean; spacing?: boolean; type?: boolean };
let on: DesignScale = {};
export const setDesignScale = (s: DesignScale) => {
  on = s;
};
export const designScale = () => on;

const RADII = [8, 12, 16, 22, 26];
/** The scale value nearest a radius (ties go up); 6 or less and 30 or more are left alone (small shapes, circles). */
export const snapRadius = (r: number): number => {
  if (r <= 6 || r >= 30) return r;
  let best = RADII[0];
  for (const s of RADII) if (Math.abs(s - r) < Math.abs(best - r) || (Math.abs(s - r) === Math.abs(best - r) && s > best)) best = s;
  return best;
};

const SPACES = [4, 8, 12, 16, 20, 24, 32, 40, 48];
/** The scale value nearest a space (ties go up); 3 or less, negative or above 48 are left alone. */
export const snapSpace = (v: number): number => {
  if (v <= 3 || v > 48) return v;
  let best = SPACES[0];
  for (const s of SPACES) if (Math.abs(s - v) < Math.abs(best - v) || (Math.abs(s - v) === Math.abs(best - v) && s > best)) best = s;
  return best;
};
/** A space written inline (outside `themedStyles`): snapped when the app switched the scale on. */
export const sp = (v: number): number => (on.spacing ? snapSpace(v) : v);

const SPACE_KEYS = ['padding', 'paddingHorizontal', 'paddingVertical', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'margin', 'marginHorizontal', 'marginVertical', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'gap', 'rowGap', 'columnGap'];
/** Styles that keep their own spacing (none now; the Bids price box was one until the owner let the scale try it, 2026-12-09). */
const KEEP_SPACING = new Set<string>();

const TYPES: [number, number][] = [[12, 18], [13, 20], [15, 22], [17, 24], [20, 28], [24, 32]];
/** The type scale step nearest a font size (ties go up). */
export const snapType = (size: number): [number, number] => {
  let best = TYPES[0];
  for (const t of TYPES) if (Math.abs(t[0] - size) < Math.abs(best[0] - size) || (Math.abs(t[0] - size) === Math.abs(best[0] - size) && t[0] > best[0])) best = t;
  return best;
};

/** A radius written inline (outside `themedStyles`): snapped when the app switched the scale on, the number itself otherwise. */
export const rad = (r: number): number => (on.radii ? snapRadius(r) : r);

const RADIUS_KEYS = ['borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'];

/** The scale applied to a style sheet (called by `themedStyles` after its other passes). A circle or a pill (the radius reaches half the style's height or width) is left alone. */
export const applyDesignScale = <T extends object>(sheet: T): T => {
  if (!on.radii && !on.spacing && !on.type) return sheet;
  const out: Record<string, unknown> = {};
  for (const [name, style] of Object.entries(sheet)) {
    if (!style || typeof style !== 'object' || Array.isArray(style)) {
      out[name] = style;
      continue;
    }
    const st = { ...(style as Record<string, unknown>) };
    const h = typeof st.height === 'number' ? st.height : typeof st.minHeight === 'number' ? st.minHeight : 0;
    const w = typeof st.width === 'number' ? st.width : 0;
    if (on.spacing && !KEEP_SPACING.has(name)) for (const k of SPACE_KEYS) if (typeof st[k] === 'number') st[k] = snapSpace(st[k] as number);
    if (on.type && typeof st.fontSize === 'number' && st.fontSize <= 26) {
      const [fs, lh] = snapType(st.fontSize);
      st.fontSize = fs;
      if (typeof st.lineHeight === 'number') st.lineHeight = lh;
    }
    if (on.radii) for (const k of RADIUS_KEYS) {
      const r = st[k];
      if (typeof r !== 'number') continue;
      const round = (h && r >= h / 2 - 1) || (w && r >= w / 2 - 1);
      if (!round) st[k] = snapRadius(r);
    }
    out[name] = st;
  }
  return out as T;
};
