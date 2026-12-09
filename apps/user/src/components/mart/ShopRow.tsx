import React, { useEffect } from 'react';
import { markShopHintSeen, toggleSavedShop, useSavedShops } from '../../utils/savedShops';
import { useNotice } from '../../context/NoticeContext';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { DotScroll } from '../home/DotScroll';
import { GARAGE_COVERS } from '../../constants/home';
import { BusinessTag, businessKindOfShop, Colors, etaMinutes, FONTS, themedStyles, type ShopListing } from '@ongarage/shared';
import { martInk } from '../../utils/martInk';

// Demo covers: the Home photos stand in until shops have their own; chosen from the shop's id so a shop keeps its picture.
const coverFor = (id: string) => GARAGE_COVERS[String(((Number(id.replace(/\D/g, '')) || 0) % 9) + 1)];

/** A shop drawn as Home draws a garage: photo and heart, then name, rating, and distance with the time to get there; one extra line when the shop shows live stock. */
export const ShopTile: React.FC<{ shop: ShopListing; width: number; ad?: boolean; /** The owner's own fact about this shop (the last part bought there). */ note?: string; /** This card may carry the one-time tip about the heart. */ hint?: boolean; onPress: () => void }> = ({ shop, width, ad, note, hint, onPress }) => {
  const saves = useSavedShops();
  const { notify } = useNotice();
  const saved = saves.ids.includes(shop.id);
  const showHint = !!hint && !saves.hintSeen;
  // The tip stays a few seconds, once, then never again.
  useEffect(() => {
    if (!showHint) return;
    const id = setTimeout(markShopHintSeen, 9000);
    return () => clearTimeout(id);
  }, [showHint]);
  const toggle = () => {
    const now = toggleSavedShop(shop.id);
    notify({ icon: now ? '♥' : '♡', title: now ? 'සුරැකි වෙළඳසැල් වලට එක් කළා' : 'සුරැකි ලැයිස්තුවෙන් ඉවත් කළා', body: shop.name, tone: 'primary' });
  };
  const km = shop.distanceKm < 10 ? shop.distanceKm.toFixed(1) : String(Math.round(shop.distanceKm));
  // A shop hours away is not a trip, so only its distance is given.
  const eta = etaMinutes(shop.distanceKm);
  return (
    <Pressable style={({ pressed }) => [styles.tile, { width }, ad && styles.tileAd, pressed && styles.pressed]} onPress={onPress} accessibilityLabel={`Shop tile ${shop.name}`}>
      <View>
        <Image source={coverFor(shop.id)} style={styles.cover} resizeMode="cover" />
        {ad && (
          <View style={styles.adTag}>
            <Text style={styles.adTagText}>දැන්වීම</Text>
          </View>
        )}
        {/* Only the exception is marked: an open shop needs no tag. */}
        {!shop.isOpen && (
          <View style={styles.closed}>
            <Text style={styles.closedText}>වසා ඇත</Text>
          </View>
        )}
        <Pressable style={styles.heart} onPress={toggle} hitSlop={7} accessibilityLabel={`${saved ? 'Unsave' : 'Save'} ${shop.name}`} accessibilityState={{ checked: saved }}>
          <Text style={[styles.heartText, saved && styles.heartOn]}>{saved ? '♥' : '♡'}</Text>
        </Pressable>
        {showHint && (
          <View style={styles.hintBubble} pointerEvents="none">
            <Text style={styles.hintText}>{'♡\u00a0සුරකින්න'}</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {shop.name}
        </Text>
        {/* Every shop says what it is, in the same place: a dedicated parts shop or a garage that also sells parts. */}
        <BusinessTag kind={businessKindOfShop(shop)} />
        <Text style={styles.meta} numberOfLines={1}>
          ★ {shop.rating.toFixed(1)} ({shop.ratingCount})
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {km} km{eta <= 90 ? ` · විනාඩි ${eta}` : ''}
        </Text>
        {shop.liveStock && (
          <Text style={styles.stock} numberOfLines={1}>
            සජීවී තොගය
          </Text>
        )}
        {!!note && (
          <Text style={styles.note} numberOfLines={1}>
            {note}
          </Text>
        )}
      </View>
    </Pressable>
  );
};

/** A titled row of shop cards that scrolls sideways; `ad` marks a paid row. */
export const ShopRow: React.FC<{
  title: string;
  shops: ShopListing[];
  ad?: boolean;
  onOpen: (shop: ShopListing) => void;
  onSeeAll?: () => void;
  /** Ways to order this row, one chosen. */
  choices?: { id: string; label: string }[];
  choice?: string;
  onChoice?: (id: string) => void;
  /** The owner's own fact for a shop, by shop id. */
  notes?: Record<string, string>;
  hint?: boolean;
}> = ({ title, shops, ad, onOpen, onSeeAll, choices, choice, onChoice, notes, hint }) => {
  const { width: screenW } = useWindowDimensions();
  // The Home measure: a single shop takes the row; otherwise two show in full and the third peeks in.
  const cardW = shops.length === 1 ? screenW - 32 : Math.round((screenW - 32 - 12) / 1.9);
  if (shops.length === 0) return null;
  return (
    <View style={styles.row}>
      {/* As on Home: the whole title is the "see all" button, with its arrow beside it, so nothing tappable sits where the OnChat button floats. */}
      <Pressable style={styles.head} onPress={onSeeAll} disabled={!onSeeAll} hitSlop={8} accessibilityRole={onSeeAll ? 'button' : 'header'} accessibilityLabel={onSeeAll ? `See all ${title}` : title}>
        <Text style={styles.title}>{title}</Text>
        {!!onSeeAll && <Text style={styles.seeAll}>›</Text>}
      </Pressable>
      {!!choices && (
        <View style={styles.choices}>
          {choices.map((c) => {
            const on = c.id === choice;
            return (
              <Pressable key={c.id} style={[styles.choice, on && styles.choiceOn]} onPress={() => onChoice?.(c.id)} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={c.label}>
                <Text style={[styles.choiceText, on && styles.choiceTextOn]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <DotScroll contentContainerStyle={styles.scroll}>
        {shops.map((s, i) => (
          <ShopTile key={s.id} shop={s} width={cardW} note={notes?.[s.id]} hint={hint && i === 0} ad={ad} onPress={() => onOpen(s)} />
        ))}
      </DotScroll>
    </View>
  );
};

// White text on the photo tags is on fixed colours (the intended exception to theme colours).
const styles = themedStyles(() =>
  StyleSheet.create({
    row: { gap: 10 },
    head: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 32 },
    title: { flexShrink: 1, fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    seeAll: { fontSize: 22, lineHeight: 26, fontFamily: FONTS.bodyBold, color: Colors.primary },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: { height: 32, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    choiceOn: { backgroundColor: martInk() },
    choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    choiceTextOn: { color: '#ffffff' },
    // The card is Home's garage card (components/home/GarageGrid).
    scroll: { gap: 12, paddingRight: 8 },
    tile: { borderRadius: 16, backgroundColor: Colors.bgCard, overflow: 'hidden', borderWidth: 1, borderColor: Colors.subtleBorder },
    tileAd: { borderColor: '#f59e0b' },
    pressed: { opacity: 0.9 },
    cover: { width: '100%', height: 104 },
    adTag: { position: 'absolute', left: 8, top: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#f59e0b' },
    adTagText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#111827' },
    closed: { position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(15, 23, 42, 0.75)' },
    closedText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    heart: { position: 'absolute', right: 8, top: 8, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.92)' },
    heartText: { fontSize: 18, color: '#6b7280' },
    heartOn: { color: '#e5283c' },
    hintBubble: { position: 'absolute', right: 8, top: 58, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: martInk() },
    hintText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    body: { padding: 12, gap: 4 },
    name: { fontSize: 14.5, lineHeight: 19, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    meta: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    stock: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    note: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
