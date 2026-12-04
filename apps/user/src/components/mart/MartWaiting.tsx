import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles } from '@ongarage/shared';

export type WaitingRow = { id: string; icon: string; title: string; detail: string; warn?: boolean; label: string; onPress: () => void };

/** What waits for the owner on OnMart (shops have answered, or a garage's job needs a part), one tappable row each; nothing is drawn when nothing waits. */
export const MartWaiting: React.FC<{ rows: WaitingRow[] }> = ({ rows }) => {
  if (rows.length === 0) return null;
  return (
    <View style={styles.list}>
      {rows.map((r) => (
        <Pressable key={r.id} style={({ pressed }) => [styles.row, r.warn && styles.warn, pressed && styles.pressed]} onPress={r.onPress} accessibilityRole="button" accessibilityLabel={r.label}>
          <Text style={styles.icon}>{r.icon}</Text>
          <View style={styles.text}>
            <Text style={styles.title} numberOfLines={1}>
              {r.title}
            </Text>
            <Text style={styles.detail} numberOfLines={1}>
              {r.detail}
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      ))}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    list: { gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.subtleBorder },
    // The amber edge marks a part a job is waiting for.
    warn: { borderColor: '#f59e0b' },
    pressed: { opacity: 0.85 },
    icon: { fontSize: 20 },
    text: { flex: 1, gap: 2 },
    title: { fontSize: 14.5, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    detail: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    arrow: { fontSize: 22, lineHeight: 26, fontFamily: FONTS.bodyBold, color: Colors.primary },
  })
);
