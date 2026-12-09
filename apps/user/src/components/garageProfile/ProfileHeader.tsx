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
import type { ImageSourcePropType } from 'react-native';
export type CoverItem = { id: string; kind: 'photo' | 'video'; source?: ImageSourcePropType; caption: string; length?: string };

export const ProfileHero: React.FC<{ g: Garage; level?: (typeof LEVELS)[number]; open: boolean; tab: Tab; content: Content; focusCat?: { name: string; icon: string }; coverMedia: CoverItem[]; coverW: number; setCoverW: (n: number) => void; slide: number; setSlide: (n: number) => void; onClose: () => void }> = ({ g, level, open, tab, content, focusCat, coverMedia, coverW, setCoverW, slide, setSlide, onClose }) => {
  const stars = Math.round(g.rating);
  return (
    <View>
      <View style={styles.coverWrap}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          // On a phone browser sideways drags belong to the photos and vertical drags scroll the sheet. (This used to be pan-x only, which swallowed every
          // up-and-down drag that began on the big cover photo, so the sheet seemed stuck. A drag down on the photos no longer closes the sheet; the handle and
          // the header still do.)
          style={[StyleSheet.absoluteFill, { touchAction: 'pan-x pan-y' } as object]}
          onLayout={(e) => setCoverW(Math.round(e.nativeEvent.layout.width))}
          onScroll={(e) => coverW > 0 && setSlide(Math.round(e.nativeEvent.contentOffset.x / coverW))}
          scrollEventThrottle={16}
          accessibilityLabel="Garage photos and videos"
        >
          {coverMedia.map((m) => (
            <View key={m.id} style={[styles.coverSlide, { width: coverW || '100%' }]}>
              {m.source ? <Image source={m.source} style={styles.cover} resizeMode="cover" /> : <View style={[styles.cover, { backgroundColor: avatarColor(g.id) }]} />}
              {m.kind === 'video' && (
                <>
                  <View style={styles.coverPlay}>
                    <Text style={styles.coverPlayText}>▶</Text>
                  </View>
                  <View style={[styles.coverVideoTag, focusCat && { top: 90 }]}>
                    <Text style={styles.coverVideoTagText}>🎬 {m.caption} · {m.length}</Text>
                  </View>
                </>
              )}
            </View>
          ))}
        </ScrollView>
        <View style={styles.coverShade} pointerEvents="none" />
        <View style={[styles.coverCount, styles.coverCountSlim]} pointerEvents="none">
          <Text style={styles.coverCountText}>
            {Math.min(slide, coverMedia.length - 1) + 1} / {coverMedia.length}
          </Text>
        </View>
        <View style={[styles.coverDots, styles.coverDotsSlim]} pointerEvents="none">
          {coverMedia.map((m, i) => (
            <View key={m.id} style={[styles.coverDot, i === slide && styles.coverDotOn]} />
          ))}
        </View>
        <View style={styles.coverGrip} />
        <Pressable style={styles.coverClose} onPress={onClose} hitSlop={8} accessibilityLabel="Close sheet">
          <Text style={styles.coverCloseText}>✕</Text>
        </Pressable>
        <View style={[styles.statusPill, open ? styles.statusOpen : styles.statusClosed]}>
          <Text style={styles.statusText}>{open ? '● දැන් විවෘතයි' : '● දැන් වසා ඇත'}</Text>
        </View>
        {/* Opened from a main service: its name sits under the open / closed badge on the picture. */}
        {!!focusCat && (
          <View style={styles.coverCategory} accessibilityLabel={`Service ${focusCat.name}`}>
            <Text style={styles.coverCategoryText} numberOfLines={1}>
              {focusCat.icon} {focusCat.name}
            </Text>
          </View>
        )}
      </View>
      {/* The name, rating and brand logos: they scroll up with the photo. */}
      <View style={styles.place}>
        <View style={styles.placeTop}>
          <View style={[styles.placeLogo, { backgroundColor: avatarColor(g.id) }]}>
            <Text style={styles.placeLogoText}>{initialsOf(g.name)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.placeName} numberOfLines={2}>
              {g.name}
            </Text>
            <View style={styles.placeRating}>
              <Text style={styles.placeRatingNum}>{g.rating.toFixed(1)}</Text>
              <Text style={styles.placeStars}>
                {'★'.repeat(stars)}
                <Text style={styles.starsOff}>{'★'.repeat(5 - stars)}</Text>
              </Text>
              <Text style={styles.placeMuted}>({g.reviews})</Text>
              {!!level && <Text style={styles.placeMuted}>· {level.icon} {level.name}</Text>}
            </View>
          </View>
        </View>
        <Text style={styles.placeType} numberOfLines={2}>
          {[g.specialization || 'වාහන අලුත්වැඩියා ගරාජය', `${g.distance} km`].filter(Boolean).join(' · ')}
        </Text>
        <BusinessBlock
          kind={businessKindOfGarage(g)}
          other={g.partsShopId ? { label: 'OnMart හි මෙහි කොටස් බලන්න', onPress: () => { onClose(); openShopFor(g.partsShopId!); } } : undefined}
        />
        {level?.id === 'premier' && (
          <View style={styles.guaranteeBadge} accessibilityLabel="OnGarage Guarantee">
            <Text style={styles.guaranteeText}>🛡️ OnGarage Guarantee · LKR 50,000 දක්වා</Text>
          </View>
        )}
        <BookedTag garageId={g.id} />
        {/* The makes this garage works on, as one row of logos right under the opening hours (above the action buttons). */}
        {tab === 'overview' && <MakeLogoStrip makes={content.brands} />}
      </View>
    </View>
  );
};

