import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, getThemeMode, Icon, JobQuote, navy, PhotoStrip, softCard, softFill, themedStyles, VoiceNotePlayer, type IconName } from '@ongarage/shared';
import { money } from '../../utils/format';
import type { SOSRequest } from '../../types';
import { SOS_RED } from './SosRequestCard';

// The pieces of a live SOS job up to arrival, as drawn in docs/garage-home-variations/sos-full (groups 1 to 3).

const first = (name: string) => name.split(' ')[0];
const call = (phone: string) => Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() => undefined);
const sent = (r: SOSRequest) =>
  [r.note ? `“${r.note}”` : '', r.voice ? `🎤 0:${String(r.voice.durationSec).padStart(2, '0')}` : '', r.photos?.length ? `📷 ${r.photos.length}` : ''].filter(Boolean).join(' · ');

/** The navy band of every step without a map: back, whose job and which step, and the chat. */
export const SosBand: React.FC<{ top: number; title: string; sub: string; onBack: () => void; right?: React.ReactNode }> = ({ top, title, sub, onBack, right }) => (
  <View style={[styles.band, { paddingTop: Math.max(24, top) + 12, backgroundColor: navy() }]}>
    <Pressable style={styles.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
      <Icon name="arrow-left" size={20} strokeWidth={2.2} color="#ffffff" />
    </Pressable>
    <View style={styles.flex1}>
      <Text style={styles.bandTitle} numberOfLines={1} accessibilityRole="header">{title}</Text>
      <Text style={styles.bandSub} numberOfLines={1}>{sub}</Text>
    </View>
    {right}
  </View>
);

/** The same two things floating over the map. */
export const SosMapBar: React.FC<{ title: string; sub: string; onBack: () => void }> = ({ title, sub, onBack }) => (
  <>
    <Pressable style={styles.floatBack} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
      <Icon name="arrow-left" size={20} strokeWidth={2.2} color={Colors.textMain} />
    </Pressable>
    <View style={styles.floatPill}>
      <Text style={styles.strong} numberOfLines={1}>{title}</Text>
      <Text style={styles.small} numberOfLines={1}>{sub}</Text>
    </View>
  </>
);

/** The job in one card while someone is chosen or asked: what, where, the call-out fee and what the customer sent. */
export const SosJobSummary: React.FC<{ request: SOSRequest; min: number }> = ({ request: r, min }) => (
  // The inner block keeps the spacing at 12: themedStyles widens the gap of a card itself.
  <View style={styles.card}>
    <View style={styles.inner}>
    <View style={styles.row}>
      <View style={styles.flex1}>
        <Text style={styles.big}>{`${breakdownInfo(r.breakdownId).label} · ${r.vehicle.name}`}</Text>
        <Text style={styles.small}>{`${r.location.address} · ${r.distanceKm} km · මිනි. ${min}`}</Text>
      </View>
      <Text style={styles.money}>{money(r.calloutFee)}</Text>
    </View>
    {!!sent(r) && (
      <View style={styles.quote}>
        <Text style={styles.quoteText}>{sent(r)}</Text>
      </View>
    )}
    </View>
  </View>
);

/** A button with a line icon; `tall` is for a phone held while travelling. */
export const SosButton: React.FC<{ label: string; a11y: string; icon?: IconName; kind?: 'blue' | 'green' | 'soft' | 'dark'; tall?: boolean; grow?: boolean; count?: number; disabled?: boolean; onPress: () => void }> = ({ label, a11y, icon, kind = 'soft', tall, grow, count = 0, disabled, onPress }) => {
  const ink = disabled ? Colors.textMuted : kind === 'soft' ? softInk() : '#ffffff';
  return (
    <Pressable
      style={({ pressed }) => [styles.btn, tall && styles.btnTall, grow && styles.flex1, { backgroundColor: { blue: '#1c69d4', green: '#15803d', dark: navy(), soft: softBlue() }[kind] }, disabled && styles.btnOff, pressed && styles.pressed]}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      accessibilityRole="button"
      accessibilityLabel={a11y}
    >
      {!!icon && <Icon name={icon} size={20} strokeWidth={2.2} color={ink} />}
      <Text style={[styles.btnText, tall && !grow && styles.btnTextTall, { color: ink }]} numberOfLines={1}>{label}</Text>
      {count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
        </View>
      )}
    </Pressable>
  );
};

