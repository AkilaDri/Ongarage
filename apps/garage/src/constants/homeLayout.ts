// The garage Home: a two-column grid of tiles (Bento). A tile spans 1 or 2 columns and 1 or 2 rows ("21" = 2 wide, 1 tall); the garage picks a preset or edits its own.
export type HomeDest = 'jobs' | 'sos' | 'schedule' | 'activity' | 'parts' | 'garage' | 'chat' | 'shop' | 'team' | 'customers' | 'reviews' | 'offers' | 'help' | 'settings';
export type HomeTileId = 'sos' | 'earn' | 'bids' | 'book' | 'jobs' | 'recv' | 'level' | 'team' | 'cap' | 'msg' | 'cust' | 'next' | 'parts' | 'quick';
export type HomeSize = '11' | '21' | '12' | '22';
export type HomeTile = { id: HomeTileId; size: HomeSize };
export type HomePresetId = 'booking' | 'sos' | 'money' | 'team' | 'simple';

export const SIZES: HomeSize[] = ['11', '21', '22', '12'];
export const nextSize = (s: HomeSize): HomeSize => SIZES[(SIZES.indexOf(s) + 1) % SIZES.length];

// `dest` is the screen a tap opens. null = not built yet: the tile is dimmed and a tap shows "ඉක්මනින් එනවා" (none today).
// Screens that exist today: home, jobs, schedule, sos, activity, parts, garage (Profile), chat (inbox), team, customers, reviews. Keep the drawer (drawerItems.ts) in step.
export const TILE_INFO: Record<HomeTileId, { label: string; dest: HomeDest | null }> = {
  sos: { label: 'SOS ඉල්ලීම්', dest: 'sos' },
  earn: { label: 'අද ආදායම', dest: 'activity' },
  bids: { label: 'ලංසු', dest: 'jobs' },
  book: { label: 'Booking', dest: 'schedule' },
  jobs: { label: 'අද රැකියා', dest: 'schedule' },
  recv: { label: 'ලබා ගත යුතු', dest: 'activity' },
  level: { label: 'මට්ටම සහ ★', dest: 'reviews' },
  team: { label: 'කණ්ඩායම', dest: 'team' },
  cap: { label: 'සතියේ බර', dest: 'schedule' },
  msg: { label: 'පණිවිඩ', dest: 'chat' },
  cust: { label: 'නැවත එන්න ඕනේ', dest: 'customers' },
  next: { label: 'ඊළඟ රැකියාව', dest: 'schedule' },
  parts: { label: 'OnMart ඇණවුම්', dest: 'parts' },
  quick: { label: 'ඉක්මන් ක්‍රියා', dest: 'schedule' },
};

const t = (id: HomeTileId, size: HomeSize): HomeTile => ({ id, size });
// Same tile sets and sizes as the approved mock-up (docs/garage-home-variations/garage-bento-app.html).
export const HOME_PRESETS: Record<HomePresetId, { name: string; about: string; tiles: HomeTile[] }> = {
  booking: { name: 'Booking වැඩි ගරාජ', about: 'කල් දී වෙන් කරන වැඩ ගොඩක්: Booking, දවසේ කාලසටහන, නැවත එන්න ඕනේ අය', tiles: [t('sos', '21'), t('book', '22'), t('earn', '11'), t('recv', '11'), t('jobs', '21'), t('cap', '21'), t('cust', '21'), t('level', '11'), t('msg', '11')] },
  sos: { name: 'SOS ප්‍රධාන ගරාජ', about: 'ඉක්මන් SOS ඉල්ලීම් බොහෝමයක්: ලොකු SOS කොටස, ඉක්මන් පිළිගැනීම', tiles: [t('sos', '22'), t('earn', '11'), t('bids', '11'), t('jobs', '21'), t('level', '11'), t('recv', '11'), t('book', '21')] },
  money: { name: 'මුදල් අවධානය', about: 'ආදායම, ලැබිය යුතු මුදල් සහ ගෙවීම් මුලින්', tiles: [t('earn', '22'), t('recv', '21'), t('bids', '11'), t('book', '11'), t('jobs', '21'), t('sos', '21'), t('level', '21')] },
  team: { name: 'කණ්ඩායම් ගරාජ', about: 'මෙකැනික්වරු කිහිප දෙනෙක්: කවුද මොකක් කරන්නේ කියා', tiles: [t('sos', '21'), t('team', '22'), t('earn', '11'), t('recv', '11'), t('jobs', '22'), t('cap', '21')] },
  simple: { name: 'සරල', about: 'අවශ්‍යම දේවල් පමණයි; අලුත් අයට', tiles: [t('sos', '21'), t('jobs', '22'), t('earn', '11'), t('bids', '11'), t('book', '21')] },
};
export const DEFAULT_PRESET: HomePresetId = 'booking';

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
