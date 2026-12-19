// Reports the owner app's style numbers that are off the design scale (see DESIGN.md). Report only: it exits 0 unless --strict is given.
// Numbers inside themedStyles() are snapped at run time by packages/shared/src/theme/designScale.ts; the ones that matter are the ones written
// inline or in a plain StyleSheet.create (not themed), which the run-time layer does not reach: use rad(), sp() or the tokens there.
const fs = require('fs');
const path = require('path');
const roots = [path.join(__dirname, '..', 'apps', 'user', 'src'), path.join(__dirname, '..', 'apps', 'garage', 'src')];
const RADII = [8, 12, 16, 22, 26];
const SPACES = [4, 8, 12, 16, 20, 24, 32, 40, 48];
const SIZES = [12, 13, 15, 17, 20, 24];
const SPACE_KEYS = /^(padding|margin)(Horizontal|Vertical|Top|Bottom|Left|Right)?$|^(gap|rowGap|columnGap)$/;
const offRadius = (v) => v > 6 && v < 30 && !RADII.includes(v);
const offSpace = (v) => v > 3 && v <= 48 && !SPACES.includes(v);
const offSize = (v) => v <= 26 && !SIZES.includes(v);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
const rows = [];
for (const f of roots.flatMap(walk)) {
  const src = fs.readFileSync(f, 'utf8');
  const themed = /themedStyles\(/.test(src);
  const plain = /StyleSheet\.create\(/.test(src);
  let r = 0, s = 0, t = 0;
  for (const m of src.matchAll(/\b(\w+):\s*(-?\d+(?:\.\d+)?)\b/g)) {
    const v = Number(m[2]);
    const line = src.slice(src.lastIndexOf('\n', m.index) + 1, src.indexOf('\n', m.index));
    const dim = Math.max(...[...line.matchAll(/\b(?:width|height|minHeight):\s*(\d+)/g)].map((x) => Number(x[1])), 0);
    if (/^border(Top|Bottom)?(Left|Right)?Radius$/.test(m[1])) { if (offRadius(v) && !(dim && v >= dim / 2 - 1)) r++; } // a circle or pill (radius reaches half the size) is not a scale value
    else if (SPACE_KEYS.test(m[1])) { if (offSpace(v)) s++; }
    else if (m[1] === 'fontSize') { if (offSize(v)) t++; }
  }
  if (r + s + t) rows.push({ f: path.relative(path.join(__dirname, '..'), f), r, s, t, reach: plain && !themed ? 'NOT themed (run-time scale does not apply)' : themed ? 'themed (snapped at run time)' : 'inline' });
}
rows.sort((a, b) => (b.reach.startsWith('NOT') - a.reach.startsWith('NOT')) || (b.r + b.s + b.t) - (a.r + a.s + a.t));
console.log('radius spacing type  file');
for (const x of rows) console.log(String(x.r).padStart(6), String(x.s).padStart(7), String(x.t).padStart(4), ' ', x.f, '-', x.reach);
const gaps = rows.filter((x) => !x.reach.startsWith('themed'));
console.log(`\n${rows.length} files with off-scale numbers; ${gaps.length} of them are not reached by the run-time scale.`);
if (process.argv.includes('--strict') && gaps.length) process.exit(1);
