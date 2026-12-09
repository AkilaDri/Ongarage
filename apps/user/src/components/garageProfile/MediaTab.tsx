import React from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, businessKindOfGarage, Colors, directionsUrl, FONTS, GoogleMap, LevelBadge, LEVELS, type Garage } from '@ongarage/shared';
import { styles } from './styles';
import { avatarColor, initialsOf, offerEnds, REVIEW_CARD_W } from './helpers';
import { MakeLogoStrip } from '../MakeLogo';
import { BusinessBlock } from '../BusinessBlock';
import { BookedTag } from '../BookedTag';
import { EmptyPage } from '../EmptyPage';
import { RatingSummary, ReviewCard, ReviewsSection } from '../ReviewCard';
import { openShopFor } from '../../utils/martBridge';
import type { GarageOffer, garageProfileContent as GPC } from '../../constants/garageProfile';

export type Content = ReturnType<typeof GPC>;
export type Tab = 'overview' | 'info' | 'media' | 'reviews';

export const MediaTab: React.FC<{ g: Garage; content: Content; setTab: (t: Tab) => void }> = ({ g, content, setTab }) => (
  <>
      <Text style={styles.sectionTitle}>අලුතින් එක් කළ ඡායාරූප</Text>
      {content.gallery.length === 0 && <EmptyPage inline icon="📸" title="තවම ඡායාරූප නැත" text="ගරාජය ඡායාරූප එක් කළ විට ඒවා මෙහි පෙන්වයි." />}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {content.gallery.map((ph) => (
          <View key={ph.id} style={styles.photoTile}>
            <Image source={ph.source} style={styles.photoImg} resizeMode="cover" />
            <Text style={styles.photoCaption} numberOfLines={1}>
              {ph.caption}
            </Text>
          </View>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>වීඩියෝ රීල්ස්</Text>
      {content.reels.length === 0 && <EmptyPage inline icon="🎬" title="තවම වීඩියෝ නැත" text="ගරාජය වීඩියෝ එක් කළ විට ඒවා මෙහි පෙන්වයි." />}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {content.reels.map((r) => (
          <View key={r.id} style={styles.reel} accessibilityLabel={`Reel ${r.title}`}>
            <Image source={r.thumb} style={styles.reelImg} resizeMode="cover" />
            <View style={styles.reelShade} />
            <View style={styles.reelPlay}>
              <Text style={styles.reelPlayText}>▶</Text>
            </View>
            <View style={styles.reelLength}>
              <Text style={styles.reelLengthText}>{r.length}</Text>
            </View>
            <View style={styles.reelMeta}>
              <Text style={styles.reelTitle} numberOfLines={2}>
                {r.title}
              </Text>
              <Text style={styles.reelViews}>▶ {r.views}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <ReviewsSection
        avg={g.rating}
        count={g.reviews}
        reviews={(g.recentReviews ?? []).map((r) => ({ id: r.id, name: r.customer, rating: r.rating, at: r.at, text: r.text, meta: '✓ කේතයෙන් අවසන් කළ රැකියාවක්', reply: r.reply ? { by: g.name, text: r.reply.text, at: r.reply.at } : undefined }))}
        onSeeAll={() => setTab('reviews')}
      />
  </>
);
