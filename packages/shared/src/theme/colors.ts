import { fontWeightOf } from './fonts';
import { applyDesignScale } from './designScale';
export type ThemeMode = 'dark' | 'light';

const dark = {
  // Background
  bgBody: '#07090e',
  bgCard: '#0f172a',
  bgCardHover: '#1e293b',
  bgDark: '#030712',
  sheetBg: '#07090e',
  mapBg: '#0b1120',
  barBg: 'rgba(7, 9, 14, 0.96)',
  cardGlass: 'rgba(15, 23, 42, 0.92)',
  overlay: 'rgba(3, 7, 18, 0.82)',
  glassBg: 'rgba(30, 41, 59, 0.5)',
  glassBorder: 'rgba(255, 255, 255, 0.25)',
  subtleFill: 'rgba(255, 255, 255, 0.05)',
  subtleBorder: 'rgba(255, 255, 255, 0.15)',

  // Text
  textMain: '#f8fafc',
  textSoft: '#cbd5e1',
  textMuted: '#94a3b8',

  // Primary Colors
  primary: '#38bdf8',
  primaryLight: '#0ea5e9',

  // Status Colors
  success: '#10b981',
  successText: '#34d399',
  warning: '#f59e0b',
  error: '#ef4444',
  errorText: '#f87171',
  red: '#dc2626',

  // Borders
  borderColor: 'rgba(255, 255, 255, 0.08)',
};

export type Palette = typeof dark;

const light: Palette = {
  bgBody: '#f0f0f0',
  bgCard: '#ffffff',
  bgCardHover: '#e2e8f0',
  bgDark: '#eef2f7',
  sheetBg: '#f0f0f0',
  mapBg: '#dbe4ee',
  barBg: 'rgba(255, 255, 255, 0.97)',
  cardGlass: 'rgba(255, 255, 255, 0.95)',
  overlay: 'rgba(15, 23, 42, 0.45)',
  glassBg: 'rgba(255, 255, 255, 0.75)',
  glassBorder: 'rgba(15, 23, 42, 0.12)',
  subtleFill: 'rgba(15, 23, 42, 0.04)',
  subtleBorder: 'rgba(15, 23, 42, 0.14)',

  textMain: '#0f172a',
  textSoft: '#334155',
  textMuted: '#64748b',

  primary: '#0284c7',
  primaryLight: '#0ea5e9',

  success: '#059669',
  successText: '#047857',
  warning: '#d97706',
  error: '#dc2626',
  errorText: '#dc2626',
  red: '#dc2626',

  borderColor: 'rgba(15, 23, 42, 0.1)',
};

const PALETTES: Record<ThemeMode, Palette> = { dark, light };

let current: ThemeMode = 'light';

export const getThemeMode = () => current;

// Called by ThemeProvider before it re-renders the tree, so every Colors read and
// every themedStyles() lookup during that render already sees the new palette.
export const setThemeMode = (mode: ThemeMode) => {
  current = mode;
};

// An app may recolour a few palette entries for itself (the vehicle-owner app swaps page and card colours): set once at start, before the first screen is drawn.
let overrides: Partial<Record<ThemeMode, Partial<Palette>>> = {};
export const setAppPalette = (o: Partial<Record<ThemeMode, Partial<Palette>>>) => {
  overrides = o;
};

export const Colors: Palette = new Proxy({} as Palette, {
  get: (_, key) => (key === 'primary' && current === 'light' && appTone.primary) || (overrides[current]?.[key as keyof Palette] ?? PALETTES[current][key as keyof Palette]),
});

/**
 * Text sizes the way Facebook's app sets them: body text and names are 15-16, the line under a name (time, place, count) 13, a caption or a count 12-13, a title 17-18. The sizes written in the
 * style sheets are smaller (mostly 10-14), so `themedStyles` maps each `fontSize` to the nearest Facebook size below and grows its `lineHeight` by the same ratio, in all four apps at once.
 * Change `facebookSize` to change every text at once. (Sizes written inline in JSX are not mapped.)
 */
