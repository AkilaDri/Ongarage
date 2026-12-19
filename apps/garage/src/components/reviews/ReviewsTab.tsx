import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, EmptyState, FONTS, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { ReviewCard } from './ReviewCard';

/**
 * The Reviews tab: the average and count (from the context's rating), the star histogram (counted from the real reviews)
 * and the list with its reply action.
 */
export const ReviewsTab: React.FC = () => {
  const { reviews, rating } = useGarage();
  const total = reviews.length;
  // Counts per star, 5 down to 1, from the reviews the app holds.
  const counts = [5, 4, 3, 2, 1].map((s) => ({ star: s, n: reviews.filter((r) => Math.round(r.rating) === s).length }));

  if (total === 0) {
    return (
      <View style={styles.wrap}>
        <EmptyState icon="⭐" title="සමාලෝචන තවම නැත" text="රැකියාවක් QR කේතයෙන් අවසන් කළ පසු වාහන හිමියන්ට ශ්‍රේණි ගත හැක." />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.summary}>
        <View style={styles.avgBox}>
          <Text style={styles.avg}>{rating.average.toFixed(1)}</Text>
          <Text style={styles.avgStars}>{'★'.repeat(Math.round(rating.average))}</Text>
          <Text style={styles.meta}>සමාලෝචන {rating.count}</Text>
        </View>
        <View style={styles.histo}>
          {counts.map(({ star, n }) => (
            <View key={star} style={styles.histoRow} accessibilityLabel={`${star} stars: ${n} reviews`}>
              <Text style={styles.histoStar}>{star}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${total ? (n / total) * 100 : 0}%` }]} />
              </View>
              <Text style={styles.histoN}>{n}</Text>
            </View>
          ))}
        </View>
      </View>

      {reviews.map((r) => (
        <ReviewCard key={r.id} review={r} />
      ))}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    summary: { ...softCard(), flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, gap: 16 },
    avgBox: { alignItems: 'center', minWidth: 88, gap: 4 },
    avg: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.textMain },
    avgStars: { fontSize: 13, lineHeight: 20, color: Colors.warning },
    meta: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    histo: { flex: 1, gap: 4 },
    histoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 20 },
    histoStar: { width: 12, fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft, textAlign: 'center' },
    track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: Colors.subtleFill, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: Colors.warning },
    histoN: { width: 24, fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, textAlign: 'right' },
  })
);
