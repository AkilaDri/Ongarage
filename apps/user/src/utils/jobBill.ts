import { buildBill, estimateNumber, printBill, SERVICE_CATEGORIES, type Vehicle } from '@ongarage/shared';
import type { OwnerWorkshop } from '../context/WorkshopContext';

/** The numbers of the estimates the owner approved something from: the report's, then each extra's. */
export const approvedEstimates = (w: OwnerWorkshop) => {
  const p = w.progress;
  const main = estimateNumber(w.id, p.diagnosis?.estimateNo);
  return [
    ...(p.diagnosis ? [main] : []),
    ...(p.extras ?? []).flatMap((x, i) => (x.decision?.approvedLineIds.length ? [`${main}-${i + 1}`] : [])),
  ];
};

/**
 * The job's bill as a PDF on the phone's print screen. It is a draft until the owner's code closes the job; the estimates it came from stay as
 * they were approved and are only named on it.
 */
export const printJobBill = (w: OwnerWorkshop, customer: string, vehicle: Vehicle | undefined, onError: (why: string) => void) => {
  const p = w.progress;
  if (!p.handover) return;
  const doc = buildBill({
    id: w.id,
    issuedAt: p.closedAt ?? p.handover.readyAt,
    garage: { name: w.garageName },
    customer: { name: customer },
    vehicle: vehicle ? [vehicle.make, vehicle.model, vehicle.makeYear, vehicle.plate].filter(Boolean).join(' ') : '',
    // A direct booking has no title of its own: the service asked for, else its category, so the agreed line is never blank.
    title: w.title || w.subService || SERVICE_CATEGORIES.find((c) => c.id === w.categoryId)?.name || 'එකඟ වූ ගාස්තුව',
    agreedPrice: w.agreedPrice,
    progress: p,
    warrantyMonths: w.warrantyMonths,
  });
  const estimates = approvedEstimates(w);
  return printBill(
    {
      ...doc,
      heading: p.stage === 'closed' ? 'බිල්පත' : 'බිල්පත (කෙටුම්පත)',
      number: w.receiptNo ?? doc.number,
      footnotes: [...(estimates.length ? [`අනුමත කළ ඇස්තමේන්තු: ${estimates.join(', ')}`] : []), ...doc.footnotes],
    },
    onError
  );
};
