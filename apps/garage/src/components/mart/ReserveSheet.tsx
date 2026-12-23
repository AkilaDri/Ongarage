import React, { useEffect, useState } from 'react';
import type { JobPartsRef, PartBrief, ShopOffer } from '@ongarage/shared';
import { useMart } from '../../context/MartContext';
import { PartCheckout } from './PartCheckout';

/** Reserve an offer: where the part goes (the workshop, or the shop counter) and how it is paid. Nothing is paid in the app. */
export const ReserveSheet: React.FC<{ offer: ShopOffer | null; brief: PartBrief | null; jobRef?: JobPartsRef; onClose: () => void; onReserved: () => void }> = ({ offer, brief, jobRef, onClose, onReserved }) => {
  const { reserve } = useMart();
  const [shown, setShown] = useState<ShopOffer | null>(offer);
  useEffect(() => {
    if (offer) setShown(offer);
  }, [offer]);
  if (!shown || !brief) return null;
  const o = shown;
  return (
    <PartCheckout
      visible={!!offer}
      shopName={o.shop.name}
      items={[{ name: brief.name, qty: o.qty, price: o.unitPrice ? o.total : 0 }]}
      context={{ delivery: o.delivery, km: o.shop.distanceKm, priced: !!o.unitPrice }}
      jobRef={jobRef}
      onClose={onClose}
      onConfirm={(c) => {
        reserve(o.id, c.fulfilment, undefined, c.plan, c.jobRef);
        onReserved();
        onClose();
      }}
    />
  );
};
