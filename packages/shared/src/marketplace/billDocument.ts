import { sosFeesTotal, workshopBill, billWithLate, LATE_VIA_LABEL, approvedLines } from './workshop';
import type { DiagnosisLine, LateLine, WorkshopProgress } from '../types';

/** One printed line of the final bill. */
export type BillLine = { name: string; qty: number; amount: number; note?: string; /** Said instead of the amount, when it is not a known figure. */ amountText?: string };
export type BillSection = { title: string; lines: BillLine[] };

/**
 * The final bill of a job as a document: who it is from and to, the vehicle, what was agreed, what was approved on top, what was added at handover
 * (with how the owner agreed), labour and parts totals, and the warranty. It is turned into a PDF (billHtml) or text (billText) to share with the customer.
 */
export type BillDocument = {
  /** What the document calls itself; a bill when not given. */
  heading?: string;
  number: string;
  issuedAt: number;
  garage: { name: string; phone?: string; address?: string };
  customer: { name: string; phone?: string };
  vehicle: string;
  title: string;
  sections: BillSection[];
  labour: number;
  parts: number;
  /** The SOS fees, on a job from an SOS (part of the total). */
  fees?: number;
  total: number;
  warrantyMonths?: number;
  /** Anything to say at the foot (balance due, the part-payment promise). */
  footnotes: string[];
  /** A document that is not a bill (a proof of fitting): no labour, parts or total. */
  noTotals?: boolean;
};

const lineOf = (l: DiagnosisLine): BillLine => ({ name: l.name, qty: l.qty, amount: l.price });

/** "2 h × Rs. 900", when the garage said how a labour price was worked out. */
export const labourRateText = (l: DiagnosisLine) => (l.hours && l.hourlyRate ? `පැය ${l.hours} × රු. ${l.hourlyRate.toLocaleString('en-US')}` : '');

/** A line's price as it can honestly be said: the figure, a rough range, or not known yet. */
export const linePriceText = (l: DiagnosisLine) => {
  const f = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;
  if (l.priceKind === 'unknown') return 'මිල තවම නොදනී';
  if (l.priceKind === 'about') return `ආසන්න ${f(l.price)}${l.priceMax ? ` – ${Math.round(l.priceMax).toLocaleString('en-US')}` : ''}`;
  return f(l.price);
};

/** A part the garage supplies but has not priced: it can't be agreed to until the price comes. */
export const awaitsPrice = (l: DiagnosisLine) => !!l.priceKind && l.source !== 'owner';

export const estimateNumber = (id: string, given?: string) => given ?? `EST-${id.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`;

/** Labour and parts of an estimate, with `base` (the agreed price) counted as labour. Parts the owner buys are paid to the shop, so they are left out. */
export const estimateTotals = (base: number, lines: DiagnosisLine[], /** The parts already inside `base` (work approved earlier). */ baseParts = 0) => {
  const sum = (kind: DiagnosisLine['kind']) => lines.filter((l) => l.kind === kind && l.source !== 'owner').reduce((s, l) => s + l.price, 0);
  const labour = base - baseParts + sum('labour');
  const parts = baseParts + sum('part');
  return { labour, parts, total: labour + parts };
};

/** The garage's estimate as a document to share: every line, before the owner decides. */
export const buildEstimate = (input: {
  number: string;
  issuedAt: number;
  garage: BillDocument['garage'];
  customer: BillDocument['customer'];
  vehicle: string;
  title: string;
  /** The agreed price, or for extra work the total already approved. */
  base: number;
  baseLabel: string;
  baseParts?: number;
  /** The SOS fees already inside `base`: listed on their own, not as labour. */
  fees?: number;
  lines: DiagnosisLine[];
}): BillDocument => {
  const totals = estimateTotals(input.base, input.lines, input.baseParts);
  const baseParts = input.baseParts ?? 0;
  const fees = input.fees ?? 0;
  const baseWork = input.base - baseParts - fees;
  const asLine = (l: DiagnosisLine): BillLine => ({
    ...lineOf(l),
    amountText: l.priceKind ? linePriceText(l) : undefined,
    note: [labourRateText(l), l.kind === 'part' ? l.partType : '', l.source === 'owner' ? 'ඔබ මිලදී ගන්නා කොටසක් — එකතුවට ඇතුළත් නොවේ' : ''].filter(Boolean).join(' · ') || undefined,
  });
  const of = (kind: DiagnosisLine['kind']) => input.lines.filter((l) => l.kind === kind).map(asLine);
  return {
    heading: 'ඇස්තමේන්තුව',
    number: input.number,
    issuedAt: input.issuedAt,
    garage: input.garage,
    customer: input.customer,
    vehicle: input.vehicle,
    title: input.title,
    sections: [
      { title: 'වැඩ', lines: [...(baseWork > 0 || !fees ? [{ name: input.baseLabel, qty: 1, amount: baseWork }] : []), ...of('labour')] },
      { title: 'කොටස්', lines: [...(baseParts ? [{ name: 'දැනටමත් අනුමත කළ කොටස්', qty: 1, amount: baseParts }] : []), ...of('part')] },
      { title: SOS_FEES_LABEL, lines: fees ? [{ name: SOS_FEES_LABEL, qty: 1, amount: fees }] : [] },
    ].filter((s) => s.lines.length),
    ...totals,
    labour: totals.labour - fees,
    ...(fees ? { fees } : {}),
    footnotes: ['මෙය බිල්පතක් නොවේ. ඔබ අනුමත කරන දේ පමණක් කෙරෙන අතර අය කෙරේ.'],
  };
};

