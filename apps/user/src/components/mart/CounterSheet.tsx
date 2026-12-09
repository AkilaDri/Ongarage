import { outline } from '../../utils/material';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, money, themedStyles } from '@ongarage/shared';
import { useMart, type MartPurchase } from '../../context/MartContext';
import { FlowButton } from '../FlowButton';
import { Sheet } from '../Sheet';

const REASONS = ['වෙනස් කොටසක්', 'හානියට පත්වී ඇත', 'ගණන මදි', 'මිල වෙනස්', 'වෙනත් හේතුවක්'];

/**
 * The part is in the owner's hands (counter or door). An owner can tell whether it looks like the one in the picture and whether the label and count match,
 * so that is the one question; the fitment itself is the garage's check. Nothing unpaid is paid until they accept it; turning it down reopens the request.
 */
export const CounterSheet: React.FC<{ item: MartPurchase | null; onClose: () => void }> = ({ item, onClose }) => {
  const { buy, reject } = useMart();
  const [shown, setShown] = useState<MartPurchase | null>(item);
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setShown(item);
    setRejecting(false);
  }, [item]);

  if (!shown) return null;
  const p = shown;
  const delivered = p.purchase.fulfilment === 'delivery';
  const paid = !!p.delivery?.paidAt;
  const due = p.offer.total ? p.offer.total + (p.delivery?.fee ?? 0) : 0;
  const photo = p.brief.photos?.[0];
  const job = p.purchase.jobRef;

  const accept = () => {
    buy(p.purchase.id);
    onClose();
  };
  const turnDown = (reason: string) => {
    reject(p.purchase.id, reason);
    onClose();
  };

  return (
    <Sheet
      visible={!!item}
      title={rejecting ? 'මොකක්ද වැරැද්ද?' : photo ? 'මේ වගේද?' : 'කොටස හරිද?'}
      subtitle={`${p.offer.shop.name} · ${p.brief.name}`}
      onClose={onClose}
      footer={
        rejecting ? (
          <FlowButton label="ආපසු" variant="ghost" onPress={() => setRejecting(false)} />
        ) : (
          <View style={styles.footer}>
            <FlowButton label="හරි, ගැළපේ" icon="✓" variant="success" detail={paid ? undefined : due ? `${money(due)} ගෙවන්න` : undefined} onPress={accept} a11y="The part is right" />
            <FlowButton label="නොගැළපේ" variant="ghost" onPress={() => setRejecting(true)} a11y="The part is not right" />
          </View>
        )
      }
    >
      {rejecting ? (
        <>
          {REASONS.map((r) => (
            <Pressable key={r} style={styles.reason} onPress={() => turnDown(r)} accessibilityLabel={`Reject: ${r}`}>
              <Text style={styles.reasonText}>{r}</Text>
            </Pressable>
          ))}
          <Text style={styles.sub}>{paid ? 'වෙළඳසැල ඔබේ මුදල ආපසු දිය යුතුයි.' : 'ඔබ ගෙවන්නේ නැත.'}</Text>
        </>
      ) : (
        <>
          {!!photo && (
            <View style={styles.photoBox}>
              <Image source={{ uri: photo }} style={styles.photo} resizeMode="contain" accessibilityLabel="The part to compare with" />
              <Text style={styles.caption}>{job ? `${job.garage.name} එවූ ඡායාරූපය` : 'ඔබ එවූ ඡායාරූපය'}</Text>
            </View>
          )}
          {/* The two things readable off the box. */}
          <View style={styles.facts}>
            <View style={styles.fact}>
              <Text style={styles.factLabel}>ගණන</Text>
              <Text style={styles.factValue}>{p.offer.qty}</Text>
            </View>
            {!!p.brief.partNo && (
              <View style={styles.fact}>
                <Text style={styles.factLabel}>කොටස් අංකය</Text>
                <Text style={styles.factValue} selectable>{p.brief.partNo}</Text>
              </View>
            )}
          </View>
          <Text style={styles.sub}>{job ? `${job.garage.name} ද මෙය පරීක්ෂා කරයි · දින 7ක් ඇතුළත ආපසු දිය\u00a0හැක.` : 'දින 7ක් ඇතුළත ආපසු දිය හැක.'}</Text>
          {!delivered && <Text style={styles.sub}>වෙළඳසැලට කේතය කියන්න: {p.purchase.code.slice(0, 3)} {p.purchase.code.slice(3)}</Text>}
        </>
      )}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    footer: { gap: 8 },
    photoBox: { gap: 6, alignItems: 'center' },
    photo: { width: '100%', height: 220, borderRadius: 22, backgroundColor: Colors.subtleFill },
    caption: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    facts: { flexDirection: 'row', gap: 10 },
    fact: { flexGrow: 1, gap: 2, padding: 14, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    factLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    factValue: { fontSize: 18, lineHeight: 26, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    reason: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    reasonText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
