import { outline } from '../../utils/material';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSavedGarages } from '../../context/SavedGaragesContext';
import { BusinessTag, Colors, FONTS, InfoChip, LEVELS, getThemeMode, marketPrice, themedStyles, type Garage } from '@ongarage/shared';
import { garageProfileContent } from '../../constants/garageProfile';
import { GARAGE_COVERS, GARAGE_INFO } from '../../constants/home';
import { MakeLogo } from '../MakeLogo';
import { BookedTag } from '../BookedTag';
import { martInk } from '../../utils/martInk';

/**
 * A garage at a glance: one big photo, its name, and a single line of the details that
 * decide a tap (rating, distance, how fast it replies). Optional badge (an offer, or
 * "Ad" on paid placements) and a heart to save it.
 */
export const GarageTile: React.FC<{
  garage: Garage;
  width?: number | `${number}%`;
  /** A shorter photo, so more garages fit on a list (the browse screen). */
  compact?: boolean;
  ad?: boolean;
  /** Shows whether the garage is online (open) right now, as a tag on its photo. */
  showStatus?: boolean;
  /** Shows what an owner needs to choose a garage on the card itself: today's hours, how fast it replies, an estimate for this service, the makes it works on, 24/7 help and the photo count. */
  showDetails?: boolean;
  /** The service being browsed (the estimate is for it). */
  categoryId?: string;
  /** A short text hint about what this garage charged the owner before (e.g. "බ්‍රේක් · රු. 8,200"). */
  priceHint?: string;
  onOpen: () => void;
  onSaveChange: (saved: boolean) => void;
}> = ({ garage: g, width = 236, compact, ad, showStatus, showDetails, categoryId, priceHint, onOpen, onSaveChange }) => {
  const { isSaved, toggle } = useSavedGarages();
  const saved = isSaved(g.id);
  const info = GARAGE_INFO[g.id];
  const level = g.level ? LEVELS.find((l) => l.id === g.level) : undefined;
  const badge = ad ? 'දැන්වීම' : info?.offer;
  const content = showDetails ? garageProfileContent(g) : undefined;
  // Today's opening hours: the list starts on Monday.
  const today = content?.hours[(new Date().getDay() + 6) % 7];
  // An estimate for the browsed service; each garage prices a little differently (about -10% to +10% of the market price).
  const estimate = categoryId ? Math.round((marketPrice(categoryId) * (0.9 + ((Number(g.id) * 7) % 5) * 0.05)) / 50) * 50 : undefined;

  return (
    <Pressable style={({ pressed }) => [styles.tile, { width }, pressed && styles.pressed]} onPress={onOpen} accessibilityLabel={`Garage ${g.name}`}>
      <View>
        <Image source={GARAGE_COVERS[g.id] ?? { uri: g.photos?.[0] }} style={[styles.cover, compact && styles.coverCompact]} resizeMode="cover" />
        {!!badge && (
          <View style={[styles.badge, ad && styles.badgeAd]}>
            <Text style={[styles.badgeText, ad && styles.badgeAdText]} numberOfLines={1}>
              {badge}
            </Text>
          </View>
        )}
        {content && (
          <View style={styles.photoCount} accessibilityLabel={`${content.gallery.length} photos`}>
            <Text style={styles.photoCountText}>📷 {content.gallery.length}</Text>
          </View>
        )}
        <BookedTag garageId={g.id} style={[styles.booked, content && styles.bookedHigh]} />
        {showStatus && (
          <View style={styles.status} accessibilityLabel={g.status === 'open' ? 'Garage is online' : 'Garage is offline'}>
            <View style={[styles.statusDot, g.status === 'open' ? styles.dotOn : styles.dotOff]} />
            <Text style={[styles.statusText, g.status === 'open' ? styles.textOn : styles.textOff]}>{g.status === 'open' ? 'Online' : 'Offline'}</Text>
          </View>
        )}
        <Pressable
          style={styles.heart}
          hitSlop={7}
          onPress={() => {
            onSaveChange(toggle(g.id));
          }}
          accessibilityLabel={`Save ${g.name}`}
        >
          <Text style={[styles.heartText, saved && styles.heartOn]}>{saved ? '♥' : '♡'}</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {level ? `${level.icon} ` : ''}
          {g.name}
        </Text>
        {/* Home lists garages, so only the exception is tagged: a garage that also sells parts in OnMart. */}
        {!!g.partsShopId && <BusinessTag kind="garage-parts" />}
        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            <Text style={styles.star}>★ {g.rating.toFixed(1)}</Text> ({g.reviews})
          </Text>
          <Text style={styles.meta}>📍 {g.distance} km</Text>
          {info && <Text style={styles.meta}>⏱️ විනාඩි {info.replyMin}</Text>}
        </View>
        {!!priceHint && <Text style={styles.priceHint} numberOfLines={1}>💰 {priceHint}</Text>}
        {content && (
          <View style={styles.details}>
            <InfoChip text={today?.open ? `🕒 ${today.open}` : '🕒 අද වසා ඇත'} />
            {estimate !== undefined && <InfoChip text={`💰 ආසන්න මිල LKR ${estimate.toLocaleString()} සිට`} />}
            {/* The makes the garage works on as their logos (a round badge each), not as words. */}
            {content.brands.length > 0 && (
              <View style={styles.logos} accessibilityLabel={`Works on ${content.brands.slice(0, 4).join(', ')}`}>
                {content.brands.slice(0, 4).map((m) => (
                  <View key={m} style={styles.logoBadge}>
                    <MakeLogo make={m} size={18} />
                  </View>
                ))}
              </View>
            )}
            {content.emergency24 && <InfoChip text="🌙 24/7 හදිසි සේවාව" />}
          </View>
        )}
      </View>
    </Pressable>
  );
};

