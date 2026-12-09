import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, money, themedStyles } from '@ongarage/shared';
import { useUserLocation } from '../../context/LocationContext';
import { neededByText } from '../../utils/jobParts';
import { BookingShell } from '../BookingShell';
import { FlowButton } from '../FlowButton';
import { FlowStepCard } from '../FlowStepCard';
import { Toast } from '../Toast';
import { resolveGet, SendChoice, WhereChoice, type GetChoice, type GetContext } from './PartDestination';

export type CheckoutItem = { name: string; qty: number; price: number; warrantyMonths?: number };

/**
 * Getting the chosen parts, one question to a screen: check the choice (left out when the cart already did that), say where they go,
 * and only for parts that are sent, who books the Flash or how the shop is paid.
 */
export const PartCheckout: React.FC<{
  visible: boolean;
  shopName: string;
  items: CheckoutItem[];
  context: Omit<GetContext, 'here'>;
  review?: boolean;
  neededBy?: number;
  note?: React.ReactNode;
  onClose: () => void;
  onConfirm: (choice: ReturnType<typeof resolveGet>) => void;
}> = ({ visible, shopName, items, context, review = true, neededBy, note, onClose, onConfirm }) => {
  const user = useUserLocation();
  const [get, setGet] = useState<GetChoice>({});
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!visible) return;
    setGet({});
    setIndex(0);
  }, [visible]);

  const ctx = { ...context, here: user.address };
  const choice = resolveGet(get, ctx);
  const sent = choice.fulfilment === 'delivery';
  const steps = [...(review ? ['review'] : []), 'where', ...(sent ? ['send'] : [])];
  const names: Record<string, string> = { review: 'තහවුරු කරන්න', where: 'ලබා ගැනීම', send: choice.flash ? 'PickMe Flash' : 'ගෙවීම' };
  const at = Math.min(index, steps.length - 1);
  const step = steps[at];
  const last = at === steps.length - 1;
  const sum = items.reduce((t, i) => t + i.price, 0);
  const total = context.priced ? money(sum + choice.fee) : 'මිල කවුන්ටරයේදී';
  const where = choice.to === 'garage' ? 'ගරාජයට' : choice.to === 'me' ? 'මා වෙත' : 'මම ගන්නවා';

  return (
    <BookingShell
      visible={visible}
      title={shopName}
      icon="🛒"
      steps={steps.map((s) => names[s])}
      step={at}
      onStep={setIndex}
      onBack={at > 0 ? () => setIndex(at - 1) : undefined}
      onClose={onClose}
      overlay={<Toast />}
      footer={
        last ? (
          <FlowButton label="වෙන් කරන්න" detail={`${total} · ${where}`} onPress={() => onConfirm(choice)} />
        ) : (
          <FlowButton label={step === 'review' ? '✓ තහවුරු කරන්න ›' : 'ඊළඟ ›'} onPress={() => setIndex(at + 1)} />
        )
      }
    >
      {step === 'review' && (
        <FlowStepCard step={1} title="ඔබේ තේරීම" done optional>
          {items.map((i) => (
            <View key={i.name} style={styles.line}>
              <View style={styles.flex1}>
                <Text style={styles.name}>{i.name} ×{i.qty}</Text>
                {i.warrantyMonths !== undefined && <Text style={styles.text}>{i.warrantyMonths ? `වගකීම මාස ${i.warrantyMonths}` : 'වගකීමක් නැත'}</Text>}
              </View>
              <Text style={styles.price}>{i.price ? money(i.price) : 'කවුන්ටරයේදී'}</Text>
            </View>
          ))}
          {!!neededBy && <Text style={styles.due}>⏰ ගරාජයට අවශ්‍යයි: {neededByText(neededBy)}</Text>}
          {note}
        </FlowStepCard>
      )}
      {step === 'where' && (
        <FlowStepCard step={2} title="කොටස යා යුත්තේ කොහාටද?" done optional>
          <WhereChoice {...ctx} value={get} onChange={setGet} />
        </FlowStepCard>
      )}
      {step === 'send' && (
        <FlowStepCard step={3} title={choice.flash ? 'Flash book කරන්නේ කවුද?' : 'ගෙවන්නේ කොහොමද?'} done optional>
          <SendChoice {...ctx} value={get} onChange={setGet} />
        </FlowStepCard>
      )}
    </BookingShell>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, minWidth: 0 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#eef0f3' },
    name: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    price: { fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.success },
    due: { fontSize: 13, lineHeight: 20, padding: 12, borderRadius: 16, overflow: 'hidden', fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#fdd663' : '#b45309', backgroundColor: 'rgba(245, 158, 11, 0.14)' },
  })
);
