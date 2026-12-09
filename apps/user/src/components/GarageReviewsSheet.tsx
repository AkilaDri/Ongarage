import { useNotice } from '../context/NoticeContext';
import { bidDeal } from '../utils/bidDeal';
import { useSavedGarages } from '../context/SavedGaragesContext';
import { elevation1, outline } from '../utils/material';
import { EmptyPage } from './EmptyPage';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Share, Text, View, type ImageSourcePropType } from 'react-native';
import { ActionButton, businessKindOfGarage, Colors, directionsUrl, FONTS, getThemeMode, GoogleMap, LevelBadge, LEVELS, RATING_DIMENSIONS, SERVICE_CATEGORIES, themedStyles, type Bid, type Garage, MoneyText } from '@ongarage/shared';
import { MakeLogoStrip } from './MakeLogo';
import { MOCK_GARAGES } from '../constants/mockData';
import { GARAGE_COVERS, GARAGE_INFO } from '../constants/home';
import { BusinessBlock } from './BusinessBlock';
import { openShopFor } from '../utils/martBridge';
import { garageProfileContent, type GarageOffer } from '../constants/garageProfile';
import { useUserLocation } from '../context/LocationContext';
import { useChat } from '../context/chatApi';
import { ago, money } from '../utils/format';
import { Sheet } from './Sheet';
import { useUsedGarages } from './GarageHistory';
import { RatingSummary, ReviewCard, ReviewsSection } from './ReviewCard';
import { BookedTag } from './BookedTag';

/** The garage behind a bid: its full profile when known, else what the bid carries. */
export const garageForBid = (b: Bid): Garage =>
  MOCK_GARAGES.find((g) => g.name === b.garageName) ?? {
    id: b.id,
    name: b.garageName,
    specialization: '',
    rating: b.rating,
    reviews: b.reviews,
    distance: b.distanceKm,
    status: 'open',
    phone: '',
    address: '',
    coords: b.coords,
    level: b.level,
  };

/** A review card's width: about one and a half show at once, so the next one peeks in. */
/** How many lines the garage's service tags make (they scroll sideways together). */
const SERVICE_TAG_ROWS = 4;