// A stronger, softer shadow than the usual card one, so the garage cards stand clearly off the page.
const cardShadow = () => ({ boxShadow: '0 3px 14px rgba(0, 0, 0, 0.09), 0 1px 3px rgba(0, 0, 0, 0.05)' }) as object;

const styles = themedStyles(() =>
  StyleSheet.create({
    tile: { borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), overflow: 'hidden', ...cardShadow() },
    pressed: { opacity: 0.85 },
    cover: { width: '100%', height: 128 },
    coverCompact: { height: 92 },
    // Badges and the heart sit on the photo: fixed light chips readable in both themes.
    badge: { position: 'absolute', top: 8, left: 8, maxWidth: '70%', paddingHorizontal: 8, height: 22, justifyContent: 'center', borderRadius: 6, backgroundColor: 'rgba(255, 255, 255, 0.92)' },
    badgeAd: { backgroundColor: 'rgba(15, 23, 42, 0.75)' },
    badgeText: { fontSize: 10, fontFamily: FONTS.bodyBold, color: martInk() },
    badgeAdText: { color: '#fff' },
    // Online / Offline sits on the photo's top right (where the save heart used to be); the heart is at the lower right: a light chip with a coloured dot, readable in both themes.
    status: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 30, borderRadius: 15, backgroundColor: 'rgba(255, 255, 255, 0.92)' },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    dotOn: { backgroundColor: '#16a34a' },
    dotOff: { backgroundColor: '#94a3b8' },
    statusText: { fontSize: 11, fontFamily: FONTS.bodyBold },
    textOn: { color: '#137333' },
    textOff: { color: '#5f6368' },
    heart: { position: 'absolute', bottom: 8, right: 8, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255, 255, 255, 0.85)', alignItems: 'center', justifyContent: 'center' },
    heartText: { fontSize: 18, color: '#334155', marginTop: -1 },
    heartOn: { color: '#f43f5e' },
    booked: { position: 'absolute', left: 8, bottom: 8 },
    bookedHigh: { bottom: 40 },
    photoCount: { position: 'absolute', left: 10, bottom: 10, paddingHorizontal: 9, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: 'rgba(15, 23, 42, 0.62)' },
    photoCountText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    logos: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    logoBadge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    details: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
    body: { paddingHorizontal: 14, paddingVertical: 12, gap: 4 },
    // Two lines reserved, so a long name wraps instead of cutting off, and the rating row sits at the same height on every card.
    name: { fontSize: 15, lineHeight: 20, minHeight: 40, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { fontSize: 12, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 2 },
    star: { color: Colors.warning, fontFamily: FONTS.bodyBold },
    priceHint: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.successText, marginTop: 2 },
  })
);
