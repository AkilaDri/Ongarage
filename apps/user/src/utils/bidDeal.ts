import type { Bid, RepairJob } from '@ongarage/shared';
import { offerForOwner, type GarageOffer } from '../constants/garageProfile';

/** What accepting a bid takes off, or adds. A discount is on the work only: a far garage's travel fee is not reduced. */
export const bidDeal = (bid: Bid, offers: GarageOffer[], usedBefore: boolean) => {
  const o = offerForOwner(offers, usedBefore);
  if (!o) return undefined;
  return { title: o.title, icon: o.icon, amount: o.percent ? Math.round(((bid.price - (bid.travelFee ?? 0)) * o.percent) / 100) : 0, warrantyMonths: o.warrantyMonths ?? 0 };
};

const acceptedOffer = (job: RepairJob, bid: Bid) => (job.acceptedBidId === bid.id ? job.booking?.offer : undefined);

/** The price agreed with the garage: the bid, less the offer it was accepted with. */
export const agreedBidPrice = (job: RepairJob, bid: Bid) => bid.price - (acceptedOffer(job, bid)?.amount ?? 0);

/** The warranty agreed, with the months an offer added. */
export const agreedBidWarranty = (job: RepairJob, bid: Bid) => bid.warrantyMonths + (acceptedOffer(job, bid)?.warrantyMonths ?? 0);
