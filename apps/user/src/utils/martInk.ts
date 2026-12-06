import { getAppTone } from '@ongarage/shared';

/** The strong blue of the area the owner is in: OnMart's indigo-violet inside OnMart, the navy elsewhere. Read when drawn (call it inside a style factory or a render). */
export const martInk = () => getAppTone().header?.bg ?? '#1e3a8a';

const MART_TINTS: Record<string, string> = { '#eff6ff': '#f4f1ff', '#dbeafe': '#e7e1ff', '#bfdbfe': '#d6ccfb', '#93c5fd': '#c2b6f6', '#2563eb': '#3b2d8f', '#60a5fa': '#8b7bdc', '#5a85ee': '#6a58c9', '#1a73e8': '#3b2d8f', '#1d367f': '#3b2d8f', '#1d4ed8': '#3b2d8f', '#1e3a8a': '#3b2d8f', '#e0edff': '#f1edff', '#cfe2ff': '#e3dcff', '#bcd5fd': '#d3c9fb' };

/** A light-blue tint or edge (or a bright blue) of the Home look, in OnMart's indigo-violet family while the owner is in OnMart; unchanged elsewhere. Read when drawn. */
export const martSwap = (c: string) => (getAppTone().primary ? MART_TINTS[c.toLowerCase()] ?? c : c);
