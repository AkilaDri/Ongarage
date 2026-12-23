import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, money, themedStyles } from '@ongarage/shared';
import type { DeliveryPlan, FlashBy } from '../../context/MartContext';
import { outline } from '../../utils/material';
import { MART_FOREST, MART_GREEN } from './martPalette';

/** Where a garage's part goes: its own workshop, or collected at the shop counter (by the garage or a technician). */
export type GetChoice = { to?: 'workshop' | 'pickup'; pay?: DeliveryPlan['payWay']; by?: FlashBy };

/** Further than this a bike courier is not offered. */
const FLASH_MAX_KM = 30;

export type GetContext = {
  /** The shop's own rider; without one a nearby shop's part can go by PickMe Flash. */
  delivery?: { fee: number; etaMin: number };
  km: number;
  /** An unpriced part cannot be transferred for in advance. */
  priced: boolean;
  /** The garage's workshop, as the place the part is sent to. */
  workshop: string;
};

/** The choice as it stands, with defaults: a part is sent to the workshop when the shop can send, paid by transfer first. */
export const resolveGet = (c: GetChoice, x: GetContext) => {
  const flash = !x.delivery && x.priced && x.km <= FLASH_MAX_KM;
  const canSend = !!x.delivery || flash;
  const to = !canSend ? 'pickup' : c.to ?? 'workshop';
  const fulfilment = to === 'pickup' ? ('pickup' as const) : ('delivery' as const);
  const pay: DeliveryPlan['payWay'] = flash && fulfilment === 'delivery' ? 'transfer' : !x.priced ? 'arrival' : c.pay ?? 'transfer';
  const plan: DeliveryPlan | undefined = fulfilment === 'delivery' ? { payWay: pay, flash: flash ? c.by ?? 'owner' : undefined, toPlace: x.workshop } : undefined;
  return { to, pay, fulfilment, plan, flash, by: c.by ?? 'owner', canSend, fee: fulfilment === 'delivery' ? x.delivery?.fee ?? 0 : 0 };
};

type ChoiceProps = GetContext & { value: GetChoice; onChange: (c: GetChoice) => void };

const Option: React.FC<{ on: boolean; title: string; text?: string; label: string; onPress: () => void }> = ({ on, title, text, label, onPress }) => (
  <Pressable style={[styles.option, on && styles.on]} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={label}>
    <View style={styles.flex1}>
      <Text style={styles.title}>{title}</Text>
      {!!text && <Text style={styles.text}>{text}</Text>}
    </View>
    <View style={[styles.tick, on && styles.tickOn]}>{on && <Text style={styles.tickMark}>✓</Text>}</View>
  </Pressable>
);

/** Step: where the part should go. */
export const WhereChoice: React.FC<ChoiceProps> = ({ value, onChange, ...x }) => {
  const { to, canSend } = resolveGet(value, x);
  const how = x.delivery ? `වෙළඳසැලේ රියදුරා · ${x.delivery.fee ? `+${money(x.delivery.fee)}` : 'නොමිලේ'}` : 'PickMe Flash';
  return (
    <View style={styles.wrap}>
      {canSend && <Option on={to === 'workshop'} title={`🔧 ${x.workshop} වෙත`} text={how} label="Send to the workshop" onPress={() => onChange({ ...value, to: 'workshop' })} />}
      <Option on={to === 'pickup'} title="🏪 කවුන්ටරයෙන් ගන්නවා" text="ටෙක්නීෂියන් හෝ ගරාජයෙන් ගොස් ගන්න · කවුන්ටරයේදී බලා ගෙවන්න" label="Collect from the shop counter" onPress={() => onChange({ ...value, to: 'pickup' })} />
    </View>
  );
};

/** Step, only for a part that is sent: who books the Flash, or how the shop's own rider is paid. */
export const SendChoice: React.FC<ChoiceProps> = ({ value, onChange, ...x }) => {
  const { pay, flash, by } = resolveGet(value, x);
  if (flash)
    return (
      <View style={styles.wrap}>
        <Option on={by === 'owner'} title="👤 මම" text="PickMe හි රියදුරු බලන්න · ගාස්තුව එහිම ගෙවන්න" label="I book the Flash" onPress={() => onChange({ ...value, by: 'owner' })} />
        <Option on={by === 'shop'} title="🏪 වෙළඳසැල" text="ගාස්තුව chat හි එකඟ වන්න" label="The shop books the Flash" onPress={() => onChange({ ...value, by: 'shop' })} />
        <Text style={styles.note}>🏦 කොටසේ මිල එවන්න කලින් bank transfer කරන්න.</Text>
      </View>
    );
  return (
    <View style={styles.wrap}>
      {x.priced && <Option on={pay === 'transfer'} title="🏦 කලින් bank transfer" text="නොගැළපේ නම් දින 7ක් ඇතුළත ආපසු" label="Pay by bank transfer" onPress={() => onChange({ ...value, pay: 'transfer' })} />}
      <Option on={pay === 'arrival'} title="💵 ලැබුණු විට ගෙවන්න" text="ගරාජයේ කවුරුන් හෝ කොටස භාර ගත යුතුයි" label="Pay on arrival" onPress={() => onChange({ ...value, pay: 'arrival' })} />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    flex1: { flex: 1, minWidth: 0 },
    option: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: outline(), backgroundColor: Colors.bgCard },
    on: { borderColor: MART_GREEN, backgroundColor: getThemeMode() === 'dark' ? 'rgba(0, 130, 84, 0.16)' : '#e8fdac' },
    tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    tickOn: { borderColor: MART_FOREST, backgroundColor: MART_FOREST },
    tickMark: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  }),
);
