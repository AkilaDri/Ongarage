import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ActionButton, CloseCode, Colors, FONTS, SOS_CONDITION_SIDES, softCard, softFill, sosTowNow, sosTowOnBill, themedStyles, type SosTow } from '@ongarage/shared';

const money = (n: number) => `රු. ${n.toLocaleString()}`;

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={[styles.text, styles.flex]}>{label}</Text>
    <Text style={styles.strong}>{value}</Text>
  </View>
);

const Hero: React.FC<{ icon: string; title: string; text: string }> = ({ icon, title, text }) => (
  <View style={styles.hero}>
    <Text style={styles.icon}>{icon}</Text>
    <Text style={styles.title}>{title}</Text>
    <Text style={[styles.text, styles.center]}>{text}</Text>
  </View>
);

/** What goes on the garage's final bill from this SOS. */
const OnBill: React.FC<{ tow: SosTow; callout: number }> = ({ tow, callout }) => (
  <View style={styles.card}>
    <Text style={styles.strong}>අවසන් බිලට එකතු වේ</Text>
    <Row label="පැමිණීමේ ගාස්තුව" value={money(callout)} />
    {!!sosTowOnBill(tow) && <Row label="ගරාජයේ ටෝ ගාස්තුව" value={money(sosTowOnBill(tow))} />}
  </View>
);

const HOW: Record<SosTow['move'], (tow: SosTow) => string> = {
  drive: () => 'කාර්මිකයා වාහනය ධාවනය කරගෙන යයි.',
  ownTow: () => 'ගරාජයේ ටෝ වාහනයෙන් ගෙන යයි.',
  contactTow: (t) => `${t.contactName} ටෝ සේවාවෙන් ගෙන යයි.`,
  onGarage: () => 'ඔබ OnGarage ටෝ රථයක් ගත යුතුයි.',
};

/** The technician asks to move the vehicle: how, and what it costs now and later. */
export const MoveApproval: React.FC<{ tow: SosTow; callout: number; garage: string }> = ({ tow, callout, garage }) => (
  <>
    <Hero icon="🔧" title="වාහනය ගරාජයට ගෙන යා යුතුයි" text={`මෙතැන අලුත්වැඩියා කළ නොහැක. ගමනාන්තය: ${garage}.`} />
    <View style={styles.card}>
      <Text style={styles.strong}>{HOW[tow.move](tow)}</Text>
      {tow.move === 'contactTow' && <Row label="ටෝ ගාස්තුව (ඔවුන්ට)" value={money(tow.fee)} />}
      {tow.move === 'ownTow' && <Row label="ටෝ ගාස්තුව (පසුව)" value={money(tow.fee)} />}
      {tow.move === 'onGarage' && <Row label="ඇස්තමේන්තු ටෝ ගාස්තුව" value={money(tow.fee)} />}
      <Row label="පැමිණීමේ ගාස්තුව (පසුව)" value={money(callout)} />
      <View style={styles.divider} />
      <Row label="දැන් ගෙවන මුදල" value={money(sosTowNow(tow))} />
    </View>
    <Text style={styles.text}>
      {sosTowOnBill(tow) ? 'ගරාජයේදී අලුත්වැඩියාව එපා කිවද පැමිණීමේ ගාස්තුව සහ ටෝ ගාස්තුව ගෙවිය යුතුයි.' : 'ගරාජයේදී අලුත්වැඩියාව එපා කිවද පැමිණීමේ ගාස්තුව ගෙවිය යුතුයි.'}
    </Text>
  </>
);

/** An independent tow partner is paid straight away, by the owner, outside the app. */
export const MovePaying: React.FC<{ tow: SosTow }> = ({ tow }) => (
  <>
    <Hero icon="💰" title={`${tow.contactName} වෙත දැන් ගෙවන්න`} text="මුදල් හෝ බැංකු මාරු · යෙදුම මුදල් ගන්නේ නැත" />
    <View style={[styles.card, styles.centered]}>
      <Text style={styles.big}>{money(tow.fee)}</Text>
      <Text style={styles.text}>{tow.contactPhone}</Text>
      <ActionButton label={`${tow.contactName} අමතන්න`} icon="📞" variant="ghost" compact onPress={() => Linking.openURL(`tel:${(tow.contactPhone ?? '').replace(/\s/g, '')}`)} />
    </View>
  </>
);

export const MovePhotos: React.FC<{ mechanic: string }> = ({ mechanic }) => (
  <Hero icon="📷" title="වාහනයේ ඡායාරූප ගනිමින්" text={`${mechanic} ගෙන යාමට පෙර පැති 4 ඡායාරූප ගනී.`} />
);

/** The handover: the four photos, then the code that says "you can take it". */
export const MoveHandover: React.FC<{ tow: SosTow; callout: number; code: string }> = ({ tow, callout, code }) => (
  <>
    <Hero icon="🤝" title="වාහනය භාර දෙන්න" text="ඡායාරූප බලා හරි නම් කේතය දෙන්න." />
    <View style={styles.grid} accessibilityLabel="Condition photos">
      {SOS_CONDITION_SIDES.map((side) => (
        <View key={side} style={styles.tile}>
          <Text style={styles.strong}>{`📷 ${side} ✓`}</Text>
        </View>
      ))}
    </View>
    <View style={styles.centered}>
      <CloseCode code={code} size={190} />
      <Text style={styles.text}>ස්කෑන් කළ නොහැකි නම් මෙම කේතය කාර්මිකයාට කියන්න.</Text>
    </View>
    <View style={styles.card}>
      <Row label="දැන් ගෙවන මුදල" value={money(0)} />
    </View>
    <OnBill tow={tow} callout={callout} />
  </>
);

/** The vehicle is with the garage: the SOS ends and a garage job carries on. */
export const MoveDone: React.FC<{ tow: SosTow; callout: number; garage: string }> = ({ tow, callout, garage }) => (
  <>
    <Hero icon="✓" title="වාහනය භාර දුන්නා" text={`${garage} හි රැකියාවක් ආරම්භ විය. එය “Activity” හි බලන්න.`} />
    <OnBill tow={tow} callout={callout} />
    {tow.move === 'onGarage' && <Text style={styles.text}>වාහනය ගරාජයට ගෙන යාමට OnGarage ටෝ රථයක් ගන්න.</Text>}
  </>
);

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex: { flex: 1 },
      card: { ...softCard(), borderRadius: 16, padding: 16, gap: 8 },
      centered: { alignItems: 'center', gap: 8 },
      center: { textAlign: 'center' },
      row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
      divider: { height: 1, backgroundColor: Colors.subtleBorder },
      hero: { alignItems: 'center', gap: 4, paddingVertical: 8 },
      icon: { fontSize: 24, lineHeight: 32 },
      title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
      strong: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
      text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      big: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.textMain },
      grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
      tile: { width: '48%', flexGrow: 1, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    }),
  { exactType: true }
);
