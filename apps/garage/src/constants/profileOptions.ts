/** The vehicle types a garage can say it serves. */
export const VEHICLE_TYPES = [
  { id: 'car', label: '🚗 කාර්' },
  { id: 'van', label: '🚐 වෑන් / ජීප්' },
  { id: 'bike', label: '🏍️ යතුරුපැදි' },
  { id: 'tuk', label: '🛺 ත්‍රීරෝද' },
  { id: 'heavy', label: '🚛 බස් / ලොරි' },
];
export const WEEKDAYS = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
export const DEFAULT_WEEK = WEEKDAYS.map((_, i) => ({ open: i !== 0, from: 8, to: 18 }));
const clock = (h: number) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? 'පෙ.ව.' : 'ප.ව.'}`;
export const hourText = clock;
/** The written summary shown on cards: "සඳුදා – සිකුරාදා 8:00 පෙ.ව. – 6:00 ප.ව." or "වෙනස් වේලාවන්". */
export const summariseWeek = (week: { open: boolean; from: number; to: number }[]) => {
  const open = week.map((d, i) => ({ ...d, i })).filter((d) => d.open);
  if (!open.length) return 'වසා ඇත';
  const same = open.every((d) => d.from === open[0].from && d.to === open[0].to);
  const days = open.length === 7 ? 'සෑම දිනකම' : `දින ${open.length}ක්`;
  return same ? `${days} · ${clock(open[0].from)} – ${clock(open[0].to)}` : `${days} · වෙනස් වේලාවන්`;
};

/** Facilities a garage can offer (GarageProfile.facilities). */
export const FACILITIES = [
  { id: 'lounge', label: 'රැඳී සිටින ශාලාව' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'pickup', label: 'රැගෙන යාම සහ ගෙන ඒම' },
  { id: 'tea', label: 'තේ / කෝපි' },
  { id: 'parking', label: 'වාහන නැවතුම' },
  { id: 'towing', label: 'ඇදගෙන යාම' },
  { id: 'open24', label: 'පැය 24 සේවය' },
];
/** Vehicle makes a garage works on (GarageProfile.makes). Brand names stay in English. */
export const VEHICLE_MAKES = ['Toyota', 'Honda', 'Suzuki', 'Nissan', 'Mitsubishi', 'Mazda', 'Kia', 'Hyundai', 'BMW', 'Mercedes', 'Micro', 'Tata'];
