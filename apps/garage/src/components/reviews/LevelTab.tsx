import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FEATURE_INFO, FONTS, LEVELS, LevelBadge, entitlementsFor, levelIndex, levelProgress, navy, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';

/**
 * The Level tab: the current level, the features it unlocks, the next level's requirements ticked against today's real
 * numbers (levelProgress, the same rules LevelSheet uses), and the progress to it.
 */
export const LevelTab: React.FC = () => {
  const { level, earnedLevel, levelStats, graceDaysLeft } = useGarage();
  const current = levelIndex(level.id);
  const next = LEVELS[current + 1];
  const unlocked = useMemo(() => Array.from(entitlementsFor(level.id)), [level.id]);
  const items = next ? levelProgress(next, levelStats) : [];
  const met = items.filter((x) => x.met).length;

  return (
    <View style={styles.wrap}>
      {graceDaysLeft !== undefined && (
        <View style={styles.warn}>
          <Text style={styles.warnTitle}>⚠️ {level.name} මට්ටම අවදානමේ — දින {graceDaysLeft}ක් ඉතිරියි</Text>
          <Text style={styles.sub}>දැනට ඔබගේ අගයන් ගැළපෙන්නේ “{earnedLevel.name}” මට්ටමටයි. මෙම කාලය තුළ අවශ්‍යතා නැවත සපුරා ගන්න.</Text>
        </View>
      )}

      {/* Current level */}
      <View style={styles.card}>
        <View style={styles.headRow}>
          <LevelBadge level={level.id} />
          <Text style={styles.icon}>{level.icon}</Text>
        </View>
        <Text style={styles.name} accessibilityLabel={`Current level ${level.name}`}>
          {level.name}
        </Text>
        <Text style={styles.sub}>{level.note}</Text>
        <View style={styles.features}>
          {unlocked.map((f) => (
            <View key={f} style={styles.feature}>
              <Text style={styles.featureText}>
                {FEATURE_INFO[f].icon} {FEATURE_INFO[f].label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Progress to the next level */}
      {next ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            ඊළඟ මට්ටම: {next.icon} {next.name}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${items.length ? (met / items.length) * 100 : 0}%` }]} />
          </View>
          <Text style={styles.sub}>
            අවශ්‍යතා {met}/{items.length} සපුරා ඇත
          </Text>
          <View style={styles.reqs}>
            {items.map((x) => (
              <View key={x.label} style={styles.req}>
                <Text style={[styles.mark, { color: x.met ? Colors.successText : Colors.textMuted }]}>{x.met ? '✓' : '○'}</Text>
                <Text style={styles.reqLabel}>{x.label}</Text>
                <Text style={[styles.reqValue, !x.met && { color: Colors.warning }]}>
                  {x.have} / {x.need}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>ඔබ ඉහළම මට්ටමේ සිටී</Text>
          <Text style={styles.sub}>ඉහළ මට්ටම් සියල්ලම සපුරා ඇත.</Text>
        </View>
      )}

      {/* The ladder */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>මට්ටම් පඩිපෙළ</Text>
        {LEVELS.map((l, i) => {
          const state = i === current ? '● ඔබ මෙහි' : i < current ? '✓ සපුරා ඇත' : i === current + 1 ? 'ඊළඟ' : '🔒';
          return (
            <View key={l.id} style={styles.rung} accessibilityLabel={`Level ${l.name}: ${state}`}>
              <Text style={styles.rungIcon}>{l.icon}</Text>
              <Text style={[styles.rungName, i === current && { color: navy() }]}>{l.name}</Text>
              <Text style={[styles.rungState, { color: i <= current ? Colors.successText : Colors.textMuted }]}>{state}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    card: { ...softCard(), borderRadius: 16, padding: 16, gap: 8 },
    warn: { padding: 12, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.1)', borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.5)', gap: 4 },
    warnTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.warning },
    headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    icon: { fontSize: 24, lineHeight: 32 },
    name: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: navy() },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    sectionTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    features: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    feature: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16, backgroundColor: 'rgba(16, 185, 129, 0.1)' },
    featureText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.successText },
    track: { height: 8, borderRadius: 4, backgroundColor: Colors.subtleFill, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: Colors.primary },
    reqs: { gap: 8, marginTop: 4 },
    req: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
    mark: { width: 16, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, textAlign: 'center' },
    reqLabel: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    reqValue: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    rung: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
    rungIcon: { width: 24, fontSize: 15, lineHeight: 22, textAlign: 'center' },
    rungName: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    rungState: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold },
  })
);
