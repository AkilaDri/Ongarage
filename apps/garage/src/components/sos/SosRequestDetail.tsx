import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, softCard, softFill, themedStyles } from '@ongarage/shared';
import { money } from '../../utils/format';
import { useGarage } from '../../context/GarageContext';
import { timeOf } from '../../utils/homeWhen';
import { BreakdownArt } from '../BreakdownArt';
import { Sheet } from '../Sheet';
import type { SOSRequest } from '../../types';
import { SOS_RED } from './SosRequestCard';
import { sosWaiting } from '../../utils/sosClock';

/** The vehicle kind in plain words, so the garage knows what it is taking on (car, van, bike, tuk...). */
const VEHICLE_KIND_LABEL: Record<string, string> = {
  car: 'කාර් (Car)',
  sedan: 'සෙඩාන් (Sedan)',
  hatchback: 'හැච්බැක් (Hatchback)',
  suv: 'SUV',
  commercial: 'වෑන් / ලොරි (Van / Lorry)',
  van: 'වෑන් (Van)',
  bike: 'යතුරුපැදිය (Motorbike)',
  motorbike: 'යතුරුපැදිය (Motorbike)',
  threewheeler: 'ත්‍රීවීල් (Tuk)',
  tuk: 'ත්‍රීවීල් (Tuk)',
};
/** The vehicle type as the owner gave it; a word we do not know is shown as it is, never left blank. */
const kindLabel = (t: string | undefined) => (t ? VEHICLE_KIND_LABEL[t.toLowerCase()] ?? t : '—');

/**
 * One SOS request in full, opened from the pop-up or a card's accept. The
 * call-out fee is one read-only line in the facts (OnGarage sets it); the garage never edits it.
 * The primary button starts the existing dispatch flow through `onAccept`; decline sits beside it as a secondary button.
 */
export const SosRequestDetail: React.FC<{
  visible: boolean;
  request: SOSRequest | null;
  now: number;
  blocked: boolean;
  blockedReason?: string | null;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  onClose: () => void;
}> = ({ visible, request: r, now, blocked, blockedReason, onAccept, onDecline, onClose }) => {
  const footer = r ? (
    <View style={styles.footer}>
      {blocked && <Text style={styles.hint}>{blockedReason || 'සියලු කාර්මිකයන් SOS රැකියාවල — එකක් අවසන් වූ පසු නව ඉල්ලීමක් භාර ගත හැක.'}</Text>}
      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Decline SOS request"
          onPress={() => onDecline(r.id)}
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>ප්‍රතික්ෂේප</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Accept this SOS request"
          accessibilityState={{ disabled: blocked }}
          disabled={blocked}
          onPress={() => onAccept(r.id)}
          style={({ pressed }) => [styles.primary, blocked && styles.off, pressed && !blocked && styles.pressed]}
        >
          <Text style={styles.primaryText}>ඉල්ලීම පිළිගන්න</Text>
        </Pressable>
      </View>
    </View>
  ) : undefined;

  return (
    <Sheet visible={visible} title="SOS ඉල්ලීම" onClose={onClose} footer={footer}>
      {r && <Body r={r} now={now} />}
    </Sheet>
  );
};

/** A booking this close is pointed out before the SOS is accepted. */
const CLASH_MS = 2 * 60 * 60 * 1000;

const Body: React.FC<{ r: SOSRequest; now: number }> = ({ r, now }) => {
  const { bookings } = useGarage();
  const clash = bookings
    .filter((b) => b.status === 'scheduled' && !b.progress?.receivedAt && b.scheduledAt >= now && b.scheduledAt - now <= CLASH_MS)
    .sort((a, b) => a.scheduledAt - b.scheduledAt)[0];
  const info = breakdownInfo(r.breakdownId);
  return (
    <View style={styles.body}>
      <View style={styles.head}>
        <BreakdownArt id={r.breakdownId} size={52} />
        <View style={styles.flex1}>
          <Text style={styles.title} numberOfLines={2}>{info.label}</Text>
          <Text style={styles.sub} numberOfLines={1}>{`${r.distanceKm} km · ${sosWaiting(r.requestedAt, now).text}`}</Text>
        </View>
      </View>

      {!!clash && (
        <View style={styles.warn}>
          <Text style={styles.warnTitle}>{timeOf(clash.scheduledAt)} ට Booking එකක් තියෙනවා</Text>
          <Text style={styles.warnText}>{`${clash.customer.name} · ${clash.title} · තව මිනි. ${Math.round((clash.scheduledAt - now) / 60000)}`}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Row label="ගනුදෙනුකරු" value={r.customer.name} />
        <Row label="වාහන වර්ගය" value={kindLabel(r.vehicle.type)} />
        <Row label="වාහනය" value={[r.vehicle.name, r.vehicle.plate].filter(Boolean).join(' · ')} />
        <Row label="ඇමතුම් ගාස්තුව" value={r.calloutFee == null ? 'රු. —' : money(r.calloutFee)} />
      </View>

      {!!r.note && (
        <View style={styles.noteBox}>
          <Text style={styles.noteLabel}>ගනුදෙනුකරුගේ සටහන</Text>
          <Text style={styles.note}>“{r.note}”</Text>
        </View>
      )}
    </View>
  );
};

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    body: { gap: 16, paddingBottom: 8 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4 },
    title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    warn: { borderRadius: 16, padding: 12, gap: 4, backgroundColor: '#fff3dc' },
    warnTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#8a4b00' },
    warnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#8a4b00' },
    card: { ...softCard(), borderRadius: 22, padding: 16, gap: 12 },
    infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 28 },
    infoLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    infoValue: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, textAlign: 'right' },
    noteBox: { borderRadius: 16, padding: 12, gap: 4, backgroundColor: softFill() },
    noteLabel: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    note: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, fontStyle: 'italic' },
    footer: { gap: 8 },
    buttons: { flexDirection: 'row', gap: 8 },
    secondary: { flex: 1, minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: softFill() },
    secondaryText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    hint: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    primary: { flex: 1.4, minHeight: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', backgroundColor: SOS_RED },
    off: { opacity: 0.4 },
    pressed: { opacity: 0.85 },
    primaryText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#fff' },
  }),
  { exactType: true }
);
