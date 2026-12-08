import type { MartPurchase } from '../../context/MartContext';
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
