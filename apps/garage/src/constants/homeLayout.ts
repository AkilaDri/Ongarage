// The garage Home: a fixed "do now" list (components/home/DoNow.tsx) above a two-column grid of tiles (Bento). A tile spans 1 or 2 columns and 1 or 2 rows ("21" = 2 wide, 1 tall);
// the garage picks a preset for its kind of work or edits its own.
export type HomeDest = 'jobs' | 'sos' | 'schedule' | 'activity' | 'parts' | 'garage' | 'chat' | 'shop' | 'team' | 'customers' | 'reviews' | 'offers' | 'help' | 'settings';
export type HomeTileId = 'earn' | 'bids' | 'jobs' | 'recv' | 'level' | 'team' | 'cap' | 'msg' | 'cust' | 'next' | 'parts' | 'quick' | 'unassigned' | 'inshop' | 'sosstat' | 'sostoday';
export type HomeSize = '11' | '21' | '12' | '22';
export type HomeTile = { id: HomeTileId; size: HomeSize };
export type HomePresetId = 'solo' | 'team' | 'sos';
/** 'mine' is the garage's own arrangement, kept when a preset is chosen. */
export type HomeLook = HomePresetId | 'mine';

export const SIZES: HomeSize[] = ['11', '21', '22', '12'];
export const nextSize = (s: HomeSize): HomeSize => SIZES[(SIZES.indexOf(s) + 1) % SIZES.length];

// `dest` is the screen a tap opens. null = not built yet: the tile is dimmed and a tap shows "ඉක්මනින් එනවා" (none today).
// Screens that exist today: home, jobs, schedule, sos, activity, parts, garage (Profile), chat (inbox), team, customers, reviews. Keep the drawer (drawerItems.ts) in step.
export const TILE_INFO: Record<HomeTileId, { label: string; dest: HomeDest | null }> = {
  earn: { label: 'අද ආදායම', dest: 'activity' },
  bids: { label: 'ඔබ යැවූ ලංසු', dest: 'jobs' },
  jobs: { label: 'අද රැකියා', dest: 'schedule' },
  recv: { label: 'ලැබිය යුතු මුදල්', dest: 'activity' },
  level: { label: 'මට්ටම සහ ★', dest: 'reviews' },
  team: { label: 'කවුද මොකක් කරන්නේ', dest: 'team' },
  cap: { label: 'සතියේ බර', dest: 'schedule' },
  msg: { label: 'පණිවිඩ', dest: 'chat' },
  cust: { label: 'නැවත එන්න ඕනේ', dest: 'customers' },
  next: { label: 'ඊළඟ රැකියාව', dest: 'schedule' },
  parts: { label: 'OnMart ඇණවුම්', dest: 'parts' },
  quick: { label: 'ඉක්මන් ක්‍රියා', dest: 'schedule' },
  unassigned: { label: 'පවරා නැති රැකියා', dest: 'schedule' },
  inshop: { label: 'ගරාජයේ වාහන', dest: 'schedule' },
  sosstat: { label: 'SOS තත්ත්වය', dest: 'sos' },
  sostoday: { label: 'අද SOS', dest: 'activity' },
};

const t = (id: HomeTileId, size: HomeSize): HomeTile => ({ id, size });
// The three views of the approved mock-up (docs/garage-home-variations/garage-home-two-zones.html).
export const HOME_PRESETS: Record<HomePresetId, { name: string; about: string; ask: string; tiles: HomeTile[] }> = {
  solo: { name: 'තනි අයෙක්', about: 'ඊළඟ රැකියාව, මුදල් සහ පණිවිඩ', ask: 'මම විතරයි', tiles: [t('next', '21'), t('recv', '11'), t('earn', '11'), t('bids', '11'), t('msg', '11'), t('cust', '22')] },
  team: { name: 'කණ්ඩායමක්', about: 'කවුද මොකක් කරන්නේ, පවරා නැති වැඩ', ask: 'අපි කිහිප දෙනෙක්', tiles: [t('team', '22'), t('unassigned', '22'), t('inshop', '11'), t('recv', '11'), t('earn', '11'), t('bids', '11'), t('cap', '21')] },
  sos: { name: 'SOS සහ ටෝ', about: 'SOS තත්ත්වය, අද කළ වැඩ', ask: 'ප්‍රධාන වශයෙන් SOS / ටෝ', tiles: [t('sosstat', '21'), t('sostoday', '11'), t('earn', '11'), t('recv', '11'), t('bids', '11'), t('next', '21')] },
};
export const DEFAULT_PRESET: HomePresetId = 'solo';

/** Moves a tile one place (-1 earlier, +1 later). */
export const moveTile = (tiles: HomeTile[], i: number, d: -1 | 1): HomeTile[] => {
  const j = i + d;
  if (j < 0 || j >= tiles.length) return tiles;
  const next = tiles.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

/** Places tiles on the two-column grid in reading order (like CSS grid auto-flow): returns each tile's column/row and the row count. */
export const packTiles = (tiles: HomeTile[]): { at: { col: number; row: number; c: number; r: number }[]; rows: number } => {
  const used = new Set<string>();
  let cur = 0; // reading-order index: row * 2 + col
  let rows = 0;
  const at = tiles.map((tile) => {
    const c = Number(tile.size[0]);
    const r = Number(tile.size[1]);
    for (let p = cur; ; p++) {
      const row = Math.floor(p / 2);
      const col = p % 2;
      if (col + c > 2) continue;
      let free = true;
      for (let dr = 0; dr < r && free; dr++) for (let dc = 0; dc < c; dc++) if (used.has(`${row + dr}:${col + dc}`)) free = false;
      if (!free) continue;
      for (let dr = 0; dr < r; dr++) for (let dc = 0; dc < c; dc++) used.add(`${row + dr}:${col + dc}`);
      cur = p;
      rows = Math.max(rows, row + r);
      return { col, row, c, r };
    }
  });
  return { at, rows };
};