/** The small text action under the main button. */
export const SosLink: React.FC<{ label: string; a11y: string; quiet?: boolean; onPress: () => void }> = ({ label, a11y, quiet, onPress }) => (
  <Pressable style={({ pressed }) => [styles.link, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y}>
    <Text style={[styles.linkText, quiet && { color: Colors.textMuted }]}>{label}</Text>
  </Pressable>
);

/** The owner is driving (2.1): the minutes, what to fix, and call / message / route within the thumb's reach. */
export const SosDrive: React.FC<{ request: SOSRequest; min: number; km: number; unread: number; onChat: () => void; onRoute: () => void }> = ({ request: r, min, km, unread, onChat, onRoute }) => (
  <>
    <View style={styles.hero}>
      <Text style={styles.eta}>{`මිනි. ${min}`}</Text>
      <Text style={styles.heroSub} numberOfLines={2}>{`${km.toFixed(1)} km · ${r.location.address}`}</Text>
    </View>
    <View style={styles.card}>
      <View>
        <Text style={styles.strong}>{[breakdownInfo(r.breakdownId).label, r.vehicle.name, r.vehicle.plate].filter(Boolean).join(' · ')}</Text>
        {!!sent(r) && <Text style={styles.small} numberOfLines={2}>{sent(r)}</Text>}
      </View>
    </View>
    <View style={styles.buttons}>
      <SosButton grow tall icon="phone" label="අමතන්න" a11y="Call the customer" onPress={() => call(r.customer.phone)} />
      <SosButton grow tall icon="message-circle" label="පණිවිඩ" a11y={`Chat with ${r.customer.name}`} count={unread} onPress={onChat} />
      <SosButton grow tall icon="send" kind="dark" label="මාර්ගය" a11y="Open the route" onPress={onRoute} />
    </View>
  </>
);

/** Almost there (2.2): the route matters less now, so who to look for and what they said take its place. */
export const SosNear: React.FC<{ request: SOSRequest; unread: number; onChat: () => void }> = ({ request: r, unread, onChat }) => {
  const [open, setOpen] = useState<'voice' | 'photos' | null>(null);
  const show = (what: 'voice' | 'photos') => setOpen((now) => (now === what ? null : what));
  return (
    <>
      <View style={styles.card}>
        <View>
          <Text style={styles.big}>{r.customer.name}</Text>
          <Text style={styles.small}>{[r.vehicle.name, r.vehicle.plate].filter(Boolean).join(' · ')}</Text>
        </View>
        {!!r.note && <JobQuote text={r.note} />}
        {(!!r.voice || !!r.photos?.length) && (
          <View style={styles.buttons}>
            {!!r.voice && <SosButton grow label={`▶ 0:${String(r.voice.durationSec).padStart(2, '0')}`} a11y="Show the voice message" onPress={() => show('voice')} />}
            {!!r.photos?.length && <SosButton grow label={`ඡායාරූප ${r.photos.length}`} a11y="Show the photos" onPress={() => show('photos')} />}
          </View>
        )}
        {open === 'voice' && !!r.voice && <VoiceNotePlayer note={r.voice} index={0} compact />}
        {open === 'photos' && !!r.photos?.length && <PhotoStrip photos={r.photos} height={72} />}
      </View>
      <View style={styles.buttons}>
        <SosButton grow tall icon="phone" label="අමතන්න" a11y="Call the customer" onPress={() => call(r.customer.phone)} />
        <SosButton grow tall icon="message-circle" label="පණිවිඩ" a11y={`Chat with ${r.customer.name}`} count={unread} onPress={onChat} />
      </View>
    </>
  );
};

/** Someone else is going (3.1, 3.2): the garage watches the time and the steps, and can call either side. */
export const SosWatch: React.FC<{
  request: SOSRequest;
  min: number;
  km: number;
  acceptedAt: string;
  mechanic: { name: string; phone: string };
  van?: string;
  /** The map, while it is shown. */
  map?: React.ReactNode;
  onMap: () => void;
}> = ({ request: r, min, km, acceptedAt, mechanic, van, map, onMap }) => {
  const steps: { title: string; sub?: string }[] = [
    { title: 'පිළිගත්තා', sub: `${acceptedAt} · ${money(r.calloutFee)} පැමිණීමේ ගාස්තුව` },
    { title: `${first(mechanic.name)} ගමනේ`, sub: van },
    { title: 'පරීක්ෂාව සහ මිල' },
    { title: 'අලුත්වැඩියාව' },
    { title: 'කේතය සහ ගෙවීම' },
  ];
  return (
    <>
      <View style={[styles.card, styles.heroCard]}>
        <Text style={styles.small}>{`${first(r.customer.name)} වෙත පැමිණීමට`}</Text>
        <Text style={styles.eta}>{`මිනි. ${min}`}</Text>
        <Text style={styles.heroSub}>{`${km.toFixed(1)} km ඉතිරියි`}</Text>
      </View>
      <View style={styles.card}>
        {steps.map((s, i) => (
          <View key={s.title} style={styles.step}>
            <View style={[styles.dot, i === 0 && styles.dotDone, i === 1 && styles.dotNow]} />
            <View style={styles.flex1}>
              <Text style={styles.strong}>{s.title}</Text>
              {!!s.sub && <Text style={styles.small}>{s.sub}</Text>}
            </View>
          </View>
        ))}
      </View>
      <View style={styles.buttons}>
        <SosButton grow icon="phone" label={`${first(mechanic.name)} අමතන්න`} a11y="Call technician" onPress={() => call(mechanic.phone)} />
        <SosButton grow icon="phone" label={`${first(r.customer.name)} අමතන්න`} a11y="Call the customer" onPress={() => call(r.customer.phone)} />
      </View>
      <SosLink label={map ? 'සිතියම වසන්න' : 'සිතියමේ බලන්න ›'} a11y={map ? 'Hide the map' : 'See on the map'} onPress={onMap} />
      {!!map && <View style={styles.mapCard}>{map}</View>}
    </>
  );
};

const dark = () => getThemeMode() === 'dark';
/** The pale blue of a secondary button: the usual soft fill is lost on the grey page. */
export const softBlue = () => (dark() ? 'rgba(141, 177, 255, 0.16)' : '#e3eefc');
export const linkBlue = () => (dark() ? '#8db1ff' : '#1c69d4');
const softInk = () => (dark() ? Colors.textMain : '#1c4f9e');
const FLOAT = { shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.16, shadowRadius: 12, elevation: 4 } as const;

/** The inline map's height on the watching screen. */
export const WATCH_MAP_H = 240;

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1, minWidth: 0 },
      pressed: { opacity: 0.8 },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
      band: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 40 },
      back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.14)' },
      bandTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      bandSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.85)' },
      floatBack: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, ...FLOAT },
      floatPill: { flex: 1, minHeight: 48, borderRadius: 26, paddingHorizontal: 16, paddingVertical: 4, justifyContent: 'center', backgroundColor: Colors.bgCard, ...FLOAT },
      card: { ...softCard(), borderRadius: 22, padding: 16, gap: 12 },
      strong: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      big: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      small: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      money: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.successText },
      inner: { gap: 12 },
      quote: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: softFill() },
      quoteText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
      hero: { alignItems: 'center' },
      heroCard: { alignItems: 'center', gap: 4 },
      eta: { fontSize: 40, lineHeight: 56, fontFamily: FONTS.titleBold, color: Colors.textMain },
      heroSub: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, textAlign: 'center' },
      buttons: { flexDirection: 'row', gap: 8 },
      btn: { minHeight: 52, borderRadius: 26, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
      btnTall: { minHeight: 64, gap: 8 },
      btnOff: { backgroundColor: dark() ? '#374151' : '#e5e7eb' },
      btnText: { flexShrink: 1, fontSize: 15, lineHeight: 24, fontFamily: FONTS.bodyBold },
      btnTextTall: { fontSize: 17, lineHeight: 28 },
      badge: { position: 'absolute', top: -4, right: 8, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fcd535' },
      badgeText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
      // Full width, not centred: Android measured the text a hair too narrow and dropped its last word.
      link: { minHeight: 44, alignItems: 'stretch', justifyContent: 'center', paddingHorizontal: 8 },
      linkText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: linkBlue(), textAlign: 'center' },
      step: { flexDirection: 'row', gap: 12 },
      dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: dark() ? '#4b5563' : '#cbd5e1', marginTop: 3 },
      dotDone: { borderColor: '#15803d', backgroundColor: '#15803d' },
      dotNow: { borderColor: SOS_RED, backgroundColor: dark() ? 'transparent' : '#fee2e2' },
      mapCard: { height: WATCH_MAP_H, borderRadius: 22, overflow: 'hidden', backgroundColor: Colors.mapBg },
    }),
  { exactType: true }
);