export const facebookSize = (n: number): number => {
  if (n <= 10) return 12;
  if (n <= 11) return 13;
  if (n <= 11.5) return 13.5;
  if (n <= 12.5) return 14.5;
  if (n <= 13.5) return 15;
  if (n <= 14.5) return 16;
  if (n <= 15.5) return 17;
  if (n <= 17) return 18;
  return Math.round(n * 1.1);
};

const scaleFonts = <T extends object>(sheet: T, exact = false): T => {
  const out: Record<string, unknown> = {};
  for (const [name, rawStyle] of Object.entries(sheet)) {
    // A text style written with one of the FONTS families also gets that family's weight (the system font takes its weight from fontWeight).
    const wt = rawStyle && typeof rawStyle === 'object' && !Array.isArray(rawStyle) ? fontWeightOf((rawStyle as { fontFamily?: unknown }).fontFamily) : undefined;
    const style = wt && !('fontWeight' in (rawStyle as object)) ? { ...(rawStyle as object), fontWeight: wt } : rawStyle;
    if (!exact && style && typeof style === 'object' && !Array.isArray(style) && ('fontSize' in style || 'lineHeight' in style)) {
      const st = style as { fontSize?: number; lineHeight?: number };
      const k = typeof st.fontSize === 'number' && st.fontSize > 0 ? facebookSize(st.fontSize) / st.fontSize : 1.1;
      out[name] = {
        ...st,
        ...(typeof st.fontSize === 'number' ? { fontSize: facebookSize(st.fontSize) } : null),
        ...(typeof st.lineHeight === 'number' ? { lineHeight: Math.round(st.lineHeight * k) } : null),
      };
    } else out[name] = style;
  }
  return out as T;
};

/**
 * The shape language of an app. 'material' is the Google look the apps are written in (small corners, thin grey outlines, a light shadow). 'pickme' reshapes every style sheet the way
 * PickMe looks: big rounded corners on cards, pill-shaped buttons and chips, no hard grey outlines (a very light edge instead) and a soft, wide shadow. Colours are not touched. An app picks its
 * shape once at start (`setAppShape`), before its first screen is drawn; the other apps keep 'material'.
 */
export type AppShape = 'material' | 'pickme';
let shape: AppShape = 'material';
export const setAppShape = (s: AppShape) => {
  shape = s;
};
export const getAppShape = () => shape;

const LIGHT_EDGE: Record<string, string> = { '#dadce0': '#eceff3', '#e8eaed': '#f1f3f4', '#d2e3fc': '#dbe8fd' };

/** The one corner every card and panel has in all four apps (the PickMe shape used to enlarge each corner by 1.6, so cards differed from 16 to 28). */
let CARD_CORNER = 12;
/** An app may choose its own card corner (before its first screen is drawn). */
export const setCardCorner = (n: number) => {
  CARD_CORNER = n;
};
/** The padding inside every card and panel (vertical: two less). */
const CARD_PAD = 16;
/** The space between the lines of content inside a card. */
const CARD_GAP = 24;

