import { useNotice } from '../context/NoticeContext';
import { bidDeal } from '../utils/bidDeal';
import { useSavedGarages } from '../context/SavedGaragesContext';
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
import { useVehicles } from '../context/VehiclesContext';
import { servesVehicle } from './garageProfile/GarageFits';
import { styles } from './garageProfile/styles';
import { SERVICE_TAG_ROWS, offerEnds } from './garageProfile/helpers';
import { ProfileHero, ProfileSticky } from './garageProfile/ProfileHeader';
import { OverviewTab } from './garageProfile/OverviewTab';
import { InfoTab } from './garageProfile/InfoTab';
import { MediaTab } from './garageProfile/MediaTab';
import { ReviewsTab } from './garageProfile/ReviewsTab';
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
  const { activeVehicle, vehicles } = useVehicles();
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

  // Does this garage take the vehicle chosen on Home (its make and its type)? Said only when it can be said.
  const fit = activeVehicle ? (servesVehicle(content, activeVehicle) ? { ok: true, text: `ඔබේ ${activeVehicle.name} ගත හැක` } : { ok: false, text: `${activeVehicle.name} ගැන ගරාජයෙන් විමසන්න` }) : null;
  const hero = (<ProfileHero g={g} level={level} open={open} tab={tab} content={content} focusCat={focusCat} coverMedia={coverMedia} userCoords={user.coords} saved={saves.isSaved(g.id)} toggleSave={() => saves.toggle(g.id)} openChat={openChat} onCall={onCall} shareGarage={shareGarage} fit={fit} vehicles={vehicles} coverW={coverW} setCoverW={setCoverW} slide={slide} setSlide={setSlide} onClose={onClose} />);
  const heroSticky = <ProfileSticky tab={tab} setTab={setTab} />;

  return (
    <>
    <Sheet
      visible={!!garage}
      title={g.name}
      subtitle={`★ ${g.rating.toFixed(1)} · Reviews ${g.reviews}`}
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
                <Text style={{ fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted }}>ලංසුව ඉවත් කරන්න</Text>
              </Pressable>
            )}
          </View>
        ) : onBook ? (
          <View style={styles.actions}>
            <View style={styles.flex1}>
              <ActionButton label="විමසන්න" icon="💬" variant="ghost" compact onPress={askInquiry} />
            </View>
            <View style={styles.flex2}>
              <ActionButton label="වෙන් කරන්න" icon="📅" variant="primary" compact onPress={() => onBook()} />
            </View>
          </View>
        ) : undefined
      }
    >
      <View style={{ paddingHorizontal: 4 }}>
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
                <Text style={styles.bidHeroChipText}>🚗 ගමන් ගාස්තුව ඇතුළුව · රු. {bid.travelFee.toLocaleString()}</Text>
              </View>
            )}
          </View>
        </View>
      )}
      {tab === 'overview' && <OverviewTab g={g} content={content} level={level} open={open} todayHours={todayHours} closesAt={closesAt} bestOfferId={bestOfferId} totalJobs={totalJobs} focusCat={focusCat} tagRows={tagRows} setTab={setTab} setOfferOpen={setOfferOpen} setScrollTarget={setScrollTarget} mapY={mapY} wantHours={wantHours} userCoords={user.coords} openOutside={openOutside} />}
      {tab === 'info' && <InfoTab g={g} content={content} allStaff={allStaff} setAllStaff={setAllStaff} wantHours={wantHours} setScrollTarget={setScrollTarget} />}
      {tab === 'media' && <MediaTab g={g} content={content} setTab={setTab} />}
      {tab === 'reviews' && <ReviewsTab g={g} />}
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
export { styles };