// A part the customer bought is listed (every part used is named) but carries no price: the garage was not paid for it.
const billLineOf = (l: DiagnosisLine): BillLine => (l.source === 'owner' ? { ...lineOf(l), amount: 0, amountText: 'පාරිභෝගිකයා සැපයූ' } : lineOf(l));

/** The heading over the fees agreed on the SOS, on the page and on paper. */
export const SOS_FEES_LABEL = 'SOS ගාස්තු';

/** The SOS fees one by one, for the page and the printed bill. */
export const sosFeeLines = (p: WorkshopProgress): BillLine[] =>
  p.sosFees
    ? [
        { name: 'පැමිණීමේ ගාස්තුව', qty: 1, amount: p.sosFees.callout },
        ...(p.sosFees.ownTow ? [{ name: 'ටෝ ගාස්තුව', qty: 1, amount: p.sosFees.ownTow }] : []),
      ]
    : [];

export const buildBill = (input: {
  id: string;
  issuedAt: number;
  garage: BillDocument['garage'];
  customer: BillDocument['customer'];
  vehicle: string;
  title: string;
  agreedPrice: number;
  progress: WorkshopProgress;
  /** Parts actually paid for (ordered parts), when known. */
  partsCost?: number;
  warrantyMonths?: number;
}): BillDocument => {
  const p = input.progress;
  const base = workshopBill(input.agreedPrice, p, input.partsCost);
  const late: LateLine[] = p.handover?.lateLines ?? [];
  const totals = p.handover ? p.handover.bill : billWithLate(base, late);
  const approved = approvedLines(p);
  const sections: BillSection[] = p.sosFees ? [{ title: SOS_FEES_LABEL, lines: sosFeeLines(p) }] : [{ title: 'එකඟ වූ වැඩ', lines: [{ name: input.title, qty: 1, amount: input.agreedPrice }] }];
  if (approved.length) sections.push({ title: p.sosFees ? 'අනුමත කළ අලුත්වැඩියාව' : 'අනුමත කළ අමතර වැඩ සහ කොටස්', lines: approved.map(billLineOf) });
  if (late.length) sections.push({ title: 'භාරදීමේදී එකතු කළ (අයිතිකරු එකඟ වූ ආකාරය සමඟ)', lines: late.map((l) => ({ ...billLineOf(l), note: LATE_VIA_LABEL[l.via] })) });
  const footnotes: string[] = [];
  if (p.sosFees?.paidTow) footnotes.push(`ටෝ සේවාවට කලින් ගෙවා ඇත: ${p.sosFees.paidTow.name} ${lkr(p.sosFees.paidTow.fee)}. මේ බිලට එකතු කර නැත.`);
  const pay = p.payment;
  if (pay && pay.balance > 0) footnotes.push(`ගෙවූ මුදල ${lkr(pay.received)} · ඉතිරිය ${lkr(pay.balance)}`);
  return {
    number: `INV-${input.id.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`,
    issuedAt: input.issuedAt,
    garage: input.garage,
    customer: input.customer,
    vehicle: input.vehicle,
    title: input.title,
    sections,
    labour: totals.labour,
    parts: totals.parts,
    total: totals.total,
    ...(p.sosFees ? { fees: totals.fees ?? sosFeesTotal(p) } : {}),
    warrantyMonths: p.sosFees?.refused ? undefined : input.warrantyMonths,
    footnotes,
  };
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lkr = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

/** The bill as a printable HTML page (turned into a PDF by the print dialog or expo-print). */
export const billHtml = (b: BillDocument): string => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(b.number)}</title>
<style>
body{font-family:'Noto Sans Sinhala','Iskoola Pota',Arial,sans-serif;color:#1f2937;margin:32px;font-size:14px}
h1{font-size:22px;margin:0}.muted{color:#6b7280;font-size:12px}.row{display:flex;justify-content:space-between;gap:16px}
table{width:100%;border-collapse:collapse;margin-top:6px}td,th{padding:7px 4px;border-bottom:1px solid #e5e7eb;text-align:left;font-size:13px}
th{color:#6b7280;font-weight:600}td.r,th.r{text-align:right}h2{font-size:14px;margin:20px 0 0}
.tot td{border:0;font-weight:700}.grand td{font-size:16px;border-top:2px solid #111827}
.note{color:#6b7280;font-size:11px}</style></head><body>
<div class="row"><div><h1>${esc(b.garage.name)}</h1><div class="muted">${esc(b.garage.address ?? '')}${b.garage.phone ? ' · ' + esc(b.garage.phone) : ''}</div></div>
<div style="text-align:right"><div style="font-size:18px;font-weight:700">${b.heading ?? 'බිල්පත'}</div><div class="muted">${esc(b.number)} · ${day(b.issuedAt)}</div></div></div>
<div class="row" style="margin-top:18px"><div><div class="muted">පාරිභෝගිකයා</div>${esc(b.customer.name)}${b.customer.phone ? '<br>' + esc(b.customer.phone) : ''}</div>
<div style="text-align:right"><div class="muted">වාහනය</div>${esc(b.vehicle)}</div></div>
${b.sections
  .map(
    (s) => `<h2>${esc(s.title)}</h2><table><tr><th>විස්තරය</th><th class="r">ප්‍රමාණය</th><th class="r">මුදල</th></tr>${s.lines
      .map((l) => `<tr><td>${esc(l.name)}${l.note ? `<div class="note">${esc(l.note)}</div>` : ''}</td><td class="r">${l.qty}</td><td class="r">${l.amountText ?? lkr(l.amount)}</td></tr>`)
      .join('')}</table>`
  )
  .join('')}
${b.noTotals ? '' : `<table style="margin-top:18px"><tr class="tot"><td>වැඩ ගාස්තුව</td><td class="r">${lkr(b.labour)}</td></tr><tr class="tot"><td>කොටස්</td><td class="r">${lkr(b.parts)}</td></tr>${b.fees ? `<tr class="tot"><td>${SOS_FEES_LABEL}</td><td class="r">${lkr(b.fees)}</td></tr>` : ''}
<tr class="tot grand"><td>මුළු මුදල</td><td class="r">${lkr(b.total)}</td></tr></table>`}
${b.warrantyMonths ? `<p class="muted">🛡️ මාස ${b.warrantyMonths} වගකීමක් ඇත.</p>` : ''}
${b.footnotes.map((f) => `<p class="muted">${esc(f)}</p>`).join('')}
<p class="note">OnGarage app එක හරහා සකස් කළ ලේඛනයකි.</p></body></html>`;

/** The same bill as plain text (the fallback when a PDF can't be made). */
export const billText = (b: BillDocument): string =>
  [
    `${b.garage.name} · ${b.heading ?? 'බිල්පත'} ${b.number} · ${day(b.issuedAt)}`,
    `${b.customer.name} · ${b.vehicle}`,
    ...b.sections.flatMap((s) => [`— ${s.title}`, ...s.lines.map((l) => `  ${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}: ${l.amountText ?? lkr(l.amount)}${l.note ? ` (${l.note})` : ''}`)]),
    ...(b.noTotals ? [] : [`වැඩ ගාස්තුව ${lkr(b.labour)} · කොටස් ${lkr(b.parts)}${b.fees ? ` · ${SOS_FEES_LABEL} ${lkr(b.fees)}` : ''}`, `මුළු මුදල ${lkr(b.total)}`]),
    ...(b.warrantyMonths ? [`මාස ${b.warrantyMonths} වගකීමක්`] : []),
    ...b.footnotes,
  ].join('\n');
