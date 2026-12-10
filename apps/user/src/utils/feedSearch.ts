// On Feed's search: posts are written in English, Sinhala or both, so a word finds its equivalents too ("හෙඩ්ලයිට්" finds
// "headlamp"). Each line holds true equivalents only, never merely related parts, or a search would return the wrong thing.
const SAME: string[][] = [
  // parts
  ['headlamp', 'headlight', 'head lamp', 'head light', 'හෙඩ්ලයිට්', 'හෙඩ් ලයිට්', 'හෙඩ්ලැම්ප්', 'හෙඩ් ලැම්ප්'],
  ['tail lamp', 'tail light', 'ටේල් ලයිට්', 'ටේල් ලැම්ප්'],
  ['mirror', 'මිරර්', 'කණ්ණාඩිය', 'කණ්ණාඩි'],
  ['battery', 'බැටරි', 'බැටරිය'],
  ['hybrid', 'හයිබ්‍රිඩ්'],
  ['ecu', 'computer box', 'ඊසීයූ', 'කොම්පියුටර් බොක්ස්'],
  ['turbo', 'turbocharger', 'ටර්බෝ'],
  ['radiator', 'රේඩියේටර්', 'රේඩියේටරය'],
  ['fan', 'ෆෑන්'],
  ['timing', 'ටයිමින්'],
  ['cover', 'කවර්', 'කවරය'],
  ['motor', 'මෝටර්', 'මෝටරය'],
  ['wiper', 'වයිපර්'],
  ['bumper', 'බම්පර්'],
  ['brake', 'බ්‍රේක්'],
  ['pads', 'pad', 'පෑඩ්'],
  ['filter', 'ෆිල්ටර්'],
  ['alternator', 'dynamo', 'ඇල්ටර්නේටර්'],
  ['starter', 'ස්ටාටර්'],
  ['shock', 'ෂොක්'],
  ['tyre', 'tire', 'ටයර්'],
  ['engine', 'එන්ජින්', 'එන්ජිම'],
  ['gearbox', 'gear box', 'ගියර් බොක්ස්'],
  ['sensor', 'සෙන්සර්'],
  ['door', 'දොර'],
  // vehicles
  ['toyota', 'ටොයොටා'],
  ['honda', 'හොන්ඩා'],
  ['suzuki', 'සුසුකි'],
  ['nissan', 'නිසාන්'],
  ['mitsubishi', 'මිට්සුබිෂි'],
  ['aqua', 'ඇක්වා'],
  ['premio', 'ප්‍රිමියෝ'],
  ['alto', 'ඕල්ටෝ', 'ඇල්ටෝ'],
  ['wagon r', 'වැගන් ආර්', 'වැගනාර්'],
  ['sunny', 'සනී'],
  ['fit', 'ෆිට්'],
];

// The joiner inside Sinhala letters is typed by some keyboards and not others, so it is ignored.
const clean = (s: string) => s.toLowerCase().replace(/‍/g, '').replace(/\s+/g, ' ').trim();
const GROUPS = SAME.map((g) => g.map(clean));
const isLatin = (s: string) => /^[a-z0-9 ]+$/.test(s);
/** A Latin word must stand on its own (a plural "s" aside); Sinhala takes endings, so containing it is enough. */
const holds = (text: string, term: string) => (isLatin(term) ? new RegExp(`(^|[^a-z0-9])${term}s?([^a-z0-9]|$)`).test(text) : text.includes(term));

/** Whether a post's text answers the search: every word typed is there, as typed or as one of its equivalents. */
export const feedMatches = (post: string, query: string): boolean => {
  const text = clean(post);
  let rest = clean(query);
  if (!rest || text.includes(rest)) return true;
  // Whole equivalents in the query first, the longest first ("head lamp" before "lamp").
  const terms = GROUPS.flatMap((g) => g.map((t) => [t, g] as const)).sort((a, b) => b[0].length - a[0].length);
  for (const [term, group] of terms) {
    if (!holds(rest, term)) continue;
    if (!group.some((t) => holds(text, t))) return false;
    rest = clean(rest.replace(term, ' '));
  }
  // What is left: other words, or one still being typed ("හෙඩ්", "head").
  return rest.split(' ').filter((w) => w && w !== 's').every((w) => text.includes(w) || (w.length >= 3 && GROUPS.some((g) => g.some((t) => t.startsWith(w)) && g.some((t) => holds(text, t)))));
};
