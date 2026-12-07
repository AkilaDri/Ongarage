import { useCallback } from 'react';
import type { Bid, RepairJob } from '@ongarage/shared';
import { garageProfileContent } from '../constants/garageProfile';
import { agreedBidPrice, bidDeal } from '../utils/bidDeal';
import { garageForBid } from './GarageReviewsSheet';
import { useUsedGarages } from './GarageHistory';

/**
 * The one price a bid is shown at, everywhere: what this owner pays. Before accepting, with the offer they would get; for the accepted bid, with the
 * offer it was accepted with. Sorting and "lowest" use the same figure, so they never disagree with what is on screen.
 */
export const useBidPrice = () => {
  const usedGarage = useUsedGarages();
  return useCallback(
    (bid: Bid, job?: RepairJob) => {
      if (job?.acceptedBidId === bid.id) return agreedBidPrice(job, bid);
      const garage = garageForBid(bid);
      return bid.price - (bidDeal(bid, garageProfileContent(garage).offers, usedGarage(garage))?.amount ?? 0);
    },
    [usedGarage]
  );
};