/** The name, the actions and the tabs stay pinned at the top once the photo has scrolled away; the rest scrolls under them. */
export const ProfileSticky: React.FC<{ g: Garage; tab: Tab; setTab: (t: Tab) => void; userCoords: Garage['coords']; saved: boolean; toggleSave: () => void; openChat: () => void; onCall?: () => void; shareGarage: () => void }> = ({ g, tab, setTab, userCoords, saved, toggleSave, openChat, onCall, shareGarage }) => (
    <View style={styles.stickyHero}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.placeActions}>
          {[
            { id: 'dir', icon: '🧭', label: 'දිශාවන්', primary: true, onPress: () => Linking.openURL(directionsUrl(g.coords, userCoords)) },
            { id: 'call', icon: '📞', label: 'අමතන්න', onPress: () => (onCall ? onCall() : g.phone ? Linking.openURL(`tel:${g.phone.replace(/\s/g, '')}`) : undefined) },
            { id: 'wa', icon: '💬', label: 'OnChat', onPress: openChat },
            { id: 'save', icon: saved ? '♥' : '♡', label: saved ? 'සුරැකිණි' : 'සුරකින්න', on: saved, onPress: () => toggleSave() },
            { id: 'share', icon: '↗', label: 'බෙදාගන්න', onPress: shareGarage },
          ].map((a) => (
            <Pressable key={a.id} style={styles.placeAction} onPress={a.onPress} accessibilityLabel={`Garage ${a.id}`}>
              <View style={[styles.placeActionCircle, a.primary && styles.placeActionPrimary, a.on && styles.placeActionOn]}>
                <Text style={[styles.placeActionIcon, a.primary && { color: '#ffffff' }, a.on && { color: '#e5483d' }]}>{a.icon}</Text>
              </View>
              <Text style={[styles.placeActionLabel, a.primary && { color: '#1e3a8a' }]}>{a.label}</Text>
            </Pressable>
          ))}
      </ScrollView>
      <View style={styles.tabs}>
        {(
          [
            { id: 'overview', label: 'දළ විස්තරය' },
            { id: 'info', label: 'තොරතුරු' },
            { id: 'media', label: 'මාධ්‍ය' },
            { id: 'reviews', label: 'සමාලෝචන' },
          ] as { id: typeof tab; label: string }[]
        ).map((t) => {
          const on = tab === t.id;
          return (
            <Pressable key={t.id} style={[styles.tabBtn, on && styles.tabBtnOn]} onPress={() => setTab(t.id)} accessibilityLabel={`Profile ${t.id}`}>
              <Text style={[styles.tabText, on && styles.tabTextOn]} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
);
