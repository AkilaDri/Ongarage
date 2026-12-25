import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, softCard, softFill, themedStyles } from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import { useGarage } from '../../context/GarageContext';
import { money } from '../../utils/format';
import { useRoute } from '../../utils/roadRoute';
import { sosWaiting } from '../../utils/sosClock';
import type { SOSRequest } from '../../types';
import { approxLocation } from './sosSpot';

// The SOS red from DESIGN.md (white text on a fixed colour is the intended exception).
export const SOS_RED = '#d92d20';

/** Time since the request arrived as m:ss (only the unused pop-up reads it; the screens show the time left, utils/sosClock). */
export const sinceArrived = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * One live request with everything needed to decide: what broke, the vehicle, how far and where, the call-out fee and
 * how long the person has waited. The red button opens the details, where the request is accepted.
 * `address` is what the owner typed for the place; a backend should send only the area until a garage accepts.
 */
export const SosRequestCard: React.FC<{
  request: SOSRequest;
  now: number;
  blocked: boolean;
  onAccept: () => void;
  onDecline: () => void;
}> = ({ request: r, now, blocked, onAccept, onDecline }) => {
  const info = breakdownInfo(r.breakdownId);
  const wait = sosWaiting(r.requestedAt, now);
  const { profile } = useGarage();
  // The same driving time the map shows, to the approximate spot.
  const { min } = useRoute(profile.coords, approxLocation(r), r.distanceKm);
  return (
    <View style={styles.card}>
      {/* The inner block sets the line spacing: themedStyles widens the gap of a card itself to 24. */}
      <View style={styles.stack}>
      <View style={styles.row}>
        <BreakdownArt id={r.breakdownId} size={40} />
        <View style={styles.flex1}>
          <View style={styles.row}>
            <Text style={[styles.title, styles.flex1]} numberOfLines={1}>{info.label}</Text>
            <Text style={[styles.wait, wait.long && styles.waitLong]}>{wait.text}</Text>
          </View>
          <Text style={styles.body} numberOfLines={1}>{[r.vehicle.name, r.vehicle.type].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <Text style={[styles.way, styles.flex1]} numberOfLines={1}>
          {`මිනි. ~${min}`}
          <Text style={styles.where}>{` · ${r.distanceKm} km · ${r.location.address}`}</Text>
        </Text>
        <Text style={styles.fee}>{money(r.calloutFee)}</Text>
      </View>
      {!!r.note && <Text style={styles.note}>“{r.note}”</Text>}
      {(!!r.voice || !!r.photos?.length) && (
        <View style={styles.sent} accessibilityLabel="The customer sent a voice message or photos">
          {!!r.voice && <Text style={styles.sentTag}>{`🎙️ 0:${String(r.voice.durationSec).padStart(2, '0')}`}</Text>}
          {!!r.photos?.length && <Text style={styles.sentTag}>{`📷 ${r.photos.length}`}</Text>}
        </View>
      )}
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" accessibilityLabel="Decline SOS request" onPress={onDecline} style={({ pressed }) => [styles.btn, styles.no, pressed && styles.pressed]}>
          <Text style={styles.noText}>ප්‍රතික්ෂේප</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Accept SOS request"
          accessibilityState={{ disabled: blocked }}
          disabled={blocked}
          onPress={onAccept}
          style={({ pressed }) => [styles.btn, styles.yes, blocked && styles.off, pressed && !blocked && styles.pressed]}
        >
          <Text style={styles.yesText}>බලා පිළිගන්න</Text>
        </Pressable>
      </View>
      </View>
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1 },
      card: { ...softCard(), borderRadius: 22, padding: 16 },
      stack: { gap: 8 },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
      title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      wait: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#92400e', backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
      waitLong: { color: '#b91c1c', backgroundColor: '#fce8e6' },
      body: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      way: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      where: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      fee: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.successText },
      sent: { flexDirection: 'row', gap: 8 },
      sentTag: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft, backgroundColor: softFill(), paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
      note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, backgroundColor: softFill(), paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, overflow: 'hidden' },
      buttons: { flexDirection: 'row', gap: 8, marginTop: 4 },
      btn: { minHeight: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
      no: { flex: 1, backgroundColor: softFill() },
      noText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      yes: { flex: 2, backgroundColor: SOS_RED },
      yesText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#fff' },
      off: { opacity: 0.4 },
      pressed: { opacity: 0.85 },
    }),
  { exactType: true }
);
