import { EmptyPage } from '../EmptyPage';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { ActionButton, businessKindOfShop, directionsUrl, GoogleMap, martDeals, MART_STOCK, martShopInfo, money, SERVICE_CATEGORIES, type ShopListing, type ShopOffer, MoneyText } from '@ongarage/shared';
import { GARAGE_COVERS } from '../../constants/home';
import { BusinessBlock } from '../BusinessBlock';
import { openBookingFor } from '../../utils/bookingBridge';
import { shopReviews } from '../../constants/shopReviews';
import { useUserLocation } from '../../context/LocationContext';
import { useChat } from '../../context/chatApi';
import { toggleSavedShop, useSavedShops } from '../../utils/savedShops';
import { Sheet } from '../Sheet';
import { RatingSummary, ReviewCard, ReviewsSection, type ReviewView } from '../ReviewCard';
import { styles } from '../GarageReviewsSheet';
import { CATEGORIES, categoryOf } from './stockCategories';
import { StockSearchSheet } from './StockSearchSheet';
import { martInk } from '../../utils/martInk';

const avatarColors = () => [martInk(), '#0e9f6e', '#e5483d', '#8b5cf6', '#f59e0b', '#0891b2', '#db2777'];
const DAY = 86400000;
const hash = (id: string) => [...id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
const avatarColor = (id: string) => avatarColors()[hash(id) % 7];
const initialsOf = (name: string) => (name.match(/[A-Za-z0-9]+/g) ?? [name]).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '🔩';
const offerEnds = (days: number) => (days <= 1 ? 'අද දක්වා' : `තව දින ${days}ක් ඉතිරියි`);

type Tab = 'overview' | 'info' | 'media' | 'reviews';

/**
 * One OnMart parts shop, laid out exactly like a garage's profile (the owner app's GarageReviewsSheet): a photo row with the
 * open / closed badge, the name and rating, five quick actions, and four tabs - overview, info, media, reviews. The parts
 * request is the one action at the foot; picked parts from the stock search collect there as a count.
 */
export const ShopSheet: React.FC<{
  shop: ShopListing | null;
  onClose: () => void;
  onAsk: (shop: ShopListing, partName?: string) => void;
  /** Opened from a quotation on a request: its price on top, and adding it to the cart in the bid's place (the accept button). */
  offer?: ShopOffer | null;
  lowest?: boolean;
  inCart?: boolean;
  onCartToggle?: () => void;
}> = ({ shop, onClose, onAsk, offer, lowest, inCart, onCartToggle }) => {
  const chat = useChat();
  const user = useUserLocation();
  const savedIds = useSavedShops().ids;
  const [shown, setShown] = useState<ShopListing | null>(shop);
  const [tab, setTab] = useState<Tab>('overview');
  const [coverW, setCoverW] = useState(0);
  const [slide, setSlide] = useState(0);
  const [showStock, setShowStock] = useState(false);
  // What the owner has picked from this shop, to ask about in one request: stock line key -> how many.
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [scrollTarget, setScrollTarget] = useState({ y: 0, key: 0 });
  const mapY = useRef(0);
  const shopId = shop?.id;
  useEffect(() => {
    if (shop) setShown(shop);
  }, [shop]);
  useEffect(() => {
    setTab('overview');
    setSlide(0);
    setShowStock(false);
    setPicked({});
  }, [shopId]);
  if (!shown) return null;

  const s = shown;
  const saved = savedIds.includes(s.id);
  const open = s.isOpen;
  const stock = (MART_STOCK[s.id] ?? []).filter((l) => l.qty > 0);
  const present = CATEGORIES.map((c) => ({ ...c, count: stock.filter((l) => categoryOf(l.name).id === c.id).length })).filter((c) => c.count > 0);
  const serviceNames = s.categories.map((id) => SERVICE_CATEGORIES.find((c) => c.id === id)?.name).filter(Boolean) as string[];
  const deals = martDeals(Date.now()).filter((d) => d.shopId === s.id);
  const daysLeft = (t: number) => Math.max(1, Math.ceil((t - Date.now()) / DAY));
  const reviews: ReviewView[] = shopReviews(s).map((r) => ({
    id: r.id,
    name: r.customer,
    rating: r.rating,
    at: r.at,
    text: r.text,
    meta: '✓ OnMart ඇණවුමකින් පසු',
    reply: r.reply ? { by: s.name, text: r.reply.text, at: r.reply.at } : undefined,
  }));
  const pickedCount = Object.values(picked).reduce((n, q) => n + q, 0);
  const change = (key: string, by: number, max: number) =>
    setPicked((cur) => {
      const next = Math.max(0, Math.min(max, (cur[key] ?? 0) + by));
      const { [key]: _drop, ...rest } = cur;
      return next ? { ...rest, [key]: next } : rest;
    });
  const shareShop = () => Share.share({ message: `${s.name} · ${s.address} · ${s.phone} (OnMart)` }).catch(() => undefined);
  // OnChat: the profile closes and the chat with this shop opens.
  const openChat = () => {
    onClose();
    chat.open({ id: `shop:${s.id}`, title: s.name, subtitle: 'OnMart', phone: s.phone, profile: 'shop' });
  };
  // The photos: the shop's cover, then two more of the bundled covers (shops have no gallery of their own yet).
  const covers = Object.values(GARAGE_COVERS);
  const base = hash(s.id + s.name) % covers.length;
  const photos: { id: string; source: ImageSourcePropType; caption: string }[] = [0, 1, 2].map((i) => ({ id: `${s.id}-${i}`, source: covers[(base + i) % covers.length], caption: s.name }));
  const verified = s.rating >= 4.5;
  const freeOver = martShopInfo()[s.id]?.freeDeliveryOver;

  const hero = (
    <View>
      <View style={styles.coverWrap}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={[StyleSheet.absoluteFill, { touchAction: 'pan-x pan-y' } as object]}
          onLayout={(e) => setCoverW(Math.round(e.nativeEvent.layout.width))}
          onScroll={(e) => coverW > 0 && setSlide(Math.round(e.nativeEvent.contentOffset.x / coverW))}
          scrollEventThrottle={16}
          accessibilityLabel="Shop photos"
        >
          {photos.map((p) => (
            <View key={p.id} style={[styles.coverSlide, { width: coverW || '100%' }]}>
              <Image source={p.source} style={styles.cover} resizeMode="cover" />
            </View>
          ))}
        </ScrollView>
        <View style={styles.coverShade} pointerEvents="none" />
        <View style={[styles.coverCount, styles.coverCountSlim]} pointerEvents="none">
          <Text style={styles.coverCountText}>
            {Math.min(slide, photos.length - 1) + 1} / {photos.length}
          </Text>
        </View>
        <View style={[styles.coverDots, styles.coverDotsSlim]} pointerEvents="none">
          {photos.map((p, i) => (
            <View key={p.id} style={[styles.coverDot, i === slide && styles.coverDotOn]} />
          ))}
        </View>
        <View style={styles.coverGrip} />
        <Pressable style={styles.coverClose} onPress={onClose} hitSlop={8} accessibilityLabel="Close sheet">
          <Text style={styles.coverCloseText}>✕</Text>
        </Pressable>
        <View style={[styles.statusPill, open ? styles.statusOpen : styles.statusClosed]}>
          <Text style={styles.statusText}>{open ? '● දැන් විවෘතයි' : '● දැන් වසා ඇත'}</Text>
        </View>
      </View>
      {/* The name, rating and the shop's logo: they scroll up with the photo. */}
      <View style={styles.place}>
        <View style={styles.placeTop}>
          <View style={[styles.placeLogo, { backgroundColor: avatarColor(s.id) }]}>
            <Text style={styles.placeLogoText}>{initialsOf(s.name)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.placeName} numberOfLines={2}>
              {s.name}
            </Text>
            <View style={styles.placeRating}>
              <Text style={styles.placeRatingNum}>{s.rating.toFixed(1)}</Text>
              <Text style={styles.placeStars}>
                {'★'.repeat(Math.round(s.rating))}
                <Text style={styles.starsOff}>{'★'.repeat(5 - Math.round(s.rating))}</Text>
              </Text>
              <Text style={styles.placeMuted}>({s.ratingCount})</Text>
              {verified && <Text style={styles.placeMuted}>· ✓ තහවුරු කළ</Text>}
            </View>
          </View>
        </View>
        <Text style={styles.placeType} numberOfLines={2}>
          {[serviceNames.slice(0, 2).join(' · ') || 'OnMart වෙළඳසැල', `${s.distanceKm} km`].filter(Boolean).join(' · ')}
        </Text>
        <BusinessBlock
          kind={businessKindOfShop(s)}
          other={s.garageId ? { label: 'ගරාජ සේවාවක් වෙන් කරන්න', onPress: () => { onClose(); openBookingFor(s.garageId!); } } : undefined}
        />
        {!!freeOver && <Text style={styles.placeMuted}>{`🚚 ${money(freeOver)}ට\u00a0වැඩි ඇණවුම්\u00a0නොමිලේ\u00a0ගෙනැත්\u00a0දෙයි`}</Text>}
      </View>
    </View>
  );

  // The name, the actions and the tabs stay pinned at the top once the photo has scrolled away; the rest scrolls under them.
  const heroSticky = (
    <View style={styles.stickyHero}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.placeActions}>
        {[
          { id: 'dir', icon: '🧭', label: 'දිශාවන්', primary: true, onPress: () => Linking.openURL(directionsUrl(s.coords, user.coords)) },
          { id: 'call', icon: '📞', label: 'අමතන්න', onPress: () => Linking.openURL(`tel:${s.phone.replace(/\s/g, '')}`) },
          { id: 'chat', icon: '💬', label: 'OnChat', onPress: openChat },
          { id: 'save', icon: saved ? '♥' : '♡', label: saved ? 'සුරැකිණි' : 'සුරකින්න', on: saved, onPress: () => toggleSavedShop(s.id) },
          { id: 'share', icon: '↗', label: 'බෙදාගන්න', onPress: shareShop },
        ].map((a) => (
          <Pressable key={a.id} style={styles.placeAction} onPress={a.onPress} accessibilityLabel={`Shop ${a.id}`}>
            <View style={[styles.placeActionCircle, a.primary && styles.placeActionPrimary, a.on && styles.placeActionOn]}>
              <Text style={[styles.placeActionIcon, a.primary && { color: '#ffffff' }, a.on && { color: '#e5483d' }]}>{a.icon}</Text>
            </View>
            <Text style={[styles.placeActionLabel, a.primary && { color: martInk() }]}>{a.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.tabs}>
        {(
          [
            { id: 'overview', label: 'දළ විස්තරය' },
            { id: 'info', label: 'තොරතුරු' },
            { id: 'media', label: 'මාධ්‍ය' },
            { id: 'reviews', label: 'Reviews' },
          ] as { id: Tab; label: string }[]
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

  return (
    <>
      <Sheet
        visible={!!shop}
        title={s.name}
        subtitle={`★ ${s.rating.toFixed(1)} · Reviews ${s.ratingCount}`}
        onClose={onClose}
        hero={hero}
        heroSticky={heroSticky}
        scrollTarget={scrollTarget}
        topInset={0}
        heroFull
        compact
        roomy
        noDividers
        footer={
          offer ? (
            // The bid view's footer: one accept-style button with the price (here, into the cart).
            <Pressable style={[styles.acceptBtn, lowest && styles.acceptBtnLowest, inCart && styles.acceptBtnLowest]} onPress={onCartToggle} accessibilityRole="button" accessibilityLabel={inCart ? 'Remove from cart' : 'Cart එකට දමන්න'} accessibilityState={{ selected: !!inCart }}>
              <Text style={[styles.acceptBtnText, (lowest || inCart) && styles.acceptBtnTextLowest]}>
                {inCart ? '✓ Cart එකේ' : '🛒 Cart එකට දමන්න'} · {money(offer.total)}
              </Text>
            </Pressable>
          ) : (
            <View style={styles.actions}>
              <View style={styles.flex1}>
                <ActionButton label="විමසීම" icon="💬" variant="ghost" compact onPress={openChat} />
              </View>
              <View style={styles.flex2}>
                {pickedCount > 0 ? (
                  <ActionButton label={`ඉල්ලීම් ලැයිස්තුව · ${pickedCount}`} icon="📨" variant="primary" compact onPress={() => onAsk(s)} />
                ) : (
                  <ActionButton label="කොටස් ඉල්ලන්න" icon="📨" variant="primary" compact onPress={() => onAsk(s)} />
                )}
              </View>
            </View>
          )
        }
      >
        <View style={{ paddingHorizontal: 4 }}>
          {/* The quotation on top, as the bid is on the garage profile opened from a bid: the price, the terms it carries and the fit. */}
          {offer && (
            <View style={styles.bidHero} accessibilityLabel="Offer summary">
              <View style={styles.bidHeroTop}>
                <View style={styles.flex1}>
                  <Text style={styles.bidHeroLabel}>🧾 ඔබගේ කොටසට මිල</Text>
                  <MoneyText icon style={styles.bidHeroPrice}>{money(offer.total)}</MoneyText>
                </View>
                <View style={styles.bidHeroTag}>
                  <Text style={styles.bidHeroTagText}>මිල</Text>
                </View>
              </View>
              <View style={styles.bidHeroChips}>
                <View style={styles.bidHeroChip}>
                  <Text style={styles.bidHeroChipText}>🛡️ මාස {offer.warrantyMonths} වගකීම</Text>
                </View>
                <View style={styles.bidHeroChip}>
                  <Text style={styles.bidHeroChipText}>⏱️ මිනි. {offer.readyInMin}</Text>
                </View>
                <View style={styles.bidHeroChip}>
                  <Text style={styles.bidHeroChipText}>📍 {s.distanceKm} km</Text>
                </View>
                {offer.qty > 1 && (
                  <View style={styles.bidHeroChip}>
                    <Text style={styles.bidHeroChipText}>🔩 කොටස් {offer.qty}</Text>
                  </View>
                )}
                {!!offer.dealPercent && (
                  <View style={[styles.bidHeroChip, { backgroundColor: 'rgba(245, 158, 11, 0.25)' }]}>
                    <Text style={styles.bidHeroChipText}>🏷️ −{offer.dealPercent}%</Text>
                  </View>
                )}
                {!!offer.delivery && (
                  <View style={styles.bidHeroChip}>
                    <Text style={styles.bidHeroChipText}>🛵 බෙදාහැරීම {money(offer.delivery.fee)}</Text>
                  </View>
                )}
              </View>
              {offer.fitmentConfirmed && <Text style={styles.sub}>✓ ඔබගේ වාහනයට ගැලපෙන බව වෙළඳසැල තහවුරු කළා</Text>}
            </View>
          )}
          {tab === 'overview' && (
            <>
              <View style={styles.gmList}>
                <Pressable style={styles.gmRow} onPress={() => setScrollTarget((t) => ({ y: 250 + 4 + mapY.current - 12, key: t.key + 1 }))} accessibilityLabel="Address: show on the map below">
                  <Text style={styles.gmIcon}>📍</Text>
                  <View style={styles.flex1}>
                    <Text style={styles.gmText}>{s.address || s.name}</Text>
                  </View>
                  <Text style={styles.gmChevron}>⌄</Text>
                </Pressable>
                <Pressable style={styles.gmRow} onPress={() => setTab('info')} accessibilityLabel="Hours: see all opening hours">
                  <Text style={styles.gmIcon}>🕗</Text>
                  <View style={styles.flex1}>
                    <Text style={styles.gmText}>
                      <Text style={open ? styles.placeOpen : styles.placeClosed}>{open ? 'දැන් විවෘතයි' : 'දැන් වසා ඇත'}</Text>
                      {` · ${s.openHours}`}
                    </Text>
                  </View>
                  <Text style={styles.gmChevron}>›</Text>
                </Pressable>
                <Pressable style={styles.gmRow} onPress={() => Linking.openURL(`tel:${s.phone.replace(/\s/g, '')}`)} accessibilityLabel="Call the shop">
                  <Text style={styles.gmIcon}>📞</Text>
                  <View style={styles.flex1}>
                    <Text style={styles.gmText} numberOfLines={1}>{s.phone}</Text>
                  </View>
                  <View style={styles.gmPill}>
                    <Text style={styles.gmPillText}>අමතන්න</Text>
                  </View>
                </Pressable>
              </View>

              {deals.length > 0 && <Text style={styles.sectionTitle}>දැනට ඇති වට්ටම්</Text>}
              {deals.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
                  {deals.map((d) => (
                    <View key={d.id} style={styles.offerCard} accessibilityLabel={`Deal ${d.partName}`}>
                      <Text style={styles.offerCardIcon}>🏷️</Text>
                      <Text style={styles.offerCardTitle} numberOfLines={2}>
                        {d.partName}
                      </Text>
                      <Text style={styles.offerCardDetail} numberOfLines={2}>
                        −{d.discountPercent}% · {d.partType}
                      </Text>
                      <Text style={styles.offerCardMore}>{offerEnds(daysLeft(d.endsAt))}</Text>
                    </View>
                  ))}
                </ScrollView>
              )}

              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitleBare}>ලබාදෙන කොටස් වර්ග</Text>
                <View style={styles.jobsPill}>
                  <Text style={styles.jobsPillText}>✓ කොටස් {stock.length}</Text>
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serviceTagRow}>
                {present.map((c) => (
                  <View key={c.id} style={styles.serviceTag} accessibilityLabel={`Stock ${c.name}`}>
                    <Text style={styles.serviceTagText}>
                      {c.emoji} {c.name} · {c.count}
                    </Text>
                  </View>
                ))}
                {present.length === 0 && <Text style={styles.sub}>තොග ලැයිස්තුව දැනට නැත.</Text>}
              </ScrollView>

              {s.liveStock && (
                <>
                  <View style={styles.sectionHead}>
                    <Text style={styles.sectionTitleBare}>කොටස් තොගය</Text>
                    <Pressable onPress={() => setShowStock(true)} hitSlop={8} accessibilityLabel="Open stock search">
                      <Text style={styles.seeAll}>සොයන්න ›</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.sub}>සජීවී තොගයයි. කොටස තෝරා ඉල්ලීම් ලැයිස්තුවට එකතු කරන්න.</Text>
                </>
              )}

              {reviews.length > 0 && (
                <>
                  <View style={styles.sectionHead}>
                    <Text style={styles.sectionTitleBare}>Reviews</Text>
                    <Pressable onPress={() => setTab('reviews')} hitSlop={8} accessibilityLabel="See all reviews">
                      <Text style={styles.seeAll}>සියල්ල ›</Text>
                    </Pressable>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={300} decelerationRate="fast" contentContainerStyle={styles.reviewRail}>
                    {reviews.slice(0, 5).map((r) => (
                      <Pressable key={r.id} style={styles.reviewSlot} onPress={() => setTab('reviews')} accessibilityLabel={`Reviews: ${r.name}`}>
                        <View pointerEvents="none" style={{ flex: 1 }}>
                          <ReviewCard rail review={r} />
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              )}

              <Text style={styles.sectionTitle}>වෙළඳසැල ඇති ස්ථානය</Text>
              <View style={styles.mapCard} onLayout={(e) => { mapY.current = e.nativeEvent.layout.y; }}>
                <View style={styles.mapBox}>
                  <GoogleMap
                    style={StyleSheet.absoluteFill}
                    center={s.coords}
                    zoom={15}
                    renderOverlay={(project) => {
                      const pt = project(s.coords);
                      return pt ? (
                        <View style={[styles.mapPin, { left: pt.x, top: pt.y }]} pointerEvents="none">
                          <Text style={styles.mapPinEmoji}>📍</Text>
                        </View>
                      ) : null;
                    }}
                  />
                  <Pressable style={StyleSheet.absoluteFill} onPress={() => Linking.openURL(directionsUrl(s.coords, user.coords))} accessibilityRole="button" accessibilityLabel="Open the map" />
                </View>
                <View style={styles.mapFooter}>
                  <View style={styles.flex1}>
                    <Text style={styles.serviceName} numberOfLines={1}>
                      {s.address || s.name}
                    </Text>
                    <Text style={styles.sub}>ඔබගෙන් {s.distanceKm} km</Text>
                  </View>
                  <Pressable style={styles.dirBtn} onPress={() => Linking.openURL(directionsUrl(s.coords, user.coords))} accessibilityLabel="Directions to the shop">
                    <Text style={styles.dirBtnText}>🗺️ දිශාවන්</Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}

          {tab === 'info' && (
            <>
              <Text style={styles.sectionTitle}>සහතික සහ තත්ත්වය</Text>
              <View style={styles.box}>
                {verified && (
                  <View style={styles.certRow}>
                    <Text style={styles.infoIcon}>✓</Text>
                    <View style={styles.flex1}>
                      <Text style={styles.infoValue}>තහවුරු කළ වෙළඳසැල</Text>
                      <Text style={styles.sub}>ශ්‍රේණිය 4.5 හෝ ඊට වැඩි</Text>
                    </View>
                  </View>
                )}
                {s.liveStock && (
                  <View style={styles.certRow}>
                    <Text style={styles.infoIcon}>📡</Text>
                    <View style={styles.flex1}>
                      <Text style={styles.infoValue}>සජීවී තොගය</Text>
                      <Text style={styles.sub}>තොගය ස්වයංක්‍රීයව යාවත්කාලීනයි</Text>
                    </View>
                  </View>
                )}
              </View>

              <Text style={styles.sectionTitle}>භාරදීමේ ක්‍රම</Text>
              <View style={styles.box}>
                {s.courier && <Text style={styles.infoValue}>🛵 PickMe Flash</Text>}
                {s.ownDelivery && <Text style={styles.infoValue}>🚚 වෙළඳසැලේ රියදුරු</Text>}
                {s.counterPickup && <Text style={styles.infoValue}>🏪 කවුන්ටරයෙන් එකතු කිරීම</Text>}
              </View>

              <Text style={styles.sectionTitle}>විවෘත වේලාව</Text>
              <View style={styles.box}>
                <View style={[styles.hourRow, styles.hourRowToday]}>
                  <Text style={[styles.hourDay, styles.hourToday]}>අද · දිනපතා</Text>
                  <Text style={[styles.hourTime, styles.hourToday]}>{s.openHours}</Text>
                </View>
                <View style={[styles.noteBox, !open && styles.noteBoxOn]}>
                  <Text style={[styles.noteText, !open && styles.noteTextOn]}>{open ? '● දැන් විවෘතයි' : '● දැන් වසා ඇත'}</Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>ලබාදෙන කොටස් වර්ග</Text>
              <View style={styles.chipWrap}>
                {s.types.map((t) => (
                  <View key={t} style={styles.tagChip}>
                    <Text style={styles.tagChipText}>{t}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>සේවා කාණ්ඩ</Text>
              <View style={styles.chipWrap}>
                {serviceNames.map((n) => (
                  <View key={n} style={styles.tagChip}>
                    <Text style={styles.tagChipText}>{n}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>ක්‍රියාකාරකම</Text>
              <View style={styles.box}>
                <View style={styles.rateRow}>
                  <Text style={styles.rateName}>ඇණවුම් සම්පූර්ණ කළ</Text>
                  <Text style={styles.ratePrice}>{s.stats.ordersDone}</Text>
                </View>
                <View style={styles.rateRow}>
                  <Text style={styles.rateName}>පිළිතුරු දීමේ වේගය</Text>
                  <Text style={styles.ratePrice}>මිනි. {s.stats.avgResponseMin}</Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>සම්බන්ධතා තොරතුරු</Text>
              <View style={styles.box}>
                <Pressable style={styles.infoLine} onPress={() => Linking.openURL(`tel:${s.phone.replace(/\s/g, '')}`)} accessibilityLabel="Call the shop">
                  <Text style={styles.infoIcon}>☎️</Text>
                  <View style={styles.flex1}>
                    <Text style={styles.sub}>දුරකථනය</Text>
                    <Text style={styles.infoValue}>{s.phone}</Text>
                  </View>
                  <Text style={styles.infoAction}>අමතන්න ›</Text>
                </Pressable>
                <Pressable style={styles.infoLine} onPress={() => Linking.openURL(directionsUrl(s.coords, user.coords))} accessibilityLabel="Directions to the shop">
                  <Text style={styles.infoIcon}>📍</Text>
                  <View style={styles.flex1}>
                    <Text style={styles.sub}>ලිපිනය</Text>
                    <Text style={styles.infoValue}>{s.address}</Text>
                  </View>
                  <Text style={styles.infoAction}>දිශාවන් ›</Text>
                </Pressable>
              </View>
            </>
          )}

          {tab === 'media' && (
            <>
              <Text style={styles.sectionTitle}>ඡායාරූප</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
                {photos.map((p) => (
                  <View key={p.id} style={styles.photoTile}>
                    <Image source={p.source} style={styles.photoImg} resizeMode="cover" />
                    <Text style={styles.photoCaption} numberOfLines={1}>
                      {p.caption}
                    </Text>
                  </View>
                ))}
              </ScrollView>
              <ReviewsSection avg={s.rating} count={s.ratingCount} reviews={reviews} onSeeAll={() => setTab('reviews')} />
            </>
          )}

          {tab === 'reviews' && (
            <>
              <RatingSummary avg={s.rating} count={s.ratingCount} ratings={reviews.map((r) => r.rating)} />
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
              {reviews.length === 0 && <EmptyPage inline icon="⭐" title="තවම reviews නැත" text="පාරිභෝගිකයන් reviews ලියූ විට ඒවා මෙහි පෙන්වයි." />}
            </>
          )}
        </View>
      </Sheet>
      <StockSearchSheet
        visible={showStock && !!shop}
        shop={s}
        stock={MART_STOCK[s.id] ?? []}
        picked={picked}
        onChange={change}
        onClose={() => setShowStock(false)}
        onAsk={(name) => {
          setShowStock(false);
          onAsk(s, name);
        }}
      />
    </>
  );
};
