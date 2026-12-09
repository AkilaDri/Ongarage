/**
 * The design scale, switched on per app. Only the app that calls `setDesignScale` (today the owner app) gets it: every other app keeps the values it has
 * (a shared component is the same file in all four apps, so the scale is a switch, not an edit of its numbers).
 *
 * Radii (step 1): 8, 12, 16, 22, 26 and the pill; a small shape (2 to 6) stays; a circle or pill keeps half its height.
 */
export type DesignScale = { radii?: boolean };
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

/** A radius written inline (outside `themedStyles`): snapped when the app switched the scale on, the number itself otherwise. */
export const rad = (r: number): number => (on.radii ? snapRadius(r) : r);

const RADIUS_KEYS = ['borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'];

/** The scale applied to a style sheet (called by `themedStyles` after its other passes). A circle or a pill (the radius reaches half the style's height or width) is left alone. */
export const applyDesignScale = <T extends object>(sheet: T): T => {
  if (!on.radii) return sheet;
  const out: Record<string, unknown> = {};
  for (const [name, style] of Object.entries(sheet)) {
    if (!style || typeof style !== 'object' || Array.isArray(style)) {
      out[name] = style;
      continue;
    }
    const st = { ...(style as Record<string, unknown>) };
    const h = typeof st.height === 'number' ? st.height : typeof st.minHeight === 'number' ? st.minHeight : 0;
    const w = typeof st.width === 'number' ? st.width : 0;
    for (const k of RADIUS_KEYS) {
      const r = st[k];
      if (typeof r !== 'number') continue;
      const round = (h && r >= h / 2 - 1) || (w && r >= w / 2 - 1);
      if (!round) st[k] = snapRadius(r);
    }
    out[name] = st;
  }
  return out as T;
};
