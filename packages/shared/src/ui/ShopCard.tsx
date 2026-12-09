import { TIER_LABEL, type CoverageTier } from '../marketplace/partsCatalogue';
import { BusinessTag } from './BusinessTag';
import { businessKindOfShop } from '../marketplace/businessKind';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, getThemeMode, themedStyles } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import type { PartType, ShopListing } from '../types';
import { shopBadges, shopServiceScore } from '../marketplace/partsMart';
import { money } from '../utils/format';
import { softEdge, softFill, softShadow } from './Glass';

/** What a shop shows for the part being searched. 'ask' = it doesn't publish live stock, so the buyer asks. */
export type ShopAvailability = { state: 'inStock' | 'low' | 'out' | 'ask' | 'sells'; price?: number; qty?: number; partType?: PartType; brand?: string; /** 'sells': how closely the shop's catalogue fits the vehicle. */ tier?: CoverageTier };

/** A parts shop in OnMart lists: who it is, how it performs, and (when searching) whether it has the part. */
export const ShopCard: React.FC<{
  shop: ShopListing;
  availability?: ShopAvailability;
  onPress?: () => void;
  onCall?: () => void;
  /** With `onSave`, a heart shows beside the call button; `saved` fills it. */
  saved?: boolean;
  onSave?: () => void;
  /** Extra line under the card (e.g. a "recommended by" badge). */
  footer?: React.ReactNode;
  selected?: boolean;
  /** The Google Material look: 12px corners, a thin outline, light elevation (opt-in, the other apps keep the soft card). */
  material?: boolean;
  /** Opt-in (owner app's search): the stock line leads the card, the answer to "does it have my part", and only two badges show. */
  availabilityFirst?: boolean;
}> = ({ shop, availability, onPress, onCall, footer, selected, material, saved, onSave, availabilityFirst }) => {
  const badges = shopBadges(shop);
  const a = availability;
  const lead = !!availabilityFirst && !!a;
  const availBlock = !!a && (
    <View style={[styles.avail, lead && styles.availLead, (a.state === 'inStock' || a.state === 'sells') && styles.availOk, a.state === 'low' && styles.availLow]}>
      <Text style={[styles.availText, lead && styles.availTextLead, (a.state === 'inStock' || a.state === 'sells') && { color: Colors.successText }, a.state === 'low' && { color: Colors.warning }]}>
        {a.state === 'inStock' && `✓ තොගයේ ඇත${a.price ? ` · ${money(a.price)}` : ''}${a.partType && a.partType !== 'GarageChoice' ? ` · ${a.partType}` : ''}`}
        {a.state === 'low' && `⚠ අවසන් ඒකක ${a.qty ?? ''} ක් පමණි${a.price ? ` · ${money(a.price)}` : ''}`}
        {a.state === 'out' && 'තොගයේ නැත'}
        {a.state === 'ask' && 'සජීවී තොගයක් නැත — තහවුරු කිරීමට වෙළඳසැලෙන් අසන්න'}
        {a.state === 'sells' && `✓ මෙම කොටස අලෙවි කරයි${a.tier ? ` · ${TIER_LABEL[a.tier]}` : ''} — ඉල්ලීමක් යවන්න`}
      </Text>
    </View>
  );
  return (
    <Pressable style={({ pressed }) => [styles.card, material && styles.cardMaterial, selected && styles.cardSelected, pressed && !!onPress && styles.pressed]} onPress={onPress} disabled={!onPress} accessibilityLabel={`Shop ${shop.name}`}>
      {lead && availBlock}
      <View style={styles.top}>
        <View style={[styles.thumb, material && styles.thumbMaterial]}>
          <Text style={styles.thumbText}>{shop.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()}</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={[styles.name, material && styles.nameMaterial]} numberOfLines={1}>
            {shop.name}
          </Text>
          <BusinessTag kind={businessKindOfShop(shop)} />
          <View style={styles.meta}>
            <Text style={styles.rating}>
              ★ {shop.rating.toFixed(1)} <Text style={styles.muted}>({shop.ratingCount})</Text>
            </Text>
            <Text style={[styles.open, !shop.isOpen && styles.closed]}>{shop.isOpen ? '● විවෘතයි' : '● වසා ඇත'}</Text>
            <Text style={styles.muted}>📍 {shop.distanceKm < 10 ? shop.distanceKm.toFixed(1) : Math.round(shop.distanceKm)} km</Text>
          </View>
          <Text style={styles.sub} numberOfLines={1}>
            {shop.district} · ⏱ මිනි. {shop.stats.avgResponseMin} · සේවාව {shopServiceScore(shop.stats).toFixed(1)}
          </Text>
        </View>
        {!!onSave && (
          <Pressable style={styles.callBtn} onPress={onSave} accessibilityLabel={`${saved ? 'Unsave' : 'Save'} ${shop.name}`} accessibilityState={{ checked: !!saved }} hitSlop={6}>
            <Text style={[styles.callIcon, { color: saved ? '#e5283c' : Colors.textMuted }]}>{saved ? '♥' : '♡'}</Text>
          </Pressable>
        )}
        {!!onCall && (
          <Pressable style={styles.callBtn} onPress={onCall} accessibilityLabel={`Call ${shop.name}`} hitSlop={6}>
            <Text style={styles.callIcon}>📞</Text>
          </Pressable>
        )}
      </View>

      {badges.length > 0 && (
        <View style={styles.badges}>
          {(availabilityFirst ? badges.slice(0, 2) : badges).map((b) => (
            <View key={b} style={styles.badge}>
              <Text style={styles.badgeText}>{b}</Text>
            </View>
          ))}
        </View>
      )}

      {!lead && availBlock}
      {footer}
    </Pressable>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    card: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), borderRadius: 20, padding: 14, gap: 10, ...softShadow() },
    cardMaterial: { borderRadius: 12, padding: 16, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0', shadowColor: '#3c4043', shadowOffset: { width: 0, height: 1 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.15, shadowRadius: 3, elevation: 1 },
    thumbMaterial: { borderRadius: 23, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e6eefb' },
    nameMaterial: { fontSize: 16 },
    cardSelected: { borderColor: Colors.primary },
    pressed: { opacity: 0.85 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    thumb: { width: 46, height: 46, borderRadius: 16, backgroundColor: softFill(), alignItems: 'center', justifyContent: 'center' },
    thumbText: { fontSize: 12, fontWeight: '900', color: Colors.primary, letterSpacing: 0.4 },
    name: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2, flexWrap: 'wrap' },
    rating: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: Colors.warning },
    open: { fontSize: 10.5, fontFamily: FONTS.bodySemiBold, color: Colors.successText },
    closed: { color: Colors.textMuted },
    muted: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    sub: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    callBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: softFill(), alignItems: 'center', justifyContent: 'center' },
    callIcon: { fontSize: 15 },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: softFill() },
    badgeText: { fontSize: 10, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    avail: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: softFill() },
    availOk: { backgroundColor: 'rgba(16, 185, 129, 0.12)' },
    availLow: { backgroundColor: 'rgba(245, 158, 11, 0.12)' },
    availText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    // Leading: the answer is the card's first line, so it is larger and a little taller (the price reads from across the list).
    availLead: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
    availTextLead: { fontSize: 14, lineHeight: 20 },
  })
);
