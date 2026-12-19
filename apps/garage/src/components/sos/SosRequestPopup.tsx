import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, navy, softCard, themedStyles } from '@ongarage/shared';
import { BreakdownArt } from '../BreakdownArt';
import { Sheet } from '../Sheet';
import type { SOSRequest } from '../../types';
import { sinceArrived } from './SosRequestCard';

/**
 * Pop-up listing the SOS requests in the garage's area when the SOS screen
 * opens. Tapping a row opens its detail; swiping down or "පසුව බලන්න" shows
 * the inbox list underneath.
 */
export const SosRequestPopup: React.FC<{
  visible: boolean;
  requests: SOSRequest[];
  now: number;
  rangeKm: number;
  onPick: (r: SOSRequest) => void;
  onClose: () => void;
}> = ({ visible, requests, now, rangeKm, onPick, onClose }) => (
  <Sheet
    visible={visible}
    title="ඔබේ ප්‍රදේශයේ SOS ඉල්ලීම්"
    subtitle={`${requests.length} ඉල්ලීම් · ${rangeKm} km ඇතුළත`}
    onClose={onClose}
    footer={
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Look at SOS requests later"
        onPress={onClose}
        style={({ pressed }) => [styles.later, pressed && styles.pressed]}
      >
        <Text style={styles.laterText}>පසුව බලන්න</Text>
      </Pressable>
    }
  >
    <View style={styles.list}>
      {requests.length === 0 && <Text style={styles.empty}>ඔබේ ප්‍රදේශයේ නව ඉල්ලීම් නැත.</Text>}
      {requests.map((r) => (
        <Pressable
          key={r.id}
          accessibilityRole="button"
          accessibilityLabel={`Open SOS request from ${r.customer.name}`}
          onPress={() => onPick(r)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <BreakdownArt id={r.breakdownId} size={44} />
          <View style={styles.flex1}>
            <Text style={styles.title} numberOfLines={1}>{breakdownInfo(r.breakdownId).label}</Text>
            <Text style={styles.sub} numberOfLines={1}>{`${r.customer.name} · ${r.distanceKm} km`}</Text>
          </View>
          <View style={styles.timePill}>
            <Text style={styles.timeText}>{sinceArrived(now - r.requestedAt)}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  </Sheet>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    pressed: { opacity: 0.85 },
    list: { gap: 12 },
    row: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 12, borderRadius: 22 },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    timePill: { minWidth: 56, minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', borderRadius: 18, backgroundColor: '#fce8e6' },
    timeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.errorText },
    empty: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', paddingVertical: 16 },
    later: { minHeight: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', backgroundColor: navy() },
    laterText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#fff' },
  })
);