const reshapePickMe = <T extends object>(sheet: T): T => {
  const out: Record<string, unknown> = {};
  for (const [name, style] of Object.entries(sheet)) {
    if (!style || typeof style !== 'object' || Array.isArray(style)) {
      out[name] = style;
      continue;
    }
    const st = { ...(style as Record<string, unknown>) };
    // Corners: a button or chip (a fixed height with side padding) becomes a pill; a card or panel gets the one shared corner (CARD_CORNER); a circle stays a circle.
    const r = st.borderRadius;
    // A chip (a style named chip / tag) has the same corner as a card, whatever its height (a round count badge stays round).
    if (typeof r === 'number' && r < 500 && /chip|Chip|^tag|Tag/.test(name) && !(typeof st.width === 'number' && st.width === st.height)) {
      st.borderRadius = typeof st.height === 'number' ? Math.min(CARD_CORNER, Math.round(st.height / 2)) : CARD_CORNER;
    } else if (typeof r === 'number' && r < 500) {
      const h = typeof st.height === 'number' ? st.height : typeof st.minHeight === 'number' ? st.minHeight : 0;
      const w = typeof st.width === 'number' ? st.width : 0;
      const circle = (h && w && h === w && r >= h / 2 - 1) || (h && r >= h / 2);
      if (!circle) {
        if (h >= 26 && h <= 64 && r >= 5 && r <= 16 && (st.paddingHorizontal !== undefined || st.flexDirection === 'row' || st.alignItems === 'center')) st.borderRadius = Math.round(h / 2);
        else if (r >= 10) {
          st.borderRadius = CARD_CORNER;
          // Room inside the card is the same everywhere too: a card's own padding (when it has some and is not a fixed-height control) is lifted to the shared level.
          if (!h) {
            const lift = (v: unknown, to: number) => (typeof v === 'number' && v >= 6 && v <= 20 ? to : v);
            if (st.padding !== undefined) st.padding = lift(st.padding, CARD_PAD);
            if (st.paddingHorizontal !== undefined) st.paddingHorizontal = lift(st.paddingHorizontal, CARD_PAD);
            if (typeof st.gap === 'number' && st.gap >= 4 && st.gap < CARD_GAP) st.gap = CARD_GAP;
            if (st.paddingLeft !== undefined) st.paddingLeft = lift(st.paddingLeft, CARD_PAD);
            if (st.paddingRight !== undefined) st.paddingRight = lift(st.paddingRight, CARD_PAD);
            if (st.paddingVertical !== undefined) st.paddingVertical = lift(st.paddingVertical, CARD_PAD - 2);
          }
        }
      }
    }
    // Edges: the hard grey outline becomes a very light edge.
    if (typeof st.borderColor === 'string' && LIGHT_EDGE[st.borderColor.toLowerCase()]) st.borderColor = LIGHT_EDGE[st.borderColor.toLowerCase()];
    // Shadows: wide and soft instead of a thin tight one.
    if ('shadowColor' in st || 'elevation' in st) {
      const dark = current === 'dark';
      st.shadowColor = '#1f2937';
      st.shadowOffset = { width: 0, height: dark ? 8 : 3 };
      st.shadowOpacity = dark ? 0.55 : 0.09;
      st.shadowRadius = dark ? 18 : 12;
      st.elevation = dark ? 5 : 3;
    }
    out[name] = st;
  }
  return out as T;
};

// Lazily builds a style sheet per theme and serves whichever matches the active one (its text sizes set the Facebook way).
// `exactType` keeps the sizes as written, for a sheet already written in the DESIGN.md type pairs (otherwise 12 would show as 15).
export function themedStyles<T extends object>(factory: () => T, opts: { exactType?: boolean } = {}): T {
  // One sheet per theme and per header tone, so an app that changes its tone by area (OnMart's own colour) gets its colours redrawn.
  const cache: Record<string, T> = {};
  return new Proxy({} as T, {
    get: (_, key) => {
      const sheet = (cache[`${current}|${appTone.header?.bg ?? ''}`] ??= (() => {
        const typed = scaleFonts(factory(), opts.exactType);
        return applyDesignScale(shape === 'pickme' ? reshapePickMe(typed) : typed);
      })());
      return sheet[key as keyof T];
    },
  });
}

/**
 * An app's own tone for the few shared pieces that carry a fixed colour (the page header's band and the bottom tabs' icons): an app that sets none keeps the default look.
 * Only the light theme uses it.
 */
export type AppTone = {
  /** The band at the top of every tab's page: its colour, the title's and the subtitle's. */
  header?: { bg: string; title: string; sub: string };
  /** The bottom tabs: the active icon's body and its small details. */
  navInk?: string;
  navAccent?: string;
  /** The strongest accent (the open pill chip); the shared navy when not set. */
  navy?: string;
  /** Replaces the palette's `primary` (the app's strong blue) in the light theme. */
  primary?: string;
  /** The thin edge on buttons, the count badge and the active marker (the yellow `#fcd535` when not set). */
  edge?: string;
};
let appTone: AppTone = {};
export const setAppTone = (t: AppTone) => {
  appTone = t;
};
export const getAppTone = () => (current === 'light' ? appTone : {});
