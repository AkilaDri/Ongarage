import { MART_FOREST, MART_GREEN } from '../martPalette';

/** The strong ink of OnMart (the owner's martInk): the forest green. */
export const martInk = () => MART_FOREST;

const TINTS: Record<string, string> = {
  '#fcd535': '#9ae600', '#d6e4fa': '#dff3c9', '#1c69d4': MART_GREEN,
};
/** The owner's martSwap: its blue tints become OnMart's greens. */
export const martSwap = (c: string) => TINTS[c.toLowerCase()] ?? c;
