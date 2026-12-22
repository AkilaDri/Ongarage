import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, FONTS, money, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { Sheet } from '../Sheet';
import { resolveGet, SendChoice, WhereChoice, type GetChoice, type GetContext } from './PartDestination';

export type CheckoutItem = { name: string; qty: number; price: number };

/** Getting the chosen parts: where they go and, for a part that is sent, who books the Flash or how the shop is paid. Two short steps in one sheet. */
export const PartCheckout: React.FC<{
  visible: boolean;
  shopName: string;
  items: CheckoutItem[];
  context: Omit<GetContext, 'workshop'>;
  onClose: () => void;
  onConfirm: (choice: ReturnType<typeof resolveGet>) => void;
}> = ({ visible, shopName, items, context, onClose, onConfirm }) => {
  const { profile } = useGarage();
  const [get, setGet] = useState<GetChoice>({});
  const [step, setStep] = useState<'where' | 'send'>('where');
  useEffect(() => {
    if (!visible) return;
    setGet({});
    setStep('where');
  }, [visible]);

  const ctx = { ...context, workshop: profile.name };
  const choice = resolveGet(get, ctx);
  const sent = choice.fulfilment === 'delivery';
  const sum = items.reduce((t, i) => t + i.price, 0);
  const total = context.priced ? money(sum + choice.fee) : 'මිල කවුන්ටරයේදී';
  const last = step === 'send' || !sent;
  const where = choice.to === 'workshop' ? 'වර්ක්ෂොප් එකට' : 'කවුන්ටරයෙන්';

  return (
    <Sheet
      visible={visible}
      title={shopName}
      subtitle={step === 'where' ? 'කොටස යා යුත්තේ කොහාටද?' : choice.flash ? 'Flash book කරන්නේ කවුද?' : 'ගෙවන්නේ කොහොමද?'}
      onClose={onClose}
      footer={
        last ? (
          <ActionButton label={`වෙන් කරන්න · ${total}`} icon="🔒" variant="primary" onPress={() => onConfirm(choice)} />
        ) : (
          <ActionButton label="ඊළඟ ›" variant="primary" onPress={() => setStep('send')} />
        )
      }
    >
      {items.map((i) => (
        <View key={i.name} style={styles.line}>
          <Text style={styles.name}>{i.name} ×{i.qty}</Text>
          <Text style={styles.price}>{i.price ? money(i.price) : 'කවුන්ටරයේදී'}</Text>
        </View>
      ))}
      {step === 'where' ? <WhereChoice {...ctx} value={get} onChange={setGet} /> : <SendChoice {...ctx} value={get} onChange={setGet} />}
      <Text style={styles.hint}>{where} · {total}</Text>
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
    name: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    price: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.successText },
    hint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  }),
);
