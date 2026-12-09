import type { PartsFitting } from '@ongarage/shared';

/**
 * Lets a part the owner bought (in OnMart) start a "fit this part" job: the app registers how the post-a-job form opens, the order card calls it.
 */
/** Where the part came from: the order's vehicle (by plate) and the shop, so the job form needs no questions the order already answers. */
export type FittingOrigin = { plate: string; shopName: string };
type Opener = (fitting: PartsFitting, origin?: FittingOrigin) => void;

let opener: Opener | null = null;

export const setFittingOpener = (fn: Opener | null) => {
  opener = fn;
};

export const openFittingJob = (partName: string, origin?: FittingOrigin) => opener?.({ partName, supply: 'owner' }, origin);
