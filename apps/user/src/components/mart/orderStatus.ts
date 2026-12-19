import { money, MART_PICKUP_STAGES, MART_DELIVERY_STAGES } from '@ongarage/shared';
import type { MartPurchase, PurchaseStage } from '../../context/MartContext';
import { awaitsOwner, preparingText, riderText } from './TransferStep';

/** Where one order has got to, in a line, and whether it is the owner's turn: the same words on Home and on the job card. */
export const orderStatus = (p: MartPurchase, now = Date.now()): { text: string; yours: boolean } => {
  const to = p.delivery?.toGarage ?? p.delivery?.toPlace ?? 'ඔබ';
  if (p.stage === 'arrived') return { text: p.delivery?.paidAt ? '🚪 කොටස ළඟා විය · පරීක්ෂා කරන්න' : '🚪 රියදුරු පැමිණ ඇත · පරීක්ෂා කර ගෙවන්න', yours: true };
  if (p.stage === 'ready') return { text: '🏪 කවුන්ටරයේ සූදානම් · ගොස් ගන්න', yours: true };
  if (p.stage === 'dispatched') return { text: `🛵 ${to} වෙත එමින් · ${riderText(p, now)}`, yours: false };
  if (p.delivery) return { text: preparingText(p), yours: awaitsOwner(p) };
  return { text: '⏳ වෙළඳසැල කොටස සූදානම් කරමින්', yours: false };
};

const PICKUP: PurchaseStage[] = MART_PICKUP_STAGES;
const DELIVERY: PurchaseStage[] = MART_DELIVERY_STAGES;

/**
 * The same, laid out for Home's notice: the state as a headline, at most one hint, how far along, and the owner's action if it is their turn.
 * `due` is the whole order's amount, for a transfer.
 */
export const orderNotice = (p: MartPurchase, due: number, now = Date.now()): { icon: string; title: string; hint?: string; action?: string; step: number; steps: number } => {
  const d = p.delivery;
  const steps = p.purchase.fulfilment === 'delivery' ? DELIVERY : PICKUP;
  const at = { step: Math.max(0, steps.indexOf(p.stage)), steps: steps.length };
  const toGarage = !!d?.toGarage;
  if (p.stage === 'arrived') return { ...at, icon: '🚪', title: d?.paidAt ? 'කොටස ළඟා විය' : 'රියදුරු පැමිණ ඇත', hint: d?.paidAt ? undefined : 'පරීක්ෂා කළ පසු ගෙවන්න', action: 'පරීක්ෂා' };
  if (p.stage === 'ready') return { ...at, icon: '🏪', title: 'කවුන්ටරයේ සූදානම්', hint: 'පරීක්ෂා කළ පසු ගෙවන්න', action: 'ගන්න' };
  if (p.stage === 'dispatched') {
    const hint = d?.flash ? (d.flash.by === 'owner' ? 'රියදුරු PickMe හි බලන්න' : 'PickMe Flash') : d ? `මිනිත්තු ${Math.max(1, Math.round((d.etaAt - now) / 60000))}කින්` : undefined;
    return { ...at, icon: '🛵', title: toGarage ? 'ගරාජයට එමින්' : 'ඔබ වෙත එමින්', hint };
  }
  if (d) {
    if (d.payWay === 'transfer' && !d.paidAt) return { ...at, icon: '🏦', title: `${money(due)} ගෙවිය යුතුයි`, hint: 'ගෙවූ පසු කොටස එවයි', action: 'ගෙවන්න' };
    if (d.flash?.bookedAt) return { ...at, icon: '🛵', title: 'රියදුරු වෙළඳසැලට එමින්', hint: d.flash.vehicleNo };
    if (d.flash?.packedAt) return d.flash.by === 'owner' ? { ...at, icon: '📦', title: 'ඇසුරුම් කර සූදානම්', hint: 'PickMe Flash එකක් ගෙන්වන්න', action: 'Book' } : { ...at, icon: '📦', title: 'ඇසුරුම් කර සූදානම්', hint: 'වෙළඳසැල Flash ගෙන්වයි' };
  }
  return { ...at, icon: '⏳', title: 'වෙළඳසැල සූදානම් කරයි' };
};
