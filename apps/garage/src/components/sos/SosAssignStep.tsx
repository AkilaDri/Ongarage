import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, GlassIcon, glassStyle, softFill, themedStyles } from '@ongarage/shared';
import { outline } from '../../utils/material';
import type { TeamMember } from '../../types';

export type AssignVan = { id: string; name: string; plate: string };

/**
 * The short assign step after the garage accepts an SOS: one free mechanic and one free van,
 * each picked from a simple list. The lists hold only the people and vehicles that are free now.
 */
export const SosAssignStep: React.FC<{
  mechanics: TeamMember[];
  vans: AssignVan[];
  mechanicId: string | null;
  vanId: string | null;
  onMechanic: (id: string) => void;
  onVan: (id: string) => void;
}> = ({ mechanics, vans, mechanicId, vanId, onMechanic, onVan }) => (
  <>
    <Text style={styles.sectionLabel}>කාර්මිකයා තෝරන්න</Text>
    {mechanics.length === 0 ? (
      <Text style={styles.empty}>නිදහස් කාර්මිකයෙක් නැත. කාර්මිකයෙක් නිදහස් වන තෙක් බලා සිටින්න.</Text>
    ) : (
      mechanics.map((m) => {
        const active = mechanicId === m.id;
        return (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={`Pick mechanic ${m.name}`}
            accessibilityState={{ selected: active }}
            style={[styles.row, active && styles.selected]}
            onPress={() => onMechanic(m.id)}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarEmoji}>👨‍🔧</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.title}>{m.name}</Text>
              <Text style={styles.sub}>{m.role} · {m.hasApp ? '📱 තාක්ෂණික යෙදුම' : 'යෙදුම නැත — ඔබ පියවර සටහන් කරයි'}</Text>
            </View>
            {active && <Text style={styles.tick}>✓</Text>}
          </Pressable>
        );
      })
    )}

    <Text style={styles.sectionLabel}>සේවා වාහනය</Text>
    {vans.length === 0 ? (
      <Text style={styles.empty}>නිදහස් වාහනයක් නැත. වාහනයක් නිදහස් වන තෙක් බලා සිටින්න.</Text>
    ) : (
      vans.map((v) => {
        const active = vanId === v.id;
        return (
          <Pressable
            key={v.id}
            accessibilityRole="button"
            accessibilityLabel={`Pick van ${v.name}`}
            accessibilityState={{ selected: active }}
            style={[styles.row, active && styles.selected]}
            onPress={() => onVan(v.id)}
          >
            <GlassIcon emoji={v.id === 'own' ? '🏍️' : '🚐'} small />
            <View style={styles.flex1}>
              <Text style={styles.title}>{v.name}</Text>
              <Text style={styles.sub}>{v.plate}</Text>
            </View>
            {active && <Text style={styles.tick}>✓</Text>}
          </Pressable>
        );
      })
    )}
  </>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
    selected: { borderColor: Colors.primary, backgroundColor: softFill() },
    title: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    sectionLabel: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 4 },
    empty: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', paddingVertical: 12 },
    tick: { fontSize: 17, fontFamily: FONTS.titleBold, color: Colors.success },
    avatar: { width: 44, height: 44, borderRadius: 22, ...glassStyle(), justifyContent: 'center', alignItems: 'center' },
    avatarEmoji: { fontSize: 20 },
  })
);
