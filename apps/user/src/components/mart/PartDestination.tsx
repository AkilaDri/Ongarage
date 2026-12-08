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

type Context = {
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
export const resolveGet = (c: GetChoice, x: Context) => {
  const flash = !x.delivery && x.priced && x.km <= FLASH_MAX_KM;
  const to = !x.delivery && !flash ? 'pickup' : c.to ?? (x.garage ? 'garage' : 'pickup');
  const fulfilment = to === 'pickup' ? ('pickup' as const) : ('delivery' as const);
  const pay: DeliveryPlan['payWay'] = flash && fulfilment === 'delivery' ? 'transfer' : !x.priced ? 'arrival' : c.pay ?? (to === 'garage' && x.atGarage ? 'arrival' : 'transfer');
  const plan: DeliveryPlan | undefined =
    fulfilment === 'delivery' ? { payWay: pay, flash: flash ? c.by ?? 'owner' : undefined, ...(to === 'garage' ? { toGarage: x.garage } : { toPlace: c.place?.address ?? x.here }) } : undefined;
  return { to, pay, fulfilment, plan, flash, by: c.by ?? 'owner', fee: fulfilment === 'delivery' ? x.delivery?.fee ?? 0 : 0 };
};

/** Where the part should go and, when it is sent, how the shop is paid. */
export const PartDestination: React.FC<Context & { value: GetChoice; onChange: (c: GetChoice) => void; a11y?: string }> = ({ value, onChange, a11y = '', ...x }) => {
  const user = useUserLocation();
  const [mapOpen, setMapOpen] = useState(false);
  const { to, pay, flash, by } = resolveGet(value, x);
  const canSend = !!x.delivery || flash;
  const { garage, delivery } = x;
  const then = garage ? `ඉන්පසු ${garage} වෙත ඔබ භාර දිය යුතුයි` : '';
  const fee = delivery ? `වෙළඳසැලේ රියදුරා · ${delivery.fee ? `+${money(delivery.fee)}` : 'නොමිලේ'} · මිනිත්තු ${delivery.etaMin}ක් පමණ` : 'PickMe Flash · ගාස්තුව PickMe අනුව';

  const option = (key: string, on: boolean, title: string, text: string, label: string, press: () => void) => (
    <Pressable key={key} style={[styles.option, on && styles.on]} onPress={press} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${label}${a11y}`}>
      <Text style={styles.title}>{`${on ? '✓ ' : ''}${title}`}</Text>
      {!!text && <Text style={styles.text}>{text}</Text>}
    </Pressable>
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.head}>කොටස යා යුත්තේ කොහාටද?</Text>
      {!!garage && canSend && option('garage', to === 'garage', `🔧 ${garage} වෙත එවන්න`, fee, 'Send to the garage', () => onChange({ ...value, to: 'garage' }))}
      {option('pickup', to === 'pickup', '🏪 මම ගොස් ගන්නවා', ['කොටස බලා කවුන්ටරයේදී ගෙවන්න', then].filter(Boolean).join(' · '), 'Collect from the shop', () => onChange({ ...value, to: 'pickup' }))}
      {canSend && option('me', to === 'me', '📍 මා වෙත එවන්න', [fee, then].filter(Boolean).join(' · '), 'Send to me', () => onChange({ ...value, to: 'me' }))}
      {to === 'me' && (
        <Pressable style={styles.place} onPress={() => setMapOpen(true)} accessibilityRole="button" accessibilityLabel={`Change the delivery place${a11y}`}>
          <Text style={[styles.text, styles.flex1]} numberOfLines={2}>📍 {value.place?.address ?? user.address}</Text>
          <Text style={styles.link}>වෙනස් කරන්න</Text>
        </Pressable>
      )}
      {to !== 'pickup' && flash && (
        <>
          <Text style={styles.head}>PickMe Flash book කරන්නේ කවුද?</Text>
          {option('by-owner', by === 'owner', '🙋 මම', 'රියදුරු PickMe හි බලන්න · ගාස්තුව PickMe හරහා ගෙවන්න', 'I book the Flash', () => onChange({ ...value, by: 'owner' }))}
          {option('by-shop', by === 'shop', '🏪 වෙළඳසැල', 'රියදුරුගේ විස්තර මෙහි පෙන්වයි · ගාස්තුව වෙළඳසැල සමඟ chat හි එකඟ වන්න', 'The shop books the Flash', () => onChange({ ...value, by: 'shop' }))}
          <Text style={styles.text}>🏦 කොටසේ මිල එවන්න කලින් bank transfer කළ යුතුයි.</Text>
        </>
      )}
      {to !== 'pickup' && !flash && (
        <>
          <Text style={styles.head}>ගෙවන්නේ කොහොමද?</Text>
          {x.priced && option('transfer', pay === 'transfer', '🏦 එවන්න කලින් bank transfer', 'වෙළඳසැලට · නොගැළපේ නම් දින 7ක් ඇතුළත ආපසු', 'Pay by bank transfer', () => onChange({ ...value, pay: 'transfer' }))}
          {option('arrival', pay === 'arrival', '💵 ලැබුණු විට බලා ගෙවන්න', to === 'garage' ? 'එවිට ඔබ ගරාජයේ සිටිය යුතුයි' : 'එවිට ඔබ එතැන සිටිය යුතුයි', 'Pay on arrival', () => onChange({ ...value, pay: 'arrival' }))}
        </>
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

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 8 },
    flex1: { flex: 1, minWidth: 0 },
    head: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    option: { minHeight: 48, justifyContent: 'center', gap: 2, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 2, borderColor: outline(), backgroundColor: Colors.bgCard },
    on: { borderColor: martInk(), backgroundColor: getThemeMode() === 'dark' ? 'rgba(138, 180, 248, 0.16)' : martSwap('#eff6ff') },
    title: { fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    text: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    place: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: martInk() },
  })
);
