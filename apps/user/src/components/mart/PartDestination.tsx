import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, money, themedStyles, type PickedLocation } from '@ongarage/shared';
import { useUserLocation } from '../../context/LocationContext';
import { SOSMapPickerScreen } from '../../screens/SOSMapPickerScreen';
import type { DeliveryPlan, FlashBy } from '../../context/MartContext';
import { martInk, martSwap } from '../../utils/martInk';
import { outline } from '../../utils/material';

export type GetChoice = { to?: 'garage' | 'pickup' | 'me'; pay?: DeliveryPlan['payWay']; place?: PickedLocation; by?: FlashBy };

/** Further than this a bike courier is not offered. */
const FLASH_MAX_KM = 30;

export type GetContext = {
  /** The garage waiting for the part (job parts only). */
  garage?: string;
  /** The shop's own rider; without one a nearby shop's part can go by PickMe Flash. */
  delivery?: { fee: number; etaMin: number };
  /** How far the shop is. */
  km: number;
  /** The owner is waiting at the garage. */
  atGarage?: boolean;
  /** An unpriced part cannot be transferred for in advance. */
  priced: boolean;
  /** Where "to me" goes until the owner picks another place. */
  here: string;
};

/** The choice as it stands, with the defaults filled in: a job part goes to the garage, and is paid for by transfer unless the owner is there to receive it. */
export const resolveGet = (c: GetChoice, x: GetContext) => {
  const flash = !x.delivery && x.priced && x.km <= FLASH_MAX_KM;
  const to = !x.delivery && !flash ? 'pickup' : c.to ?? (x.garage ? 'garage' : 'pickup');
  const fulfilment = to === 'pickup' ? ('pickup' as const) : ('delivery' as const);
  const pay: DeliveryPlan['payWay'] = flash && fulfilment === 'delivery' ? 'transfer' : !x.priced ? 'arrival' : c.pay ?? (to === 'garage' && x.atGarage ? 'arrival' : 'transfer');
  const plan: DeliveryPlan | undefined =
    fulfilment === 'delivery' ? { payWay: pay, flash: flash ? c.by ?? 'owner' : undefined, ...(to === 'garage' ? { toGarage: x.garage } : { toPlace: c.place?.address ?? x.here }) } : undefined;
  return { to, pay, fulfilment, plan, flash, by: c.by ?? 'owner', fee: fulfilment === 'delivery' ? x.delivery?.fee ?? 0 : 0 };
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
  const user = useUserLocation();
  const [mapOpen, setMapOpen] = useState(false);
  const { to, flash } = resolveGet(value, x);
  const { garage, delivery } = x;
  const canSend = !!delivery || flash;
  const hand = garage ? 'ඉන්පසු ගරාජයට ඔබ භාර දෙන්න' : '';
  const how = delivery ? `වෙළඳසැලේ රියදුරා · ${delivery.fee ? `+${money(delivery.fee)}` : 'නොමිලේ'}` : 'PickMe Flash';

  return (
    <View style={styles.wrap}>
      {!!garage && canSend && <Option on={to === 'garage'} title={`🔧 ${garage} වෙත`} text={how} label="Send to the garage" onPress={() => onChange({ ...value, to: 'garage' })} />}
      <Option on={to === 'pickup'} title="🏪 මම ගොස් ගන්නවා" text={hand || 'කවුන්ටරයේදී බලා ගෙවන්න'} label="Collect from the shop" onPress={() => onChange({ ...value, to: 'pickup' })} />
      {canSend && <Option on={to === 'me'} title="📍 මා වෙත" text={[how, hand].filter(Boolean).join(' · ')} label="Send to me" onPress={() => onChange({ ...value, to: 'me' })} />}
      {to === 'me' && (
        <Pressable style={styles.place} onPress={() => setMapOpen(true)} accessibilityRole="button" accessibilityLabel="Change the delivery place">
          <Text style={[styles.text, styles.flex1]} numberOfLines={2}>📍 {value.place?.address ?? user.address}</Text>
          <Text style={styles.link}>වෙනස් කරන්න</Text>
        </Pressable>
      )}
      {mapOpen && (
        <Modal visible animationType="slide" onRequestClose={() => setMapOpen(false)}>
          <SOSMapPickerScreen
            initialLocation={value.place ?? null}
            onConfirm={(place) => {
              onChange({ ...value, place });
              setMapOpen(false);
            }}
            onClose={() => setMapOpen(false)}
            title="කොටස එවිය යුතු තැන තෝරන්න"
            pinLabel="📦  මෙතැනටද?"
            confirmLabel="මෙතැනට එවන්න"
            accent={{ color: martInk(), stops: [{ offset: '0', color: martInk() }, { offset: '1', color: martInk() }] }}
          />
        </Modal>
      )}
    </View>
  );
};

/** Step, only for a part that is sent: who books the Flash, or how the shop's own rider is paid. */
export const SendChoice: React.FC<ChoiceProps> = ({ value, onChange, ...x }) => {
  const { to, pay, flash, by } = resolveGet(value, x);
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
      <Option on={pay === 'arrival'} title="💵 ලැබුණු විට ගෙවන්න" text={to === 'garage' ? 'ඔබ ගරාජයේ සිටිය යුතුයි' : 'ඔබ එතැන සිටිය යුතුයි'} label="Pay on arrival" onPress={() => onChange({ ...value, pay: 'arrival' })} />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    flex1: { flex: 1, minWidth: 0 },
    option: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: outline(), backgroundColor: Colors.bgCard },
    on: { borderColor: martSwap('#fcd535'), backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eaf1fc') },
    tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    tickOn: { borderColor: martSwap('#1c69d4'), backgroundColor: martSwap('#1c69d4') },
    tickMark: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    title: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    place: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: martInk() },
  })
);