const REVIEW_W = 210;
const AVATAR_COLORS = ['#1e3a8a', '#0e9f6e', '#e5483d', '#8b5cf6', '#f59e0b', '#0891b2', '#db2777'];
const avatarColor = (id: string) => AVATAR_COLORS[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
const initialsOf = (name: string) =>
  (name.match(/[A-Za-z0-9]+/g) ?? [name]).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '🛠';

/**
 * A garage as owners judge it: its level, the four rating dimensions, and reviews with
 * the garage's public replies. Every review comes from a job closed with an owner's code.
 */
/** A review card in the overview's sideways rail (like the place cards on a map): about 80% of the screen so the next one peeks in. */
const REVIEW_CARD_W = 290;

const offerEnds = (days: number) => (days <= 1 ? 'අද දක්වා' : `තව දින ${days}ක් ඉතිරියි`);

export const GarageReviewsSheet: React.FC<{
  garage: Garage | null;
  onClose: () => void;
  /** Opened from a bid: its offer on top, and accepting it. */
  bid?: Bid;
  onAccept?: () => void;
  /** Where the pop-up's top edge stops, measured from the top of the screen (so it can stop just under a page title). */
  topInset?: number;
  /** This bid is the lowest one: its accept button is the soft green of the Bids cards (otherwise the soft blue). */
  lowestBid?: boolean;
  /** A colour for the backdrop behind the pop-up (instead of the dark dim). */
  backdropColor?: string;
  /** Removes this bid from the list (a quiet link under the accept button, not a mark on the card). */
  onDecline?: () => void;
  /** Opened from Home: call or book this garage. */
  onCall?: () => void;
  /** The offer the owner chose in its detail sheet comes with the booking. */
  onBook?: (offer?: GarageOffer) => void;
  /** Brings this profile back when a form opened from it (the inquiry) is cancelled. */
  onReopen?: (garage: Garage) => void;
  /** Opened from a service category: the inquiry form starts on that service. */
  inquiryCategoryId?: string;
}> = ({ garage, onClose, bid, onAccept, topInset, lowestBid, backdropColor, onDecline, onCall, onBook, onReopen, inquiryCategoryId }) => {
  const [shown, setShown] = useState(garage);
  useEffect(() => {
    if (garage) setShown(garage);
  }, [garage]);
  const garageId = garage?.id;
  const user = useUserLocation();
  // The profile is split into four tabs so it reads one topic at a time instead of as one long scroll.
  const [tab, setTab] = useState<'overview' | 'info' | 'media' | 'reviews'>('overview');
  const [allStaff, setAllStaff] = useState(false);
  const [offerOpen, setOfferOpen] = useState<GarageOffer | null>(null);
  const usedGarage = useUsedGarages();
  // The same figure as the bid's card: with the offer this owner gets.
  const deal = bid && garage ? bidDeal(bid, garageProfileContent(garage).offers, usedGarage(garage)) : undefined;
  const bidTotal = bid ? bid.price - (deal?.amount ?? 0) : 0;
  // The cover is a row of the garage's photos and videos that scrolls sideways, one at a time.
  const [coverW, setCoverW] = useState(0);
  const [slide, setSlide] = useState(0);
  const saves = useSavedGarages();
  // Tapping the address in the details scrolls down to the small map; tapping that map opens the full one.
  const { notify } = useNotice();
  // Opens something outside the app (the phone's own mail or dialler); says so when the device cannot.
  const openOutside = (url: string, fail: string) => {
    Linking.openURL(url).catch(() => notify({ icon: '⚠️', title: fail, body: '', tone: 'danger' }));
  };
  const mapY = useRef(0);
  // The hours row opens the Information tab and scrolls to its opening hours (once that tab has drawn them).
  const wantHours = useRef(false);
  const [scrollTarget, setScrollTarget] = useState({ y: 0, key: 0 });
  useEffect(() => {
    setTab('overview');
    setSlide(0);
  }, [garageId]);

  const g = garage ?? shown;
  const chat = useChat();
  // OnChat replaces WhatsApp: the profile closes and the chat with this garage opens.
  const startChat = (compose: boolean) => {
    if (!g) return;
    onClose();
    chat.open({ id: `garage:${g.id}`, title: g.name, subtitle: 'ගරාජ පැතිකඩ', phone: g.phone, profile: 'garage', inquiry: { categoryId: inquiryCategoryId, compose } });
  };
  const openChat = () => startChat(false);
  // "Send an inquiry" opens the same chat with the inquiry form ready.
  // The form opens by itself; the chat opens only once it is sent, and cancelling it brings this profile back.
  const askInquiry = () => {
    if (!g) return;
    const shownGarage = g;
    onClose();
    chat.askInquiry({ id: `garage:${g.id}`, title: g.name, subtitle: 'ගරාජ පැතිකඩ', phone: g.phone, profile: 'garage', inquiry: { categoryId: inquiryCategoryId, compose: false } }, onReopen ? () => onReopen(shownGarage) : undefined);
  };
  if (!g) return null;
  const level = g.level ? LEVELS.find((l) => l.id === g.level) : undefined;
  const info = GARAGE_INFO[g.id];
  const content = garageProfileContent(g);
  // The offer worth most to the owner: the biggest percent off, else the first one.
  const bestOfferId = [...content.offers].sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0))[0]?.id;
  const totalJobs = content.services.reduce((n, sv) => n + sv.jobs, 0);
  // Opened from a service category (the garages list): the services shown are that category's own sub-services (Tyres: wheel alignment, balancing, tyre
  // replacement ...), with the category's picture; opened from anywhere else, the garage's own mix of services.
  // The service tags go in four rows that scroll sideways together: each tag joins the row that is shortest so far, so the rows end up about equally long.
  const focusCat = inquiryCategoryId ? SERVICE_CATEGORIES.find((c) => c.id === inquiryCategoryId) : undefined;
  const serviceTiles: { id: string; name: string; icon: string; color: string; isNew: boolean; categoryId?: string }[] = focusCat
    ? focusCat.subcategories.map((name, i) => ({ id: `${focusCat.id}-${i}`, name, icon: focusCat.icon, color: focusCat.color, isNew: false, categoryId: focusCat.id }))
    : content.services.map((sv) => ({ id: sv.id, name: sv.name, icon: sv.icon, color: sv.color, isNew: sv.isNew }));
  const tagRows = (() => {
    const rows: (typeof serviceTiles)[] = Array.from({ length: Math.min(SERVICE_TAG_ROWS, serviceTiles.length) }, () => []);
    const widths = rows.map(() => 0);
    for (const t of serviceTiles) {
      const shortest = widths.indexOf(Math.min(...widths));
      rows[shortest].push(t);
      widths[shortest] += t.name.length * 7 + 40;
    }
    return rows;
  })();
  const cover = GARAGE_COVERS[g.id];
  const open = g.status === 'open';
  const todayHours = content.hours[(new Date().getDay() + 6) % 7]?.open ?? null;
  const closesAt = todayHours?.split('–')[1]?.trim();
  const stars = Math.round(g.rating);
  const shareGarage = () => Share.share({ message: `${g.name}${g.address ? ' · ' + g.address : ''}${g.phone ? ' · ' + g.phone : ''} (OnGarage)` }).catch(() => undefined);
  // The cover photo first, then the garage's photos, then its videos.
  const coverMedia: { id: string; kind: 'photo' | 'video'; source?: ImageSourcePropType; caption: string; length?: string }[] = [
    { id: 'cover', kind: 'photo', source: cover, caption: g.name },
    ...content.gallery.map((p) => ({ id: p.id, kind: 'photo' as const, source: p.source, caption: p.caption })),
    ...content.reels.map((r) => ({ id: r.id, kind: 'video' as const, source: r.thumb, caption: r.title, length: r.length })),
  ];

  const hero = (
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

  // The name, the actions and the tabs stay pinned at the top once the photo has scrolled away; the rest scrolls under them.
  const heroSticky = (
    <View style={styles.stickyHero}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.placeActions}>
          {[
            { id: 'dir', icon: '🧭', label: 'දිශාවන්', primary: true, onPress: () => Linking.openURL(directionsUrl(g.coords, user.coords)) },
            { id: 'call', icon: '📞', label: 'අමතන්න', onPress: () => (onCall ? onCall() : g.phone ? Linking.openURL(`tel:${g.phone.replace(/\s/g, '')}`) : undefined) },
            { id: 'wa', icon: '💬', label: 'OnChat', onPress: openChat },
            { id: 'save', icon: saves.isSaved(g.id) ? '♥' : '♡', label: saves.isSaved(g.id) ? 'සුරැකිණි' : 'සුරකින්න', on: saves.isSaved(g.id), onPress: () => saves.toggle(g.id) },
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

  return (
    <>
    <Sheet
      visible={!!garage}
      title={g.name}
      subtitle={`★ ${g.rating.toFixed(1)} · සමාලෝචන ${g.reviews}`}
      onClose={onClose}
      hero={hero}
      heroSticky={heroSticky}
      scrollTarget={scrollTarget}
      topInset={0}
      heroFull
      backdropColor={backdropColor}
      compact
      roomy
      noDividers
      footer={
        bid && onAccept ? (
          <View>
            {/* The same accept button as on the Bids cards: a soft fill with the thin yellow edge. */}
            <Pressable style={[styles.acceptBtn, lowestBid && styles.acceptBtnLowest]} onPress={onAccept} accessibilityRole="button" accessibilityLabel="Accept this bid">
              <Text style={[styles.acceptBtnText, lowestBid && styles.acceptBtnTextLowest]}>✓ පිළිගන්න · {money(bidTotal)}</Text>
            </Pressable>
            {!!onDecline && (
              <Pressable style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }} onPress={onDecline} hitSlop={6} accessibilityRole="button" accessibilityLabel="Remove this bid">
                <Text style={{ fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted }}>ලංසුව ඉවත් කරන්න</Text>
              </Pressable>
            )}
          </View>
        ) : onBook ? (
          <View style={styles.actions}>
            <View style={styles.flex1}>
              <ActionButton label="විමසීම" icon="❓" variant="ghost" compact onPress={askInquiry} />
            </View>
            <View style={styles.flex2}>
              <ActionButton label="වෙන් කරන්න" icon="📅" variant="primary" compact onPress={() => onBook()} />
            </View>
          </View>
        ) : undefined
      }
    >
      <View style={{ paddingHorizontal: 5 }}>
      {bid && (
        <View style={styles.bidHero} accessibilityLabel="Bid summary">
          <View style={styles.bidHeroTop}>
            <View style={styles.flex1}>
              <Text style={styles.bidHeroLabel}>💰 ඔබගේ රැකියාවට ලංසුව</Text>
              <MoneyText icon style={styles.bidHeroPrice}>{money(bidTotal)}</MoneyText>
              {!!deal?.amount && <Text style={styles.bidHeroLabel}>🎁 {deal.title} · {money(bid!.price)} වෙනුවට</Text>}
            </View>
            <View style={styles.bidHeroTag}>
              <Text style={styles.bidHeroTagText}>ලංසුව</Text>
            </View>
          </View>
          <View style={styles.bidHeroChips}>
            <View style={styles.bidHeroChip}>
              <Text style={styles.bidHeroChipText}>🛡️ මාස {bid.warrantyMonths} වගකීම</Text>
            </View>
            <View style={styles.bidHeroChip}>
              <Text style={styles.bidHeroChipText}>⏱️ පැය {bid.estHours}</Text>
            </View>
            <View style={styles.bidHeroChip}>
              <Text style={styles.bidHeroChipText}>📍 {bid.distanceKm} km</Text>
            </View>
            {!!bid.travelFee && (
              <View style={[styles.bidHeroChip, { backgroundColor: 'rgba(245, 158, 11, 0.25)' }]} accessibilityLabel="Bid includes travel fee">
                <Text style={styles.bidHeroChipText}>🚗 ගමන් ගාස්තුව ඇතුළුව · LKR {bid.travelFee.toLocaleString()}</Text>
              </View>
            )}
          </View>
        </View>
      )}
      {tab === 'overview' && (
        <>
      <View style={styles.gmList}>
          {/* ⌄ = a jump further down this page; › = more detail in another tab; the outlined verb = leaves the app (the phone's own mail app). */}
          <Pressable style={styles.gmRow} onPress={() => setScrollTarget((t) => ({ y: 250 + 4 + mapY.current - 12, key: t.key + 1 }))} accessibilityLabel="Address: show on the map below">
            <Text style={styles.gmIcon}>📍</Text>
            <View style={styles.flex1}><Text style={styles.gmText}>{g.address || g.name}</Text></View>
            <Text style={styles.gmChevron}>⌄</Text>
          </Pressable>
          <Pressable style={styles.gmRow} onPress={() => { wantHours.current = true; setTab('info'); }} accessibilityLabel="Hours: see all opening hours">
            <Text style={styles.gmIcon}>🕗</Text>
            <View style={styles.flex1}>
              <Text style={styles.gmText}>
                {todayHours ? (
                  <>
                    <Text style={open ? styles.placeOpen : styles.placeClosed}>{open ? 'දැන් විවෘතයි' : 'දැන් වසා ඇත'}</Text>
                    {open && closesAt ? ` · ${closesAt} දක්වා` : ` · අද ${todayHours}`}
                  </>
                ) : (
                  'අද වසා ඇත'
                )}
              </Text>
            </View>
            <Text style={styles.gmChevron}>›</Text>
          </Pressable>
          <Pressable style={styles.gmRow} onPress={() => openOutside(`mailto:${content.contact.email}`, 'ඊමේල් යෙදුමක් විවෘත කළ නොහැක')} accessibilityLabel="Write an email">
            <Text style={styles.gmIcon}>✉️</Text>
            <View style={styles.flex1}><Text style={styles.gmText} numberOfLines={1}>{content.contact.email}</Text></View>
            <View style={styles.gmPill}>
              <Text style={styles.gmPillText}>ලියන්න</Text>
            </View>
          </Pressable>
      </View>
      {content.offers.length > 0 && <Text style={styles.sectionTitle}>🎁 දැනට ඇති දීමනා</Text>}
      {content.offers.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {content.offers.map((o) => (
          <Pressable key={o.id} style={styles.offerCard} onPress={() => setOfferOpen(o)} accessibilityRole="button" accessibilityLabel={`Offer ${o.title}`}>
            <Text style={styles.offerCardIcon}>{o.icon}</Text>
            <Text style={styles.offerCardTitle} numberOfLines={2}>
              {o.title}
            </Text>
            <Text style={styles.offerCardDetail} numberOfLines={2}>
              {o.daysLeft !== null ? offerEnds(o.daysLeft) : o.detail}
            </Text>
            <Text style={styles.offerCardMore}>විස්තර ›</Text>
            {content.offers.length > 1 && o.id === bestOfferId && (
              <View style={styles.offerBest}>
                <Text style={styles.offerBestText}>හොඳම</Text>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>}

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitleBare}>🛠️ ලබාදෙන සේවා{focusCat ? ` · ${focusCat.name}` : ''}</Text>
        <View style={styles.jobsPill}>
          <Text style={styles.jobsPillText}>✓ රැකියා {totalJobs}</Text>
        </View>
      </View>
      {/* The services as tags (a tint of the category's colour, no icon, no box) in four rows that scroll sideways together. */}
      {/* Two scrollers, each with two rows: the top pair and the bottom pair can be dragged sideways separately. */}
      <View style={styles.serviceTagGrid}>
        {[tagRows.slice(0, Math.ceil(tagRows.length / 2)), tagRows.slice(Math.ceil(tagRows.length / 2))]
          .filter((group) => group.length > 0)
          .map((group, g) => (
            <ScrollView key={g} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serviceTagRows}>
              <View style={styles.serviceTagGrid}>
                {group.map((row, r) => (
                  <View key={r} style={styles.serviceTagRow}>
                    {row.map((sv) => (
                      <View key={sv.id} style={styles.serviceTag} accessibilityLabel={`Service ${sv.name}`}>
                        <Text style={styles.serviceTagText}>{sv.name}</Text>
                        {sv.isNew && (
                          <View style={styles.newBadge}>
                            <Text style={styles.newBadgeText}>අලුත්</Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          ))}
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitleBare}>⚡ ගරාජය පළ කළ Gigs</Text>
        <Text style={styles.sub}>{content.gigs.length} පැකේජ</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {content.gigs.map((gg) => (
          <View key={gg.id} style={styles.gig} accessibilityLabel={`Gig ${gg.title}`}>
            <Image source={gg.image} style={styles.gigImg} resizeMode="cover" />
            <View style={styles.gigBody}>
              <Text style={styles.gigPrice}>LKR {gg.price.toLocaleString()}</Text>
              <Text style={styles.gigTitle} numberOfLines={2}>
                {gg.title}
              </Text>
              <Text style={styles.sub} numberOfLines={2}>
                {gg.detail}
              </Text>
              <View style={styles.gigMeta}>
                <Text style={styles.gigMetaText}>⏱️ පැය {gg.hours}</Text>
                <Text style={styles.gigMetaText}>★ {gg.rating.toFixed(1)} ({gg.orders})</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>



      {/* A few of the reviews, at the foot of the overview: a touch on one goes to the main reviews tab. */}
      {!!g.recentReviews?.length && (
        <>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitleBare}>⭐ සමාලෝචන</Text>
            <Pressable onPress={() => setTab('reviews')} hitSlop={8} accessibilityLabel="See all reviews">
              <Text style={styles.seeAll}>සියල්ල ›</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={REVIEW_CARD_W + 10} decelerationRate="fast" contentContainerStyle={styles.reviewRail}>
          {g.recentReviews.slice(0, 5).map((r) => (
            <Pressable key={r.id} style={styles.reviewSlot} onPress={() => setTab('reviews')} accessibilityLabel={`Reviews: ${r.customer}`}>
              <View pointerEvents="none">
                <ReviewCard review={{ id: r.id, name: r.customer, rating: r.rating, at: r.at, text: r.text, meta: '✓ කේතයෙන් අවසන් කළ රැකියාවක්', reply: r.reply ? { by: g.name, text: r.reply.text, at: r.reply.at } : undefined }} />
              </View>
            </Pressable>
          ))}
          </ScrollView>
        </>
      )}

      <Text style={styles.sectionTitle}>📍 ගරාජය ඇති ස්ථානය</Text>
      <View style={styles.mapCard} onLayout={(e) => { mapY.current = e.nativeEvent.layout.y; }}>
        <View style={styles.mapBox}>
          <GoogleMap
            style={StyleSheet.absoluteFill}
            center={g.coords}
            zoom={15}
            renderOverlay={(project) => {
              const pt = project(g.coords);
              return pt ? (
                <View style={[styles.mapPin, { left: pt.x, top: pt.y }]} pointerEvents="none">
                  <Text style={styles.mapPinEmoji}>📍</Text>
                </View>
              ) : null;
            }}
          />
          {/* A touch on the small map opens the real map with the way there. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => Linking.openURL(directionsUrl(g.coords, user.coords))} accessibilityRole="button" accessibilityLabel="Open the map" />
        </View>
        <View style={styles.mapFooter}>
          <View style={styles.flex1}>
            <Text style={styles.serviceName} numberOfLines={1}>
              {g.address || g.name}
            </Text>
            <Text style={styles.sub}>ඔබගෙන් {g.distance} km</Text>
          </View>
          <Pressable style={styles.dirBtn} onPress={() => Linking.openURL(directionsUrl(g.coords, user.coords))} accessibilityLabel="Directions to the garage">
            <Text style={styles.dirBtnText}>🗺️ දිශාවන්</Text>
          </Pressable>
        </View>
      </View>

      {level && (
        <View style={styles.box}>
          <LevelBadge level={level.id} />
          <Text style={styles.sub}>{level.note} · OnGarage මට්ටම් තීරණය වන්නේ අවසන් කළ රැකියා, ශ්‍රේණිය සහ ගැටලු අනුපාතය අනුවය.</Text>
        </View>
      )}

        </>
      )}
      {tab === 'info' && (
        <>
          <Text style={styles.sectionTitle}>✅ සහතික සහ අනුමැතිය</Text>
          <View style={styles.box}>
            {content.certifications.map((c) => (
              <View key={c.id} style={styles.certRow}>
                <Text style={styles.infoIcon}>{c.icon}</Text>
                <View style={styles.flex1}>
                  <Text style={styles.infoValue}>{c.title}</Text>
                  <Text style={styles.sub}>{c.note}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={styles.sectionTitle}>💰 සේවා ගාස්තු</Text>
          <View style={styles.box}>
            {content.rates.map((r) => (
              <View key={r.id} style={styles.rateRow}>
                <Text style={styles.rateName} numberOfLines={1}>
                  {r.icon} {r.name}
                </Text>
                <Text style={styles.ratePrice}>LKR {r.labour.toLocaleString()} සිට</Text>
              </View>
            ))}
            <View style={styles.rateNoteBox}>
              <Text style={[styles.rateNote, styles.rateNoteMain]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>ශ්‍රම ගාස්තු පමණි · කොටස් වෙනම</Text>
              <Text style={styles.rateNote} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>නිශ්චිත මිල පරීක්ෂාවෙන් පසු</Text>
            </View>
          </View>

          <Text
            style={styles.sectionTitle}
            onLayout={(e) => {
              if (!wantHours.current) return;
              wantHours.current = false;
              const top = e.nativeEvent.layout.y;
              setScrollTarget((t) => ({ y: 250 + 4 + top - 12, key: t.key + 1 }));
            }}
          >
            🕗 සේවා කාලය
          </Text>
          <View style={styles.box}>
            {(() => {
              const todayIdx = (new Date().getDay() + 6) % 7;
              const groups: { first: string; last: string; open: string | null; today: boolean }[] = [];
              content.hours.forEach((h, i) => {
                const last = groups[groups.length - 1];
                if (last && last.open === (h.open ?? null)) {
                  last.last = h.day;
                  last.today = last.today || i === todayIdx;
                } else groups.push({ first: h.day, last: h.day, open: h.open ?? null, today: i === todayIdx });
              });
              return groups.map((gr) => (
                <View key={gr.first} style={[styles.hourRow, gr.today && styles.hourRowToday]}>
                  <Text style={[styles.hourDay, gr.today && styles.hourToday]}>
                    {gr.first === gr.last ? gr.first : `${gr.first} – ${gr.last}`}
                    {gr.today ? ' · අද' : ''}
                  </Text>
                  <Text style={[styles.hourTime, !gr.open && styles.hourClosed, gr.today && styles.hourToday]}>{gr.open ?? 'වසා ඇත'}</Text>
                </View>
              ));
            })()}
            <View style={[styles.noteBox, content.emergency24 && styles.noteBoxOn]}>
              <Text style={[styles.noteText, content.emergency24 && styles.noteTextOn]}>
                {content.emergency24 ? '🚨 ' : '🗓️ '}
                {content.holiday}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>🚗 භාරගන්නා වාහන වර්ග</Text>
          <View style={styles.chipWrap}>
            {content.vehicleTypes.map((v) => (
              <View key={v} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{v}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.sectionTitle}>🔧 විශේෂඥතාව ඇති වාහන බ්‍රෑන්ඩ්</Text>
          <View style={styles.chipWrap}>
            {content.brands.map((b) => (
              <View key={b} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{b}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>🏢 ගරාජයේ පහසුකම්</Text>
          <View style={styles.chipWrap}>
            {content.facilities.map((f) => (
              <View key={f} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{f}</Text>
              </View>
            ))}
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitleBare}>👷 කාර්ය මණ්ඩලය · {content.staff.length}</Text>
            {content.staff.length > 1 && (
              <Pressable onPress={() => setAllStaff((v) => !v)} hitSlop={8} accessibilityLabel={allStaff ? 'Show fewer staff' : 'Show all staff'}>
                <Text style={styles.seeAll}>{allStaff ? 'අඩු කරන්න ‹' : 'සියල්ල ›'}</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.box}>
            {(allStaff ? content.staff : content.staff.slice(0, 1)).map((st) => (
              <View key={st.id} style={styles.staffRow}>
                <View style={[styles.staffAvatar, { backgroundColor: avatarColor(st.id + g.id) }]}>
                  <Text style={styles.staffAvatarText}>{st.name.slice(0, 1)}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.infoValue}>{st.name}</Text>
                  <Text style={styles.sub}>
                    {st.role} · අත්දැකීම් වසර {st.years}
                  </Text>
                </View>
                <View style={styles.certPill}>
                  <Text style={styles.certPillText}>{st.cert}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>📞 සම්බන්ධතා තොරතුරු</Text>
          <View style={styles.box}>
            {!!content.contact.hotline && (
            <Pressable style={styles.infoLine} onPress={() => Linking.openURL(`tel:${content.contact.hotline.replace(/\s/g, '')}`)} accessibilityLabel="Call hotline">
              <Text style={styles.infoIcon}>☎️</Text>
              <View style={styles.flex1}>
                <Text style={styles.sub}>Hotline</Text>
                <Text style={styles.infoValue}>{content.contact.hotline}</Text>
              </View>
              <Text style={styles.infoAction}>අමතන්න ›</Text>
            </Pressable>
            )}
            <Pressable style={styles.infoLine} onPress={() => Linking.openURL(`mailto:${content.contact.email}`)} accessibilityLabel="Send email">
              <Text style={styles.infoIcon}>✉️</Text>
              <View style={styles.flex1}>
                <Text style={styles.sub}>විද්‍යුත් තැපෑල</Text>
                <Text style={styles.infoValue}>{content.contact.email}</Text>
              </View>
              <Text style={styles.infoAction}>ලියන්න ›</Text>
            </Pressable>
          </View>

        </>
      )}
      {tab === 'media' && (
        <>
      <Text style={styles.sectionTitle}>📸 අලුතින් එක් කළ ඡායාරූප</Text>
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

      <Text style={styles.sectionTitle}>🎬 වීඩියෝ රීල්ස්</Text>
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
      )}
      {tab === 'reviews' && (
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
      )}
      </View>
    </Sheet>
    <Sheet
      visible={!!offerOpen}
      title="දීමනාව"
      onClose={() => setOfferOpen(null)}
      compact
      noDividers
      footer={
        offerOpen && onBook && !(offerOpen.firstVisitOnly && usedGarage(g)) ? (
          <ActionButton label="මෙම දීමනාව සමඟ වෙන් කරන්න" icon="📅" variant="primary" onPress={() => { const o = offerOpen; setOfferOpen(null); onBook(o); }} />
        ) : undefined
      }
    >
      {offerOpen && (
        <View style={styles.offerSheet}>
          <View style={[styles.offerSheetHead, { backgroundColor: offerOpen.tone }]}>
            <Text style={styles.offerCardIcon}>{offerOpen.icon}</Text>
            <Text style={styles.offerSheetTitle}>{offerOpen.title}</Text>
            <Text style={styles.offerCardDetail}>{offerOpen.daysLeft !== null ? offerEnds(offerOpen.daysLeft) : 'අවසන් දිනයක් නැත'}</Text>
          </View>
          <Text style={styles.offerSheetLabel}>කොන්දේසි</Text>
          {offerOpen.terms.map((t) => (
            <View key={t} style={styles.offerSheetRow}>
              <Text style={styles.offerSheetTick}>✓</Text>
              <Text style={styles.offerSheetTerm}>{t}</Text>
            </View>
          ))}
          {offerOpen.firstVisitOnly && usedGarage(g) && <Text style={styles.offerSheetNote}>ඔබ මෙම ගරාජයෙන් දැනටමත් සේවාවක් ලබා ඇති නිසා මෙම දීමනාව ඔබට අදාළ නොවේ.</Text>}
          {!onBook && <Text style={styles.offerSheetNote}>මෙම දීමනාව ලබාගැනීමට ගරාජය වෙන් කිරීමේදී එය තෝරන්න.</Text>}
        </View>
      )}
    </Sheet>
    </>
  );
};

// Exported so the OnMart shop profile (components/mart/ShopSheet) uses the very same profile styles.
export const styles = themedStyles(() =>
  StyleSheet.create({
    // No thin divider lines in the profile (under the tabs, between the contact rows, between service rows): the sections are told apart by their spacing.
    tabs: { flexDirection: 'row', marginTop: 12 },
    tabBtn: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderBottomWidth: 3, borderBottomColor: 'transparent' },
    tabBtnOn: { borderBottomColor: '#1e3a8a' },
    tabText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    tabTextOn: { color: '#1e3a8a', fontFamily: FONTS.bodyBold },
    // The profile's sections breathe: 22px above every section heading and 4px more under it, and the cards / chips of a row sit 10px apart.
    sectionTitle: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 24, marginBottom: 10 },
    hRow: { gap: 10, paddingRight: 10 },
    offerBest: { position: 'absolute', top: 8, right: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: '#facc15' },
    offerBestText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#1e3a8a' },
    offerSheet: { gap: 10 },
    offerSheetHead: { padding: 16, borderRadius: 18, gap: 6 },
    offerSheetTitle: { fontSize: 18, lineHeight: 26, fontFamily: FONTS.titleBold, color: '#ffffff' },
    offerSheetLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 6 },
    offerSheetRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    offerSheetTick: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#10b981' },
    offerSheetTerm: { flex: 1, fontSize: 14.5, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    offerSheetNote: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 4 },
    offerCard: { width: 168, minHeight: 116, padding: 12, borderRadius: 14, gap: 4, backgroundColor: '#1e3a8a' },
    offerCardIcon: { fontSize: 22 },
    offerCardTitle: { fontSize: 14, fontFamily: FONTS.titleBold, color: '#ffffff', lineHeight: 17 },
    offerCardMore: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: '#ffffff', marginTop: 'auto' },
    offerCardDetail: { fontSize: 12, lineHeight: 17, fontFamily: FONTS.bodyMedium, color: 'rgba(255,255,255,0.9)' },
    sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
    reviewRail: { gap: 10, paddingRight: 16 },
    reviewSlot: { width: REVIEW_CARD_W },
    seeAll: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    sectionTitleBare: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2 },
    jobsPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(16, 185, 129, 0.15)' },
    jobsPillText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: Colors.success },
    serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    // Small cards, so several of the garage's services show at once (no per-service job count any more).
    serviceTagRows: { paddingRight: 10 },
    serviceTagGrid: { gap: 8 },
    serviceTagRow: { flexDirection: 'row', gap: 8, alignSelf: 'flex-start' },
    serviceTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 32, borderRadius: 16, borderWidth: 1, backgroundColor: Colors.subtleFill, borderColor: Colors.subtleBorder },
    serviceTagText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    moreBtn: { alignSelf: 'center', paddingHorizontal: 16, height: 36, borderRadius: 8, justifyContent: 'center', backgroundColor: 'rgba(36, 87, 230, 0.1)' },
    moreBtnText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: '#1e3a8a' },
    gig: { width: 210, borderRadius: 12, overflow: 'hidden', backgroundColor: Colors.bgCard, borderWidth: 1.5, borderColor: '#f59e0b', ...elevation1() },
    gigImg: { width: '100%', height: 104, backgroundColor: Colors.subtleFill },
    gigTag: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center' },
    gigTagText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    gigBody: { padding: 12, gap: 3 },
    gigPrice: { fontSize: 17, fontFamily: FONTS.bodyBold, color: Colors.textMain, lineHeight: 22 },
    gigTitle: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain, lineHeight: 17 },
    gigMeta: { flexDirection: 'row', justifyContent: 'space-between' },
    gigMetaText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    gigBtn: { alignSelf: 'flex-start', marginTop: 2, paddingHorizontal: 14, height: 30, borderRadius: 8, justifyContent: 'center', backgroundColor: '#1e3a8a' },
    gigBtnText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    serviceList: { borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), overflow: 'hidden', ...elevation1() },
    serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
    serviceName: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    newBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: '#ef4444' },
    newBadgeText: { fontSize: 9, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    photoTile: { width: 128, gap: 5 },
    photoImg: { width: 128, height: 128, borderRadius: 12, backgroundColor: Colors.subtleFill },
    photoCaption: { fontSize: 10.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    reel: { width: 118, height: 190, borderRadius: 12, overflow: 'hidden', backgroundColor: Colors.subtleFill },
    reelImg: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    reelShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5, 10, 25, 0.38)' },
    reelPlay: { position: 'absolute', top: 70, left: 39, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.88)' },
    reelPlayText: { fontSize: 15, color: '#1b2a49', marginLeft: 2 },
    reelLength: { position: 'absolute', top: 8, right: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.55)' },
    reelLengthText: { fontSize: 10, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    reelMeta: { position: 'absolute', left: 8, right: 8, bottom: 8, gap: 2 },
    reelTitle: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#ffffff', lineHeight: 14 },
    reelViews: { fontSize: 10, fontFamily: FONTS.bodyMedium, color: 'rgba(255,255,255,0.85)' },
    mapCard: { borderRadius: 12, overflow: 'hidden', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    mapBox: { height: 160, backgroundColor: Colors.subtleFill },
    mapPin: { position: 'absolute', transform: [{ translateX: -8 }, { translateY: -20 }] },
    mapPinEmoji: { fontSize: 18 },
    mapFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
    dirBtn: { paddingHorizontal: 16, height: 44, borderRadius: 22, justifyContent: 'center', backgroundColor: '#1e3a8a' },
    dirBtnText: { fontSize: 13.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    coverWrap: { height: 250, overflow: 'hidden' },
    cover: { width: '100%', height: '100%' },
    coverSlide: { height: '100%' },
    coverPlay: { position: 'absolute', alignSelf: 'center', top: '38%', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 2, borderColor: '#ffffff' },
    coverPlayText: { fontSize: 22, color: '#ffffff', marginLeft: 3 },
    coverCount: { position: 'absolute', right: 16, bottom: 46, paddingHorizontal: 10, height: 22, borderRadius: 11, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
    coverCountText: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    coverVideoTag: { position: 'absolute', left: 16, top: 64, maxWidth: '70%', paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
    coverVideoTagText: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    coverDots: { position: 'absolute', left: 0, right: 0, bottom: 44, flexDirection: 'row', justifyContent: 'center', gap: 5 },
    coverDotsSlim: { bottom: 12 },
    coverCountSlim: { bottom: 8 },
    coverDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
    coverDotOn: { width: 16, backgroundColor: '#ffffff' },
    coverShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8, 16, 36, 0.22)' },
    coverGrip: { position: 'absolute', top: 8, alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.7)' },
    coverClose: { position: 'absolute', top: 16, right: 16, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
    coverCloseText: { fontSize: 13, fontWeight: '700', color: '#1f2937' },
    statusPill: { position: 'absolute', left: 16, top: 16, paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: 'center' },
    statusOpen: { backgroundColor: 'rgba(16, 185, 129, 0.92)' },
    statusClosed: { backgroundColor: 'rgba(100, 116, 139, 0.92)' },
    coverCategory: { position: 'absolute', left: 16, top: 50, maxWidth: '70%', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
    coverCategoryText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    statusText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    identity: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 6, marginTop: -34 },
    avatarRing: { width: 84, height: 84, borderRadius: 42, padding: 4, backgroundColor: Colors.sheetBg },
    avatar: { flex: 1, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 26, fontFamily: FONTS.titleBold, color: '#ffffff', letterSpacing: 0.5 },
    avatarBadge: { position: 'absolute', right: -2, bottom: 0, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sheetBg, borderWidth: 2, borderColor: Colors.sheetBg },
    avatarBadgeText: { fontSize: 15 },
    identityText: { flex: 1, paddingBottom: 6, gap: 2 },
    name: { fontSize: 19, fontFamily: FONTS.titleBold, color: Colors.textMain },
    specialization: { fontSize: 12, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    statRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 6, marginTop: 14, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    stat: { flex: 1, alignItems: 'center', gap: 2 },
    statValue: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    statLabel: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    statDivider: { width: 1, height: 26, backgroundColor: Colors.borderColor },
    contactLine: { fontSize: 13, fontFamily: FONTS.bodyMedium, color: Colors.textSoft, lineHeight: 18 },
    offerChip: { alignSelf: 'flex-start', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 8, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    offerText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: Colors.warning },
    box: { padding: 12, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), gap: 4, ...elevation1() },
    dimRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    dimLabel: { width: 118, fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textSoft },
    track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.subtleFill, overflow: 'hidden' },
    fill: { height: 6, borderRadius: 3, backgroundColor: Colors.warning },
    dimValue: { width: 26, textAlign: 'right', fontSize: 11, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    review: { width: REVIEW_W, padding: 14, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), gap: 4, ...elevation1() },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    customer: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    stars: { fontSize: 13, color: Colors.warning },
    starsOff: { color: Colors.subtleBorder },
    text: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 20 },
    sub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 18 },
    reply: { marginTop: 4, padding: 10, borderRadius: 8, backgroundColor: Colors.subtleFill, gap: 2 },
    guaranteeBadge: { alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.14)' },
    guaranteeText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 18 },
    protected: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 17 },
    actions: { flexDirection: 'row', gap: 8 },
    flex1: { flex: 1 },
    flex2: { flex: 2 },
    bidHero: { padding: 16, gap: 12, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(96, 165, 250, 0.16)' : '#e3eeff' },
    bidHeroTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bidHeroLabel: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#93c5fd' : '#1d4ed8' },
    bidHeroPrice: { fontSize: 26, lineHeight: 32, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#dbeafe' : '#0f2f6b', letterSpacing: -0.5 },
    bidHeroTag: { paddingHorizontal: 12, height: 26, borderRadius: 8, justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(147, 197, 253, 0.22)' : '#c7dcfb' },
    bidHeroTagText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#93c5fd' : '#1d4ed8' },
    bidHeroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    bidHeroChip: { paddingHorizontal: 11, height: 28, borderRadius: 8, justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.7)' },
    bidHeroChipText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#bfdbfe' : '#1e3f86' },
    // A soft shadow under the pinned part, so its lower edge is seen against the content that scrolls beneath it.
    acceptBtn: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#dbeafe', borderWidth: 1.5, borderColor: '#facc15' },
    acceptBtnLowest: { backgroundColor: '#bbf7d0' },
    acceptBtnText: { fontSize: 15, fontFamily: FONTS.bodySemiBold, color: '#1e3a8a' },
    acceptBtnTextLowest: { color: '#15803d' },
    stickyHero: { paddingBottom: 8, backgroundColor: Colors.sheetBg, borderBottomWidth: 1, borderBottomColor: Colors.subtleBorder, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.16, shadowRadius: 10, elevation: 6, zIndex: 2 },
    place: { paddingHorizontal: 12, paddingTop: 16, paddingBottom: 4, gap: 6 },
    placeTop: { flexDirection: 'row', alignItems: 'center', gap: 16},
    placeLogo: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
    placeLogoText: { fontSize: 18, fontFamily: FONTS.titleBold, color: '#ffffff', letterSpacing: 0.5 },
    placeName: { fontSize: 22, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain, letterSpacing: -0.2 },
    placeRating: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap', marginTop: 4},
    placeRatingNum: { fontSize: 13.5, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    placeStars: { fontSize: 14, color: '#fbbc04', letterSpacing: 1 },
    placeMuted: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    placeType: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    placeStatus: { fontSize: 13, fontFamily: FONTS.bodyRegular },
    placeOpen: { fontFamily: FONTS.bodyBold, color: '#188038' },
    placeClosed: { fontFamily: FONTS.bodyBold, color: '#d93025' },
    placeActions: { gap: 16, paddingTop: 6, paddingBottom: 0, paddingLeft: 6, paddingRight: 6 },
    placeAction: { alignItems: 'center', gap: 8, minWidth: 64},
    placeActionCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#ffffff', borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0' },
    placeActionPrimary: { backgroundColor: '#1e3a8a', borderColor: '#1e3a8a' },
    placeActionOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(229, 72, 61, 0.16)' : '#eff6ff', borderColor: '#f5b5b0' },
    placeActionIcon: { fontSize: 19, color: '#1e3a8a' },
    placeActionLabel: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1e3a8a' },
    gmList: { marginHorizontal: 4 },
    gmRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 6, paddingHorizontal: 4 },
    gmIcon: { width: 26, fontSize: 18, textAlign: 'center' },
    gmPill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e8edf8', borderWidth: 1.5, borderColor: '#facc15' },
    gmPillText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: '#1e3a8a' },
    gmChevron: { fontSize: 20, color: Colors.textMuted, paddingRight: 4 },
    gmText: { fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 18 },
    infoLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    infoIcon: { fontSize: 18, width: 26, textAlign: 'center' },
    infoValue: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    infoAction: { fontSize: 11, fontFamily: FONTS.bodyBold, color: Colors.primary },
    rateNoteBox: { gap: 2, marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.subtleBorder },
    rateNote: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    rateNoteMain: { fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    hourRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8 },
    hourRowToday: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e3ecfd' },
    hourDay: { fontSize: 13, fontFamily: FONTS.bodyMedium, color: Colors.textMain },
    hourTime: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    hourClosed: { color: Colors.errorText },
    hourToday: { fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1d4ed8' },
    noteBox: { padding: 10, borderRadius: 8, backgroundColor: Colors.subtleFill },
    noteBoxOn: { backgroundColor: 'rgba(245, 158, 11, 0.14)' },
    noteText: { fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textSoft, lineHeight: 17 },
    noteTextOn: { color: Colors.warning, fontFamily: FONTS.bodySemiBold },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tagChip: { paddingHorizontal: 12, height: 32, borderRadius: 8, justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    tagChipText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    tagChipBrand: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e3ecfd', borderColor: 'transparent' },
    tagChipBrandText: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#1d4ed8' },
    staffRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    staffAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    staffAvatarText: { fontSize: 14, fontFamily: FONTS.titleBold, color: '#ffffff' },
    certPill: { paddingHorizontal: 8, height: 22, borderRadius: 6, justifyContent: 'center', backgroundColor: 'rgba(16, 185, 129, 0.14)' },
    certPillText: { fontSize: 9.5, fontFamily: FONTS.bodyBold, color: Colors.successText },
    rateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    rateName: { flex: 1, fontSize: 13.5, fontFamily: FONTS.bodyMedium, color: Colors.textMain },
    ratePrice: { fontSize: 13.5, fontFamily: FONTS.bodyBold, color: Colors.successText },
    certRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bidPrice: { fontSize: 17, fontFamily: FONTS.titleBold, color: Colors.success },
    replyLabel: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  })
);
