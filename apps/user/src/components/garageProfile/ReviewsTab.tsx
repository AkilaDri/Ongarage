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

export const ReviewsTab: React.FC<{ g: Garage }> = ({ g }) => (
  <>
      <RatingSummary avg={g.rating} count={g.reviews} ratings={(g.recentReviews ?? []).map((r) => r.rating)} />
      {(g.recentReviews ?? []).map((r) => (
        <ReviewCard
          key={r.id}
          review={{ id: r.id, name: r.customer, rating: r.rating, at: r.at, text: r.text, meta: '✓ කේතයෙන් අවසන් කළ රැකියාවක්', reply: r.reply ? { by: g.name, text: r.reply.text, at: r.reply.at } : undefined }}
        />
      ))}
      {!g.recentReviews?.length && <EmptyPage inline icon="⭐" title="තවම සමාලෝචන නැත" text="පාරිභෝගිකයන් සමාලෝචන ලියූ විට ඒවා මෙහි පෙන්වයි." />}
  </>
);
