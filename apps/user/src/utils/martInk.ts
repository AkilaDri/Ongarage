import { getAppTone } from '@ongarage/shared';

/** The strong blue of the area the owner is in: OnMart's indigo-violet inside OnMart, the navy elsewhere. Read when drawn (call it inside a style factory or a render). */
export const martInk = () => {
  const bg = getAppTone().header?.bg ?? '#1e3a8a';
  // On OnMart's yellow trial band the ink is the navy of the other headers, not the band's own yellow.
  return MART_BAND_YELLOW && bg === MART_BAND_BG ? '#1e3a8a' : bg;
};

const MART_TINTS: Record<string, string> = { '#eff6ff': '#f4f1ff', '#dbeafe': '#e7e1ff', '#bfdbfe': '#d6ccfb', '#93c5fd': '#c2b6f6', '#2563eb': '#3b2d8f', '#60a5fa': '#8b7bdc', '#5a85ee': '#6a58c9', '#1a73e8': '#3b2d8f', '#1d367f': '#3b2d8f', '#1d4ed8': '#3b2d8f', '#1e3a8a': '#3b2d8f', '#e0edff': '#f1edff', '#cfe2ff': '#e3dcff', '#bcd5fd': '#d3c9fb' };

/** A light-blue tint or edge (or a bright blue) of the Home look, in OnMart's indigo-violet family while the owner is in OnMart; unchanged elsewhere. Read when drawn. */
export const martSwap = (c: string) => (getAppTone().primary ? MART_TINTS[c.toLowerCase()] ?? c : c);

/**
 * A trial: OnMart's header band in the logo's own yellow (#ffed2f, from the logo file), with navy and white text instead of white on indigo. Turn it off here to go back to the violet band.
 */
export const MART_BAND_YELLOW = true;
export const MART_BAND_BG = MART_BAND_YELLOW ? '#ffed2f' : '#3b2d8f';

/** Whether the band on screen is OnMart's yellow one. Read when drawn. */
export const onYellowBand = () => MART_BAND_YELLOW && getAppTone().header?.bg === MART_BAND_BG;

/** The ink for text and icons on the current page band: navy on OnMart's yellow, white on the blue and violet ones. */
export const bandInk = (alpha = 1) => (onYellowBand() ? `rgba(30, 58, 138, ${alpha})` : `rgba(255, 255, 255, ${alpha})`);
