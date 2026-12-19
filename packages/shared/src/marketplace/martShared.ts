// OnMart display data and pure helpers that the owner app and the garage app both used to keep their own copy of. The
// React contexts and screens stay in each app; only the words, step lists, category rules and small maths live here.
// No React, no React Native, no colours (each app keeps its own tints).

/** Every stage a purchase can be in. Same union as `PurchaseStage` in each app's MartContext. */
export type MartPurchaseStage = 'reserved' | 'ready' | 'dispatched' | 'arrived' | 'bought' | 'rejected' | 'released' | 'returned';

/** The steps a pickup order shows, in order. */
export const MART_PICKUP_STEPS: { id: MartPurchaseStage; label: string }[] = [
  { id: 'reserved', label: 'වෙන් කළා' },
  { id: 'ready', label: 'කවුන්ටරයේ සූදානම්' },
  { id: 'bought', label: 'මිලදී ගත්තා' },
];

/** The steps a delivered order shows, in order. */
export const MART_DELIVERY_STEPS: { id: MartPurchaseStage; label: string }[] = [
  { id: 'reserved', label: 'වෙන් කළා' },
  { id: 'dispatched', label: 'මගදී' },
  { id: 'arrived', label: 'දොරකඩ' },
  { id: 'bought', label: 'මිලදී ගත්තා' },
];

/** The stage ids of a pickup order, in order (the same as MART_PICKUP_STEPS). */
export const MART_PICKUP_STAGES: MartPurchaseStage[] = MART_PICKUP_STEPS.map((s) => s.id);

/** The stage ids of a delivered order, in order (the same as MART_DELIVERY_STEPS). */
export const MART_DELIVERY_STAGES: MartPurchaseStage[] = MART_DELIVERY_STEPS.map((s) => s.id);

/** Why an owner or garage sends a part back. */
export const MART_RETURN_REASONS = ['වැරදි කොටසක්', 'සවි කළ විට නොගැළපේ', 'දෝෂ සහිතයි', 'තවදුරටත් අවශ්‍ය නැත'];

/** The label of an enquiry's status on a card. */
export const MART_ENQUIRY_STATUS: Record<string, string> = {
  open: 'ක්‍රියාත්මකයි',
  reserved: 'වෙන් කළා',
  bought: 'මිලදී ගත්තා',
  cancelled: 'අවලංගු කළා',
  expired: 'කල් ඉකුත් විය',
};

/** Emoji for a deal's part, by the start of its name. */
export const DEAL_EMOJI: Record<string, string> = {
  Brake: '🛑',
  Battery: '🔋',
  Engine: '🛢️',
  Oil: '🛢️',
  Alternator: '⚡',
  Radiator: '🌡️',
  Timing: '⚙️',
  Spark: '🔌',
  Headlight: '💡',
  Wiper: '🧽',
};

/** The emoji for a deal's part name; a part we have no emoji for gets a wrench-and-bolt. */
export const dealEmojiFor = (name: string): string => DEAL_EMOJI[Object.keys(DEAL_EMOJI).find((k) => name.startsWith(k)) ?? ''] ?? '🔩';

/** Rounds an amount (LKR) to the nearest 50, the step every OnMart price and fee uses. */
export const roundTo50 = (n: number) => Math.round(n / 50) * 50;

/**
 * The stock categories of OnMart's filter bar, with the words that put a stock line in each. The look of each tile (its
 * tint) is kept in each app; the words are the same in both.
 */
export const STOCK_CATEGORIES: { id: string; emoji: string; name: string; match: RegExp }[] = [
  { id: 'brakes', emoji: '🛑', name: 'බ්‍රේක්', match: /brake|pad|disc|rotor|caliper/i },
  { id: 'battery', emoji: '🔋', name: 'බැටරි', match: /batter/i },
  { id: 'oil', emoji: '🛢️', name: 'ඔයිල් / ෆිල්ටර්', match: /oil|filter|lubric|coolant|fluid/i },
  { id: 'electrical', emoji: '⚡', name: 'විදුලි', match: /alternator|starter|plug|sensor|ignition|coil|wiring|fuse|relay/i },
  { id: 'ac', emoji: '❄️', name: 'A/C', match: /\bac\b|a\/c|compressor|condenser|refrigerant|cabin|blower/i },
  { id: 'engine', emoji: '🔧', name: 'එන්ජින්', match: /timing|belt|piston|gasket|engine|clutch|gear|cam|turbo|radiator|hose|pump|chain/i },
  { id: 'suspension', emoji: '🚙', name: 'සස්පෙන්ෂන්', match: /shock|spring|suspension|arm|bush|strut|link|ball joint/i },
  { id: 'lights', emoji: '💡', name: 'ලයිට්', match: /light|lamp|bulb|headlight|tail/i },
  { id: 'hybrid', emoji: '🔋', name: 'හයිබ්‍රිඩ්', match: /hybrid|inverter|ima\b/i },
];

/** The category for a stock line that matches none of the above. */
export const STOCK_OTHER = { id: 'other', emoji: '🔩', name: 'වෙනත්' };

/** The id of the first stock category whose words match a part name, or 'other'. */
export const stockCategoryIdOf = (name: string): string => STOCK_CATEGORIES.find((c) => c.match.test(name))?.id ?? STOCK_OTHER.id;

/** A line's sub-category: its part name without the position / size detail ("Brake pads (front)" -> "Brake pads"). */
export const stockSubOf = (name: string): string => name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+\d.*$/, '').trim();
