import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import { sosTimeLeft } from '../../utils/sosClock';
import type { SOSRequest } from '../../types';

// The SOS red from DESIGN.md (white text on a fixed colour is the intended exception).
export const SOS_RED = '#d92d20';

/** Time since the request arrived as m:ss (only the unused pop-up reads it; the screens show the time left, utils/sosClock). */
export const sinceArrived = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * One live request, as in the mock-up: kind art and title, customer · distance,
 * the time left to answer and the accept action.
 * Decline is kept as a small secondary text button under the card.
 */
export const SosRequestCard: React.FC<{
  request: SOSRequest;
  now: number;
  blocked: boolean;
  /** Why accepting is off (from sosBlockReason); falls back to a general line. */
  blockedReason?: string | null;
  onAccept: () => void;
  onDecline: () => void;
}> = ({ request: r, now, blocked, blockedReason, onAccept, onDecline }) => {
  const info = breakdownInfo(r.breakdownId);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <BreakdownArt id={r.breakdownId} size={52} />
        <View style={styles.flex1}>
          <Text style={styles.title} numberOfLines={1}>{info.label}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {r.customer.name} · {r.distanceKm} km
          </Text>
          <Text style={styles.age}>පිළිතුරු දීමට {sosTimeLeft(r.requestedAt, now)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Accept SOS request"
          accessibilityState={{ disabled: blocked }}
          disabled={blocked}
          onPress={onAccept}
          style={({ pressed }) => [styles.accept, blocked && styles.off, pressed && !blocked && styles.pressed]}
        >
          <Text style={styles.acceptText}>පිළිගන්න</Text>
        </Pressable>
      </View>
      {!!r.note && <Text style={styles.note}>“{r.note}”</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Decline SOS request" onPress={onDecline} style={styles.decline}>
        <Text style={styles.declineText}>ප්‍රතික්ෂේප</Text>
      </Pressable>
      {blocked && <Text style={styles.hint}>{blockedReason || 'සියලු කාර්මිකයන් SOS රැකියාවල — එකක් අවසන් වූ පසු නව ඉල්ලීමක් භාර ගත හැක.'}</Text>}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    card: { ...softCard(), borderRadius: 22, borderLeftWidth: 4, borderLeftColor: SOS_RED, padding: 16, gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    age: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: SOS_RED },
    note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, fontStyle: 'italic' },
    accept: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center', alignItems: 'center', backgroundColor: SOS_RED },
    off: { opacity: 0.4 },
    pressed: { opacity: 0.85 },
    acceptText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
    decline: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
    declineText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, textDecorationLine: 'underline' },
    hint: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
  })
);
