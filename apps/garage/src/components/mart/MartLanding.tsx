import React, { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BusinessTag, businessKindOfShop, Colors, etaMinutes, FONTS, partCategoriesFor, softCard, themedStyles, type PartCategoryOption, type ShopListing } from '@ongarage/shared';
import { GARAGE_COVERS } from '../../constants/home';
import { MartBannerCarousel } from './landing/MartBannerCarousel';
import { ShopRow } from './landing/ShopRow';
import { OfferTiles } from './landing/OfferTiles';
import { KitCards } from './landing/KitCards';
import { DealsSection } from './landing/DealsSection';
import { Reveal } from './Reveal';
import { SERVICE_KITS, type DealView, type KitOffer, type MartBanner, type ServiceKit } from '@ongarage/shared';
import { MART_FOREST, MART_GREEN, MART_LIME, MART_PANEL } from './martPalette';

const icon = {
  ac: require('../../../assets/mart/ac.png'),
  battery: require('../../../assets/mart/battery.png'),
  brakes: require('../../../assets/mart/brakes.png'),
  electrical: require('../../../assets/mart/electrical.png'),
  hybrid: require('../../../assets/mart/hybrid.png'),
  mechanical: require('../../../assets/mart/mechanical.png'),
  paint: require('../../../assets/mart/paint.png'),
  scan: require('../../../assets/mart/scan.png'),
  tuning: require('../../../assets/mart/tuning.png'),
  tyres: require('../../../assets/mart/tyres.png'),
  wash: require('../../../assets/mart/wash.png'),
};
/** The owner app's part category pictures, by category id (the same table as its PartCategoryGrid). */
const PART_ART: Record<string, ImageSourcePropType> = {
  brakes: icon.brakes, oils: icon.wash, engine: icon.mechanical, suspension: icon.tuning, electrical: icon.electrical, battery: icon.battery,
  lights: icon.scan, cooling: icon.ac, body: icon.paint, glass: icon.wash, tyres: icon.tyres, gearbox: icon.mechanical, exhaust: icon.tuning,
  hybrid: icon.hybrid, interior: icon.wash, safety: icon.scan, locks: icon.electrical,
};
const tileArt = (id: string): ImageSourcePropType => PART_ART[id] ?? icon.mechanical;
// Demo covers, chosen from the shop's id as the owner's ShopRow does.
const coverFor = (id: string) => GARAGE_COVERS[String(((Number(id.replace(/\D/g, '')) || 0) % 9) + 1)];

export type MartLandingProps = {
  query: string;
  onQueryChange: (value: string) => void;
  /** Search submitted from the search box: the shops' results (the map view) open. */
  onSearch: () => void;
  /** A Quick Parts tile: the part it stands for is searched. */
  onPickPart: (part: string) => void;
  onOpenMap: () => void;
  onAsk: () => void;
  onWall: () => void;
  /** How many shops nearby answer requests. */
  answering: number;
  /** Open the Requests tab (the answers row). */
  onOpenRequests: () => void;
  /** How many requests have answers waiting (the Requests tab's badge). */
  requests: number;
  /** The shops nearby, nearest first. */
  nearby: ShopListing[];
  onOpenShop: (shop: ShopListing) => void;
  /** Parts this garage has to buy for its booked jobs (the Job parts page). */
  jobParts: number;
  onOpenJobParts: () => void;
  /** Recommendations sent to shops (the referrals page). */
  referrals: number;
  onOpenReferrals: () => void;
  banners: MartBanner[];
  offers: any[];
  deals: DealView[];
  now: number;
  kitBest: Record<string, KitOffer | undefined>;
  rows: { nearest: ShopListing[]; topRated: ShopListing[]; fast: ShopListing[] };
  featured: ShopListing[];
  bought: { shops: ShopListing[]; notes: Record<string, string> };
  onOpenTarget: (t: any) => void;
  onOpenDeal: (d: DealView) => void;
  onOpenKit: (k: ServiceKit) => void;
  onSeeAll: () => void;
  onScroll: (e: any) => void;
  /** The page's scroll handlers (the pinned-edge tracker), spread onto the list. */
  scrollProps: object;
};

