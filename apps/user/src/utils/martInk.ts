import { getAppTone } from '@ongarage/shared';

/** OnMart's own colours: deep forest for the band and strong ink, the action green, the lime accent and its pale panel. */
export const MART_FOREST = '#00482f';
export const MART_GREEN = '#008254';
export const MART_LIME = '#9ae600';
export const MART_PANEL = '#e8fdac';

/** The strong blue of the area the owner is in: OnMart's indigo-violet inside OnMart, the navy elsewhere. Read when drawn (call it inside a style factory or a render). */
export const martInk = () => {
  const bg = getAppTone().header?.bg ?? '#1e3a8a';
  // On OnMart's teal band the ink is the navy of the other headers, not the band's own colour.
  return MART_BAND_YELLOW && bg === MART_BAND_BG ? MART_FOREST : bg;
};

// OnMart's accents are the app's own navy blues now (no violet): the gold band is its only own colour. The map is kept so one place can still give OnMart a tint.
const MART_TINTS: Record<string, string> = {
  // The yellow edge, badges and active marker become lime.
  '#facc15': '#9ae600', '#ffed2f': '#9ae600',
  // The blues become OnMart's greens: strong ink, action green, and three soft tints.
  '#1e3a8a': MART_FOREST, '#2a3b5c': MART_FOREST, '#003089': MART_FOREST,
  'rgba(26, 115, 232, 0.14)': 'rgba(0, 130, 84, 0.14)', 'rgba(2, 132, 199, 0.12)': 'rgba(0, 130, 84, 0.12)',
  '#bae6fd': '#c6e8a6',
  '#1d4ed8': MART_FOREST, '#1d367f': MART_FOREST, '#cfe2ff': '#d3eeb9', '#bcd5fd': '#c6e8a6', '#93c5fd': '#a9dc7c', '#1a73e8': MART_GREEN, '#2563eb': MART_GREEN, '#3a68e0': MART_GREEN, '#5a85ee': MART_GREEN, '#2589f5': MART_GREEN,
  '#eff6ff': '#eef8e3', '#e8f0fe': '#eef8e3', '#dbeafe': '#dff3c9', '#e3ecfd': '#e3f3d3', '#e0edff': '#e3f3d3', '#bfdbfe': '#c6e8a6',
};

/** A light-blue tint or edge (or a bright blue) of the Home look, in OnMart's own family while the owner is in OnMart (today the same blues as everywhere); unchanged elsewhere. Read when drawn. */
export const martSwap = (c: string) => (getAppTone().primary ? MART_TINTS[c.toLowerCase()] ?? c : c);

/**
 * OnMart's header band is a deep teal: close to the navy's darkness, so switching tabs does not hurt the eye (the logo's bright yellow did), and still its own colour so
 * the owner knows the area. White text on it is 6.3:1. The logo's yellow is kept as the small accent (active-tab underline, count badges, selected chip edge), never as text.
 * Controls inside OnMart stay the app's navy.
 */
export const MART_BAND_YELLOW = true;
export const MART_BAND_BG = MART_FOREST;

/** Whether the band on screen is OnMart's yellow one. Read when drawn. */
export const onYellowBand = () => MART_BAND_YELLOW && getAppTone().header?.bg === MART_BAND_BG;

/** The ink for text and icons on the current page band: white, on the teal OnMart band as on the navy ones. */
export const bandInk = (alpha = 1) => `rgba(255, 255, 255, ${alpha})`;
