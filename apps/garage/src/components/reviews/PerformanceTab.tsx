import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, DIMENSION_TIPS, FONTS, RATING_DIMENSIONS, softCard, themedStyles, weakestDimension } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';

const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * The Performance tab: only numbers the app computes today (the trust score's four dimensions, completion, on-time and
 * dispute rates). The repeat-customer rate is counted from the garage's own bookings. Response time is the average of the garage's recorded first answers.
 */
export const PerformanceTab: React.FC = () => {
  const { trust, bookings, responseMinutes, responseCount } = useGarage();
  // Repeat rate: of the customers the garage has finished a job for, the share that came for two or more (counted from the garage's own bookings).
  const repeat = useMemo(() => {
    const jobs = new Map<string, number>();
    for (const b of bookings) if (b.status === 'completed') jobs.set(b.customer.name, (jobs.get(b.customer.name) ?? 0) + 1);
    const total = jobs.size;
    const back = Array.from(jobs.values()).filter((n) => n >= 2).length;
    return { total, rate: total ? back / total : 0 };
  }, [bookings]);
  const weakest = weakestDimension(trust.dimensions);

  const rates = [
    { label: 'වැඩ සම්පූර්ණ කිරීම', value: pct(trust.completionRate), n: trust.completionRate, ok: trust.completionRate >= 0.9 },
    { label: 'නියමිත වේලාවට', value: pct(trust.onTimeRate), n: trust.onTimeRate, ok: trust.onTimeRate >= 0.85 },
    { label: 'ගනුදෙනුකරු සතුට', value: `${trust.score.toFixed(1)} / 5`, n: trust.score / 5, ok: trust.score >= 4 },
    { label: 'නැවත පැමිණීම', value: pct(repeat.rate), n: repeat.rate, ok: repeat.rate >= 0.5 },
    { label: 'ගැටලු අනුපාතය', value: `${(trust.disputeRate * 100).toFixed(1)}%`, n: 1 - trust.disputeRate, ok: trust.disputeRate <= 0.02 },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{trust.score.toFixed(1)}</Text>
          <View style={styles.flex}>
            <Text style={styles.title}>විශ්වාස ලකුණු</Text>
            <Text style={styles.sub}>ශ්‍රේණි හතරක බර තැබූ සාමාන්‍යය · සමාලෝචන {trust.reviewCount}</Text>
          </View>
        </View>
        {RATING_DIMENSIONS.map((d) => (
          <View key={d.id} style={styles.dimRow}>
            <Text style={[styles.dimLabel, d.id === weakest && { color: Colors.warning }]} numberOfLines={1}>
              {d.label}
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(trust.dimensions[d.id] / 5) * 100}%` }, d.id === weakest && { backgroundColor: Colors.warning }]} />
            </View>
            <Text style={styles.dimValue}>{trust.dimensions[d.id].toFixed(1)}</Text>
          </View>
        ))}
        <View style={styles.tip}>
          <Text style={styles.tipTitle}>💡 වැඩිදියුණු කළ හැකි: {RATING_DIMENSIONS.find((d) => d.id === weakest)!.label}</Text>
          <Text style={styles.sub}>{DIMENSION_TIPS[weakest]}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>වැඩ අවසන් කිරීම</Text>
        {rates.map((r) => (
          <View key={r.label} style={styles.barBlock} accessibilityLabel={`${r.label}: ${r.value}`}>
            <View style={styles.barHead}>
              <Text style={styles.barLabel}>{r.label}</Text>
              <Text style={[styles.rateValue, { color: r.ok ? Colors.successText : Colors.warning }]}>{r.value}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, r.n)) * 100}%`, backgroundColor: r.ok ? Colors.success : Colors.warning }]} />
            </View>
          </View>
        ))}
      </View>

      {responseMinutes !== null && (
        <View style={styles.card} accessibilityLabel={`Response time: ${Math.round(responseMinutes)} minutes`}>
          <View style={styles.barHead}>
            <Text style={styles.title}>ප්‍රතිචාර වේලාව</Text>
            <Text style={[styles.rateValue, { color: responseMinutes <= 10 ? Colors.successText : Colors.warning }]}>මිනි. {Math.round(responseMinutes)}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(0.05, Math.min(1, 1 - responseMinutes / 30)) * 100}%`, backgroundColor: responseMinutes <= 10 ? Colors.success : Colors.warning }]} />
          </View>
          <Text style={styles.sub}>ඉල්ලීමක් ලැබී ඔබ පළමු පිළිතුර දෙන තුරු සාමාන්‍ය කාලය (අවසන් පිළිතුරු {responseCount}) · මිනිත්තු 10ට අඩු නම් හොඳයි.</Text>
        </View>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    flex: { flex: 1 },
    card: { ...softCard(), borderRadius: 16, padding: 16, gap: 12 },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    score: { fontSize: 32, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.success },
    dimRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
    dimLabel: { width: 128, fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyMedium, color: Colors.textSoft },
    track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: Colors.subtleFill, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: Colors.success },
    dimValue: { width: 28, textAlign: 'right', fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    barBlock: { gap: 4 },
    barHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    barLabel: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyMedium, color: Colors.textSoft },
    tip: { padding: 12, borderRadius: 12, backgroundColor: 'rgba(56, 189, 248, 0.08)', gap: 4 },
    tipTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    rates: { flexDirection: 'row', gap: 8 },
    rate: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, backgroundColor: Colors.subtleFill, gap: 4 },
    rateValue: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold },
    rateLabel: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
  })
);