/**
 * The OnMart Shops landing, as the owner app's: the garage's line under the band, the "Part එකක් ඕනෙද?" card, the count of shops that
 * answer, the search with the map button, Quick Parts, the garage-only rows (Job parts, referrals) and the nearby shops. The map is a view of its own.
 */
export const MartLanding: React.FC<MartLandingProps> = ({
  onOpenRequests,
  query,
  onQueryChange,
  onSearch,
  onPickPart,
  onOpenMap,
  onAsk,
  onWall,
  answering,
  requests,
  nearby,
  onOpenShop,
  jobParts,
  onOpenJobParts,
  referrals,
  onOpenReferrals,
  onScroll,
  scrollProps,
  banners, offers, deals, now, kitBest, rows, featured, bought, onOpenTarget, onOpenDeal, onOpenKit, onSeeAll,
}) => {
  const [offerView, setOfferView] = useState<'kits' | 'deals'>('kits');
  const [nearbySort, setNearbySort] = useState<'distance' | 'rating' | 'response'>('distance');
  const nearbyRow = nearbySort === 'distance' ? rows.nearest : nearbySort === 'rating' ? rows.topRated : rows.fast;
  const [allTiles, setAllTiles] = useState(false);
  const [past, setPast] = useState(false);
  const categories: PartCategoryOption[] = partCategoriesFor('Car');
  const [width, setWidth] = useState(380);
  const [x, setX] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const { width: screenW } = useWindowDimensions();
  const cardW = nearby.length === 1 ? screenW - 32 : Math.round((screenW - 32 - 12) / 1.9);
  const cell = Math.floor((width - 42 - 20) / 4);
  const half = Math.ceil(categories.length / 2);
  const columns = categories.slice(0, half).map((c, i) => [c, categories[half + i]].filter(Boolean) as PartCategoryOption[]);
  const content = columns.length * (cell + 14);
  const tile = (c: PartCategoryOption) => (
    <Pressable key={c.id} style={({ pressed }) => [{ width: cell, alignItems: 'center' }, pressed && styles.pressed]} onPress={() => onPickPart(c.parts[0] ?? c.short)} accessibilityRole="button" accessibilityLabel={`Part category ${c.short}`}>
      <View style={[styles.tileCard, { width: cell, height: cell }]}>
        <Image source={tileArt(c.id)} style={styles.qArt} resizeMode="contain" />
      </View>
      <Text style={[styles.qLabel, { width: cell + 14, maxWidth: cell + 14 }]} numberOfLines={2}>{c.short}</Text>
    </Pressable>
  );

  return (
    <View style={styles.flex1}>
    <ScrollView {...(scrollProps as object)} onScroll={(e) => { setPast(e.nativeEvent.contentOffset.y > 170); onScroll(e); }} scrollEventThrottle={16} style={styles.flex1} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {/* The forest band runs on past the section words with a rounded foot, and the ask card rides over it (the owner app's landing). */}
      <View pointerEvents="none" style={plainCurve.foot} />
      {/* The ask card, as the owner's: a white card holding the pale green ask panel (a pale plus disc), then the rare-part link under it. */}
      <View style={plain.askCard}>
        <Pressable style={({ pressed }) => [plain.askRow, pressed && styles.pressed]} onPress={onAsk} accessibilityRole="button" accessibilityLabel="Ask for a part">
          <View style={plain.plusDisc}>
            <Text style={plain.plusText}>+</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={plain.askTitle} numberOfLines={1}>Part <Text style={plain.sinhala}>එකක් ඕනෙද?</Text></Text>
            <Text style={plain.askSub} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>ළඟම වෙළඳසැල් වලින් විමසන්න</Text>
          </View>
        </Pressable>
        <Pressable style={({ pressed }) => [plain.wallLink, pressed && styles.pressed]} onPress={onWall} accessibilityRole="button" accessibilityLabel="Open the On Feed for a rare part">
          <Text style={plain.wallText}><Text style={plain.sinhala}>දුර්ලභ </Text>Part <Text style={plain.sinhala}>එකක්ද? ලංකාව පුරා ›</Text></Text>
        </Pressable>
      </View>

      {/* The count of shops that answer, as the owner's answers row. */}
      <Pressable style={({ pressed }) => [styles.answerRow, pressed && styles.pressed]} onPress={onOpenRequests} accessibilityRole="button" accessibilityLabel="Open shop answers">
        <Text style={styles.answerIcon}>📥</Text>
        <View style={styles.answerBody}>
          <Text style={styles.answerText} numberOfLines={1}>{`වෙළඳසැල්\u00a0${answering}කින් පිළිතුරු\u00a0ඇත.`}</Text>
          <Text style={styles.answerSub} numberOfLines={1}>{requests > 0 ? `ඉල්ලීම්\u00a0${requests}ක්\u00a0· මිල සසඳන්න` : 'මිල සසඳන්න'}</Text>
        </View>
        <Text style={styles.answerArrow}>›</Text>
      </Pressable>

      {/* The search bar, the owner's white bar; the map is its round control at the right end. */}
      <View style={plain.searchBar}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={Colors.textMuted} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3" />
        </Svg>
        <TextInput
          style={plain.searchInput}
          value={query}
          onChangeText={onQueryChange}
          onSubmitEditing={onSearch}
          returnKeyType="search"
          placeholder="අවශ්‍ය කොටසක්? Oil filter"
          placeholderTextColor={Colors.textMuted}
          accessibilityLabel="Search parts"
        />
        <Pressable style={plain.mapBtn} onPress={onOpenMap} accessibilityRole="button" accessibilityLabel="Open the map">
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={MART_FOREST} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
          </Svg>
        </Pressable>
      </View>

      {/* Quick Parts: the owner's category tiles in four columns; each tile searches its part. */}
      <View style={{ marginTop: 14 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <View style={styles.qHead}>
          <Text style={styles.qTitle}>Quick Parts</Text>
          <Pressable onPress={() => setAllTiles((v) => !v)} hitSlop={8} accessibilityRole="button" accessibilityLabel={allTiles ? 'Show fewer part categories' : 'Show all part categories'}>
            <Text style={styles.qSeeAll}>{allTiles ? 'අඩු කරන්න ' : `සියල්ල ${categories.length} `}<Text style={styles.qSeeAllArrow}>{allTiles ? '‹' : '›'}</Text></Text>
          </Pressable>
        </View>
        {allTiles ? (
          <View style={styles.tileAll}>{categories.map(tile)}</View>
        ) : (
          <View>
            <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tileStrip} scrollEventThrottle={32} onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}>
              {columns.map((col) => (
                <View key={col[0].id} style={styles.tileColumn}>{col.map(tile)}</View>
              ))}
            </ScrollView>
            {content - width - x > 16 && (
              <Pressable style={styles.tileArrow} onPress={() => scroller.current?.scrollTo({ x: x + (cell + 14) * 2, animated: true })} hitSlop={8} accessibilityRole="button" accessibilityLabel="More parts">
                <Svg width={26} height={26} viewBox="0 0 24 24"><Path d="M9 5l7 7-7 7" stroke={MART_GREEN} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* After Quick Parts, the owner's landing in its order: paid banners, shops bought from, offers with kits and deals, the nearest shops, the paid shop row, and all shops. */}
      <Reveal delay={70}>
        <MartBannerCarousel banners={banners} onOpen={(b) => onOpenTarget(b.target)} />
      </Reveal>
      <ShopRow title="ඔබ පෙර මිලදී ගත් වෙළඳසැල්" shops={bought.shops.slice(0, 6)} notes={bought.notes} hint onOpen={onOpenShop} onSeeAll={onSeeAll} />
      <Reveal delay={140}>
        <View style={styles.homeSection}>
          <Text style={styles.homeTitle}>ගනුදෙනු සහ දීමනා</Text>
          <OfferTiles offers={offers} onOpen={(o) => onOpenTarget(o.target)} />
          {deals.length > 0 && (
            <View style={styles.chips}>
              {([['kits', 'කට්ටල'], ['deals', 'වට්ටම්']] as const).map(([id, label]) => (
                <Pressable key={id} style={[styles.chip, offerView === id && styles.chipOn]} onPress={() => setOfferView(id)} accessibilityRole="button" accessibilityLabel={`Offer view ${id}`} accessibilityState={{ selected: offerView === id }}>
                  <Text style={[styles.chipText, offerView === id && styles.chipTextOn]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {offerView === 'deals' && deals.length > 0 ? <DealsSection deals={deals} now={now} onOpen={onOpenDeal} /> : <KitCards kits={SERVICE_KITS} best={kitBest} onOpen={onOpenKit} />}
        </View>
      </Reveal>
      <ShopRow
        title="ඔබට ළඟම වෙළඳසැල්"
        shops={nearbyRow.slice(0, 4)}
        notes={nearbySort === 'response' ? Object.fromEntries(nearbyRow.map((s) => [s.id, `පිළිතුර\u00a0මිනි.\u00a0${s.stats.avgResponseMin}`])) : undefined}
        choices={[{ id: 'rating', label: 'ඉහළ ශ්‍රේණිය' }, { id: 'response', label: 'ඉක්මන් පිළිතුරු' }]}
        choice={nearbySort}
        onChoice={(id) => setNearbySort(nearbySort === id ? 'distance' : (id as 'rating' | 'response'))}
        hint={false}
        onOpen={onOpenShop}
        onSeeAll={onSeeAll}
      />
      <ShopRow title="විශේෂාංග · දැන්වීම්" ad shops={featured} onOpen={onOpenShop} />
      <Pressable style={({ pressed }) => [styles.allBtn, pressed && styles.pressed]} onPress={onSeeAll} accessibilityRole="button" accessibilityLabel="See all shops">
        <Text style={styles.allBtnText}>{'සියලු\u00a0වෙළඳසැල්\u00a0›'}</Text>
      </Pressable>

      {/* The garage-only rows, at the bottom in the owner's row style: the parts it buys for its jobs, and the recommendations it has sent. */}
      <Pressable style={({ pressed }) => [styles.answerRow, pressed && styles.pressed]} onPress={onOpenJobParts} accessibilityRole="button" accessibilityLabel="Open job parts">
        <View style={styles.answerBody}>
          <Text style={styles.answerText} numberOfLines={1}>ජොබ් කොටස්</Text>
          <Text style={styles.answerSub} numberOfLines={1}>{jobParts > 0 ? `ඔබේ විමසීම බලා සිටින කොටස් ${jobParts}` : 'ඔබේ රැකියා සඳහා ගන්නා කොටස්'}</Text>
        </View>
        <Text style={styles.answerArrow}>›</Text>
      </Pressable>
      <Pressable style={({ pressed }) => [styles.answerRow, pressed && styles.pressed]} onPress={onOpenReferrals} accessibilityRole="button" accessibilityLabel="Open recommendations">
        <View style={styles.answerBody}>
          <Text style={styles.answerText} numberOfLines={1}>නිර්දේශ</Text>
          <Text style={styles.answerSub} numberOfLines={1}>{referrals > 0 ? `ඔබ යැවූ නිර්දේශ ${referrals}` : 'ඔබ වෙළඳසැලට යැවූ නිර්දේශ'}</Text>
        </View>
        <Text style={styles.answerArrow}>›</Text>
      </Pressable>
    </ScrollView>
    {/* Once the ask card has scrolled away, the ask pill and the map button stay under the section words (the owner app's landing). */}
    {past && (
      <View style={plainBar.bar}>
        <Pressable style={({ pressed }) => [plainBar.ask, pressed && styles.pressed]} onPress={onAsk} accessibilityRole="button" accessibilityLabel="Ask for a part (pinned)">
          <Text style={plainBar.askText}>＋ කොටසක් ඉල්ලන්න</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [plainBar.map, pressed && styles.pressed]} onPress={onOpenMap} accessibilityRole="button" accessibilityLabel="Open shops map (pinned)">
          <Text style={plainBar.mapText}>🗺</Text>
        </Pressable>
      </View>
    )}
    </View>
  );
};

// The owner's ask panel, answers row and rare-part link set their text in a plain (not themed) sheet, so the shared pass that enlarges the fonts of
// themed sheets does not touch it: the sizes here are the sizes drawn (as on the owner's OnMart landing).
const plain = StyleSheet.create({
  plusText: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: MART_GREEN },
  // The owner's card and panel, drawn from the same values as its plain (not themed) sheet, so the shared shape pass keeps the corners at 26 and 16.
  askCard: { flexDirection: 'column', gap: 8, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#ffffff', borderRadius: 26, borderWidth: 1, borderColor: '#f3f4f6', shadowColor: MART_GREEN, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 22, elevation: 6 },
  askRow: { height: 90, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(219, 234, 254, 0.8)', backgroundColor: '#eef8e3' },
  plusDisc: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#dff3c9', borderWidth: 1, borderColor: '#cfe9b5', alignItems: 'center', justifyContent: 'center' },
  wallLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  askTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyMedium, color: '#000000' },
  askSub: { marginTop: 8, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#6b7280' },
  // The owner's wall link is 13 in a themed sheet, which the shared pass draws at 15 (line height 23): the drawn size is set here.
  wallText: { fontSize: 15, lineHeight: 23, fontFamily: FONTS.bodyRegular, color: MART_GREEN, textAlign: 'center' },
  // The owner's row is in a themed sheet, where the shared card pass lifts its padding 12 to 16 and its gap 12 to 24: the drawn values are set here.
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 15, paddingVertical: 4, paddingLeft: 14, paddingRight: 4, borderRadius: 8, backgroundColor: '#ffffff', shadowColor: '#0f2a3d', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 12, elevation: 4, borderWidth: 1.5, borderColor: 'transparent' },
  searchInput: { flex: 1, minWidth: 0, minHeight: 44, color: '#0f2a3d', fontSize: 14, fontFamily: FONTS.bodyRegular, paddingVertical: 0, outlineWidth: 0 } as never,
  mapBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_LIME },
  sinhala: { fontFamily: 'NotoSansSinhala_500Medium' },
});


const styles = themedStyles(() =>
  StyleSheet.create({
    answerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.subtleBorder },
    answerIcon: { fontSize: 20 },
    answerBody: { flex: 1, gap: 2 },
    answerText: { fontSize: 14.5, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    answerSub: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    answerArrow: { fontSize: 22, lineHeight: 26, fontFamily: FONTS.bodyBold, color: MART_GREEN },
    // Quick Parts and the nearby shops are in this themed sheet on purpose: the owner's are, so the shared pass draws their fonts and corners the same way.
    qHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
    qTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, fontWeight: '700', color: '#111827' },
    qSeeAll: { fontSize: 13, fontFamily: FONTS.bodyMedium, color: MART_GREEN },
    qSeeAllArrow: { color: MART_GREEN, fontSize: 18 },
    tileStrip: { gap: 14, paddingRight: 8 },
    tileColumn: { gap: 14 },
    tileAll: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
    tileCard: { alignItems: 'center', justifyContent: 'center', padding: 4, borderRadius: 16, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#f3f4f6', shadowColor: '#0f172a', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6, elevation: 2 },
    qArt: { width: '100%', height: '100%' },
    qLabel: { marginTop: 6, height: 36, fontSize: 11.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: '#111827', textAlign: 'center' },
    tileArrow: { position: 'absolute', top: '46%', marginTop: -22, right: -4, width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
    msRow: { gap: 10 },
    msTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, fontWeight: '700', color: '#111827', minHeight: 32 },
    msScroll: { gap: 12, paddingRight: 8 },
    msTile: { borderRadius: 16, backgroundColor: '#ffffff', overflow: 'hidden', borderWidth: 1, borderColor: '#f3f4f6' },
    msCover: { width: '100%', height: 104 },
    msDim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15, 23, 42, 0.76)' },
    msOpen: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: '#ffffff' },
    msOpenClosed: { backgroundColor: '#0f172a' },
    msDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#16a34a' },
    msOpenText: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodySemiBold, color: '#137333' },
    msOpenTextClosed: { color: '#ffffff' },
    msBody: { padding: 12, gap: 4 },
    msName: { fontSize: 14.5, lineHeight: 19, fontFamily: FONTS.bodyBold, color: '#111827' },
    msMeta: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: '#6b7280' },
    msStock: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    flex1: { flex: 1, minWidth: 0 },
    homeSection: { gap: 10 },
    homeTitle: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 14, height: 32, justifyContent: 'center', borderRadius: 8, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.subtleBorder },
    chipOn: { backgroundColor: MART_GREEN, borderColor: MART_GREEN },
    chipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    chipTextOn: { color: '#ffffff' },
    allBtn: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.subtleBorder },
    allBtnText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    pressed: { opacity: 0.85 },
    // The owner's `below` has a gap of 14, which the shared spacing scale draws as 16.
    body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 16 },
    // The line under the band: the garage's name and where it is, with the map button at the right (a 44 circle, lime, forest icon).
    mapDisc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_LIME },
    // Soft card surface (softCard: card colour, soft shadow, edge only on dark), radius 22.
    card: { ...softCard(), borderRadius: 22, padding: 16 },
    // The ask card: a soft card, radius 26, holding the ask panel (the palette's panel colour, radius 22).
    // The plus disc: a white circle (half of 56) on the panel, with the OnMart green plus.
    // The answers card: a soft card, radius 22; its download disc is the palette's lime panel (a 44 circle).
    answer: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: '#dedede', flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16 },
    answerDisc: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    // The search field: a pill (height 44 / 2 = 22) on a soft card surface.
    // No fixed height on purpose: a fixed height with side padding is turned into a pill by the shared shape pass.
    searchBox: { ...softCard(), flex: 1, minWidth: 0, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 14 },
    searchInput: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain, paddingVertical: 0 },
    sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 8, minHeight: 44 },
    sectionTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    seeAll: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
    grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
    tile: { width: '25%', alignItems: 'center', paddingHorizontal: 4 },
    tileArt: { ...softCard(), width: '100%', aspectRatio: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    art: { width: 44, height: 44 },
    tileLabel: { marginTop: 8, fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, textAlign: 'center' },
    linkCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16 },
    linkTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    linkSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chevGreen: { color: MART_GREEN, fontSize: 22, lineHeight: 26 },
    chev: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMuted },
    empty: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, paddingHorizontal: 4 },
    shopRow: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 12, minHeight: 44 },
    shopCover: { width: 52, height: 52, borderRadius: 16, backgroundColor: MART_PANEL, alignItems: 'center', justifyContent: 'center' },
    shopCoverEmoji: { fontSize: 24, lineHeight: 32 },
    shopName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    shopMeta: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);

const plainCurve = StyleSheet.create({
  foot: { position: 'absolute', top: 0, left: 0, right: 0, height: 56, backgroundColor: MART_FOREST, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
});

const plainBar = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#ffffff', shadowColor: '#000000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4 },
  ask: { flex: 1, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef8e3', borderWidth: 1, borderColor: '#cfe9b5' },
  askText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: MART_FOREST },
  map: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef8e3', borderWidth: 1, borderColor: '#cfe9b5' },
  mapText: { fontSize: 20 },
});
