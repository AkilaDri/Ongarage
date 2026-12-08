import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, DEFAULT_COMMISSION_PERCENT, FONTS, martShop, ReferralBadge, referralDisclosure, themedStyles, type JobPartsRef, type PartBrief, type ShopOffer } from '@ongarage/shared';
import { useMart } from '../../context/MartContext';
import { useWorkshops } from '../../context/WorkshopContext';
import { PartCheckout } from './PartCheckout';

/** Reserve an offer: the same steps as everywhere else a part is bought. Nothing is paid in the app. */
export const ReserveSheet: React.FC<{ offer: ShopOffer | null; brief: PartBrief | null; jobRef?: JobPartsRef; onClose: () => void; onReserved: () => void }> = ({ offer, brief, jobRef, onClose, onReserved }) => {
  const { reserve } = useMart();
  const { workshops } = useWorkshops();
  const [shown, setShown] = useState<ShopOffer | null>(offer);
  useEffect(() => {
    if (offer) setShown(offer);
  }, [offer]);

  if (!shown || !brief) return null;
  const o = shown;
  const referred = !!jobRef && jobRef.recommendedShopIds.includes(o.shop.id);

  return (
    <PartCheckout
      visible={!!offer}
      shopName={o.shop.name}
      items={[{ name: brief.name, qty: o.qty, price: o.unitPrice ? o.total : 0, warrantyMonths: o.warrantyMonths }]}
      context={{ garage: jobRef?.garage.name, atGarage: !!jobRef && !!workshops[jobRef.bookingId]?.progress.stays, delivery: o.delivery, km: o.shop.distanceKm, priced: !!o.unitPrice }}
      note={
        referred && (
          <View style={styles.disclosure}>
            <ReferralBadge garageName={jobRef!.garage.name} />
            <Text style={styles.sub}>{referralDisclosure(jobRef!.garage.name, martShop(o.shop.id)?.referralPercent ?? DEFAULT_COMMISSION_PERCENT)}</Text>
          </View>
        )
      }
      onClose={onClose}
      onConfirm={(c) => {
        reserve(o.id, c.fulfilment, undefined, c.plan);
        onReserved();
        onClose();
      }}
    />
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    disclosure: { gap: 6 },
    sub: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
