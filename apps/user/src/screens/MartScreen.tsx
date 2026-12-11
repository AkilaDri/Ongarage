import { RangeSlider } from '../components/mart/RangeSlider';
import { HomeHeader } from '../components/home/HomeHeader';
import { MartActions } from '../components/mart/MartTop';
import { PartTiles } from '../components/mart/PartTiles';
import { toggleSavedShop, useSavedShops } from '../utils/savedShops';
import { formatDate } from '../utils/format';
import { Sheet } from '../components/Sheet';
import { elevation1, outline, pageBg } from '../utils/material';
import Svg, { Path } from 'react-native-svg';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent, Animated } from 'react-native';
import {
  ActionButton,
  availabilityAt,
  canonicalPartName,
  PART_CATEGORY,
  suggestParts,
  Colors,
  FONTS,
  pageHeaderBlue,
  getThemeMode,
  dealFor,
  dealPrice,
  featuredShops,
  GoogleMap,
  kitOffers,
  liveDeals,
  MART_STOCK,
  martBanners,
  martOffers,
  martShopInfo,
  organicRows,
  partCategoriesFor,
  nextRing,
  onWall,
  rankShops,
  queryFromBrief,
  shopCovers,
  SEARCH_RINGS,
  SERVICE_KITS,
  SPONSORED_SHOP_IDS,
  ShopCard,
  shopPriceFor,
  shopsInRing,
  shopsNear,
  SortChips,
  themedStyles,
  usePinnedEdge,
  softEdge,
  softFill,
  softShadow,
  type MartSort,
  type PartType,
  type SearchRing,
  type ShopAvailability,
  type DealView,
  type JobPartsRef,
  type MartTarget,
  type PartBrief,
  type PartCategoryOption,
  type ServiceKit,
  type ShopListing,
  type ShopOffer,
  money,
  directionsUrl,
} from '@ongarage/shared';
import { useUserLocation } from '../context/LocationContext';
import { useVehicles } from '../context/VehiclesContext';
import { useMart, type MartEnquiry } from '../context/MartContext';
import { EnquiryCard } from '../components/mart/EnquiryCard';
import { RequestDetailView } from '../components/mart/RequestDetailView';
import { RequestsMap } from '../components/mart/RequestsMap';
import { MapPin, RangeRing } from '../components/MapPins';
import { BasketRequestCard } from '../components/mart/BasketRequestCard';
import { flyTo } from '../utils/fly';
import { MartBandHeader, MART_FOLD_GAP, MART_LOGO_ROW } from '../components/mart/MartBandHeader';
import { RequestsHeader } from '../components/mart/RequestsHeader';
import { MartSectionTabs } from '../components/mart/MartSectionTabs';
import { SpendCard } from '../components/SpendCard';
import { SpendVehiclePick } from '../components/SpendVehiclePick';
import { SingleRequestCard, type OfferSort } from '../components/mart/SingleRequestCard';
import { SortChipIcon } from './BidsScreen';
import { EmptyPage, emptyPageBody } from '../components/EmptyPage';
import { FeedPostSheet } from '../components/mart/FeedPostSheet';
import { ClipboardLineIcon, FilterChips, ReceiptLineIcon, ScheduleLineIcon, groupByBatch, requestTabOf, type RequestTab } from '@ongarage/shared';
import { OnMartAsk } from '@ongarage/shared';
import { EnquirySheet, type EnquiryPrefill } from '../components/mart/EnquirySheet';
import { ShopSheet } from '../components/mart/ShopSheet';
import { OrdersList, currentOrderCards, orderKindOf, orderTabOf, type OrderKind, type OrderTab } from '../components/mart/OrdersList';
import { WallFeed, WallFilters, type FeedPost, type WallTask } from '../components/mart/WallFeed';
import { MartWaiting, type WaitingRow } from '../components/mart/MartWaiting';
import { PinnedCart } from '../components/mart/PinnedCart';
import { RING_SHORT } from '../components/mart/AudienceRange';
import { SPARE_PARTS } from '../constants/labels';
import { useWorkshops } from '../context/WorkshopContext';
import { partNeedOf, useJobPartStatuses } from '../utils/jobParts';
import { JobPartsToBuy, type JobPartItem, useJobPartsNeedingAction } from '../components/mart/JobPartsToBuy';
import { KitSheet } from '../components/mart/KitSheet';
import { MartBannerCarousel } from '../components/mart/MartBannerCarousel';
import { DealsSection } from '../components/mart/DealsSection';
import { ShopRow } from '../components/mart/ShopRow';
import { Reveal } from '../components/mart/Reveal';
import { KitCards } from '../components/mart/KitCards';
import { OfferTiles } from '../components/home/OfferTiles';
import { ReserveSheet } from '../components/mart/ReserveSheet';
import { ThreadSheet, type ThreadTarget } from '../components/mart/ThreadSheet';
import type { MartSegment } from '../constants/tabs';
import { chatHide } from '../utils/chatDock';
import { bandInk, martInk, martSwap, onYellowBand } from '../utils/martInk';

/**
 * OnMart: the spare-parts marketplace. It opens on the shops nearest the owner, which can be sorted by rating,
 * price, reply speed or service, and searched for a part (live-stock shops show whether they have it; the rest
 * are asked). Nothing nearby? Widen the search to 50 km, then to the whole country, or post on the open wall.
 */
// The same look as the SOS and repair-job banners on Home: a deep wash, a soft sheen, a badge, a title, a line, and a white round button.
const ACTION_H = 108;
const MAP_ZOOM: Record<SearchRing, number> = { nearby: 12, wider: 10, nationwide: 7 };

const TYPES: { id: PartType; label: string }[] = [
  { id: 'GarageChoice', label: 'ඕනෑම' },
  { id: 'Genuine', label: 'Genuine' },
  { id: 'OEM', label: 'OEM' },
  { id: 'Recon', label: 'Recon' },
];

/** The one nearby row's ways of ordering, as on Home. Fast replies counts only shops with enough orders behind the figure (marketplace/deals). */
type NearbySort = 'distance' | 'rating' | 'response';
// No "nearest" choice: the row is already the nearest shops; a choice re-orders within them and touching it again goes back to nearest first.
const NEARBY_CHOICES: { id: NearbySort; label: string }[] = [
  { id: 'rating', label: 'ඉහළ ශ්‍රේණිය' },
  { id: 'response', label: 'ඉක්මන් පිළිතුරු' },
];
const NEARBY_MAX = 4;
const ORDER_CHIPS: { id: 'all' | OrderKind; label: string; Icon: typeof ClipboardLineIcon }[] = [
  { id: 'all', label: 'සියල්ල', Icon: ClipboardLineIcon },
  // Short, so each stays on one line, as Activity's chips do.
  { id: 'job', label: 'රැකියා', Icon: ScheduleLineIcon },
  { id: 'own', label: 'මගේ', Icon: ReceiptLineIcon },
];
const ORDERS_EMPTY: Record<OrderTab, { icon: string; title: string; text: string }> = {
  current: { icon: '📦', title: 'පවතින ඇණවුම් නැත', text: 'කොටසක් වෙන් කළ විට\nඑය මෙහි පෙන්වයි.' },
  done: { icon: '✅', title: 'මිලදී ගත් කොටස් නැත', text: 'ඔබ මිලදී ගන්නා කොටස්\nවගකීම සමඟ මෙහි පෙන්වයි.' },
  ended: { icon: '🚫', title: 'අවලංගු ඇණවුම් නැත', text: 'අවලංගු කළ හෝ ආපසු දුන්\nඇණවුම් මෙහි පෙන්වයි.' },
};
const OFFER_SORTS: { id: OfferSort; label: string }[] = [
  { id: 'price', label: 'Lowest price' },
  { id: 'rating', label: 'Top rated' },
  { id: 'near', label: 'Nearest' },
  { id: 'fast', label: 'Fastest ready' },
];

/** The example parts the search field offers in turn, as Home's search does with services. */
const SEARCH_EXAMPLES = ['Brake pad', 'Battery', 'Oil filter', 'Headlight'];

type MartScreenProps = {
  activeVehicle: string;
  segment: MartSegment;
  /** The vehicle chosen in the Shops header: it changes for the whole app. */
  onVehicleChange: (vehicleId: string) => void;
  onSegmentChange: (segment: MartSegment) => void;
  onHeaderVisibilityChange: (visible: boolean) => void;
  /** A part to search for as soon as OnMart opens (set when an SOS job sends the owner to buy a part). */
  searchSeed?: string;
  /** A shop whose page should open as soon as OnMart shows (from an order record in an SOS job). */
  openShopRequest?: { id: string; at: number; ask?: boolean } | null;
};

export const MartScreen: React.FC<MartScreenProps> = ({ activeVehicle, segment, onVehicleChange, onSegmentChange, onHeaderVisibilityChange, searchSeed, openShopRequest }) => {
  const { coords } = useUserLocation();
  const [reqTab, setReqTab] = useState<RequestTab>('received');
  // The Requests header folds with its list, as on Bids: 0 whole, 1 only the tabs. The list keeps room for the whole band, so folding never moves it.
  const reqFold = useRef(new Animated.Value(0)).current;
  const reqFoldAt = useRef(0);
  const [reqTitleH, setReqTitleH] = useState(0);
  const [reqBandH, setReqBandH] = useState(156);
  const [listH, setListH] = useState(0);
  // The scroll that folds the header: its logo row, and on On Feed its vehicle row less the space that opens above (Requests and Orders have none).
  // The request whose window is open: it stays on this tab until the window closes, even if its place has changed meanwhile.
  // Orders, laid out as Activity: its tab, and the chip under it.
  const [orderTab, setOrderTab] = useState<OrderTab>('current');
  const [orderKind, setOrderKind] = useState<'all' | OrderKind>('all');
  const [spendVehicle, setSpendVehicle] = useState('');
  const jobPartsToBuy = useJobPartsNeedingAction();
  // The request whose details are open (its batch id, or its own id).
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [heldRequest, setHeldRequest] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [offerSort, setOfferSort] = useState<OfferSort>('price');
  // Each request card's two icons: the requests shown as one row per shop, and the one whose shops are on the full-screen map.
  const [rowKeys, setRowKeys] = useState<string[]>([]);
  const [mapKey, setMapKey] = useState<string | null>(null);
  const closeReqMap = useCallback(() => setMapKey(null), []);
  // The floating chat button would sit over the map's offer card.
  useEffect(() => {
    if (!mapKey) return;
    chatHide.setValue(1);
    return () => chatHide.setValue(0);
  }, [mapKey]);
  useEffect(() => {
    setMapKey(null);
    chatHide.setValue(0);
  }, [segment, reqTab]);
  useEffect(() => () => chatHide.setValue(0), []);
  const reqSettle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reqSettle.current) clearTimeout(reqSettle.current); }, []);
  // Adding to one's own wall post (description, photos).
  const [editingPost, setEditingPost] = useState<MartEnquiry | null>(null);
  const [postPhotos, setPostPhotos] = useState<string[] | undefined>(undefined);
  // Writing a new On Feed post (its own screen, not the order form).
  const [writingPost, setWritingPost] = useState(false);
  // The search was opened from a post being written: back returns there.
  const [fromPost, setFromPost] = useState(false);
  // Distance and order stay folded behind two small chips while searching.
  const [searchMenu, setSearchMenu] = useState<'range' | 'sort' | null>(null);
  const { enquiries, offersFor, widen, askMore, askShops, postToWall, cancelEnquiry, closeFound, renewPost, purchaseFor, purchases, cart, addToCart } = useMart();
  const cartCount = cart.length;
  const { progress: edge, scrollProps } = usePinnedEdge();
  const [sort, setSort] = useState<MartSort>('distance');
  const [ring, setRing] = useState<SearchRing>('nearby');
  const [query, setQuery] = useState(searchSeed ?? '');
  const [wallQuery, setWallQuery] = useState('');
  const [wallTask, setWallTask] = useState<WallTask>('');
  const [wallNearest, setWallNearest] = useState(false);
  const [partType, setPartType] = useState<PartType>('GarageChoice');
  const [category, setCategory] = useState<PartCategoryOption | null>(null);
  const [shop, setShop] = useState<ShopListing | null>(null);
  const [stockWindowOpen, setStockWindowOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [offerView, setOfferView] = useState<'kits' | 'deals'>('kits');
  const [composer, setComposer] = useState<{ open: boolean; prefill?: EnquiryPrefill }>({ open: false });
  const [reserving, setReserving] = useState<{ offer: ShopOffer; brief: PartBrief; jobRef?: JobPartsRef } | null>(null);
  const [thread, setThread] = useState<ThreadTarget | null>(null);
  const [kit, setKit] = useState<ServiceKit | null>(null);
  const [now, setNow] = useState(Date.now());
  const all = useMemo(() => shopsNear(coords), [coords]);
  // The landing page's banners, offers and deals (a backend would serve them).
  const banners = useMemo(() => martBanners(Date.now()), []);
  // The wall, kit and deals tiles repeat the action card above and the kits / deals choice below, so the owner app leaves them out.
  const offers = useMemo(() => martOffers(Date.now()).filter((o) => o.target.kind !== 'wall' && o.target.kind !== 'kit' && o.target.kind !== 'deals'), []);
  const deals = useMemo(() => liveDeals(Date.now(), coords), [coords]);
  // The shop rows: paid Featured shops (ads), then rows computed only from each shop's own numbers.
  const info = useMemo(() => martShopInfo(Date.now()), []);
  const featured = useMemo(() => featuredShops(all, SPONSORED_SHOP_IDS), [all]);
  const rows = useMemo(() => organicRows(shopsInRing(all, 'wider'), info, Date.now()), [all, info]);
  // The owner's own shops: saved (newest first) and bought from (latest purchase first). A purchase counts only while it stands: a reservation, a
  // rejection at the counter or a returned part does not.
  const savedIds = useSavedShops().ids;
  const savedShops = useMemo(() => savedIds.map((id) => all.find((s) => s.id === id)).filter((s): s is ShopListing => !!s), [savedIds, all]);
  const boughtShops = useMemo(() => {
    const done = purchases.filter((p) => p.stage === 'bought' && p.purchase.boughtAt).sort((a, b) => b.purchase.boughtAt! - a.purchase.boughtAt!);
    const notes: Record<string, string> = {};
    const shops: ShopListing[] = [];
    for (const p of done) {
      const shop = all.find((s) => s.id === p.purchase.shop.id);
      if (!shop || notes[shop.id]) continue;
      notes[shop.id] = `${p.brief.name} · ${formatDate(p.purchase.boughtAt!)}`;
      shops.push(shop);
    }
    return { shops, notes };
  }, [purchases, all]);
  const [nearbySort, setNearbySort] = useState<NearbySort>('distance');
  const nearbyRow = nearbySort === 'distance' ? rows.nearest : nearbySort === 'rating' ? rows.topRated : rows.fast;
  // "See all" for the saved and bought rows.
  const [shopList, setShopList] = useState<{ title: string; shops: ShopListing[] } | null>(null);
  const kitBest = useMemo(() => Object.fromEntries(SERVICE_KITS.map((k) => [k.id, kitOffers(k, shopsInRing(all, 'wider'))[0]])), [all]);
  const landingY = useRef(0);
  // The bar that stays appears once the action card has scrolled off the top.
  const belowY = useRef(0);
  const actionsBottom = useRef(0);
  const [stuck, setStuck] = useState(false);
  const [tabsGone, setTabsGone] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const dealsY = useRef(0);
  const previousScrollY = useRef(0);
  const [mapOpen, setMapOpen] = useState(false);
  // The shop whose card is open on the map.
  const [mapPick, setMapPick] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const toTop = () => {
    previousScrollY.current = 0;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const { findVehicle } = useVehicles();
  const car = findVehicle(activeVehicle);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollProps.onScroll(e);
    const y = e.nativeEvent.contentOffset.y;
    if (segment === 'mine' || segment === 'orders' || segment === 'wall') {
      // The floating chat button would cover the offers' buttons: it steps aside on the way down and comes back on the way up.
      if (y > previousScrollY.current + 8 && y > 12) chatHide.setValue(1);
      else if (y < previousScrollY.current - 3 || y <= 12) chatHide.setValue(0);
      const fold = Math.min(1, Math.max(0, y / reqFoldBy));
      reqFoldAt.current = fold;
      reqFold.setValue(fold);
      // A scroll that rests part way is carried to the nearer end: the header is never left half folded.
      if (reqSettle.current) clearTimeout(reqSettle.current);
      if (fold > 0.001 && fold < 0.999) reqSettle.current = setTimeout(() => scrollRef.current?.scrollTo({ y: fold < 0.5 ? 0 : reqFoldBy, animated: true }), 160);
    }
    // The Shops header's sections are under its logo: the pinned copy takes over as they reach its place.
    if ((y > MART_LOGO_ROW) !== tabsGone) setTabsGone(y > MART_LOGO_ROW);
    const gone = actionsBottom.current > 0 && y > belowY.current + actionsBottom.current;
    if (gone !== stuck) setStuck(gone);
    if (y > previousScrollY.current + 8 && y > 12) onHeaderVisibilityChange(false);
    else if (y < previousScrollY.current - 3) onHeaderVisibilityChange(true);
    previousScrollY.current = y;
  };
  const setSegment = (next: MartSegment) => {
    onSegmentChange(next);
    onHeaderVisibilityChange(true);
  };
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    previousScrollY.current = 0;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    onHeaderVisibilityChange(true);
    setStuck(false);
    setTabsGone(false);
    if (reqSettle.current) clearTimeout(reqSettle.current);
    reqFoldAt.current = 0;
    reqFold.setValue(0);
    setDetailKey(null);
  }, [onHeaderVisibilityChange, segment, reqFold]);

  // Each request (a single part or a basket) and where it shows. One whose parts are all reserved or bought has left for Orders.
  const requests = groupByBatch(enquiries).map((g) => {
    const key = g.batchId ?? g.items[0].enquiry.id;
    return { ...g, key, tab: key === heldRequest ? reqTab : requestTabOf(g.items, g.items.flatMap((m) => offersFor(m.enquiry.id)), now) };
  });
  // The chips fold too: the scroll that folds the band grows by what they lose.
  const [reqChipsH, setReqChipsH] = useState(0);
  const chipsShown = segment === 'mine' ? reqTab === 'received' && requests.some((r) => r.tab === 'received') : segment === 'orders' ? orderTab !== 'done' : segment === 'wall';
  const reqFoldBy = MART_LOGO_ROW + (chipsShown ? reqChipsH : 0);
  const reqCounts: Record<RequestTab, number> = { received: 0, pending: 0, expired: 0 };
  for (const r of requests) if (r.tab !== 'orders') reqCounts[r.tab] += 1;
  // Coming to Requests or Orders from another page opens the first tab that has something in it (not the one last used), unless the move itself chose a tab
  // (a request just sent opens on Pending, a finished one hands over to Orders).
  const forcedTab = useRef(0);
  const forceTab = () => {
    forcedTab.current = Date.now();
  };
  useEffect(() => {
    if (Date.now() - forcedTab.current < 2500) return;
    if (segment === 'mine') {
      const first = (['received', 'pending', 'expired'] as const).find((t) => reqCounts[t] > 0);
      if (first) setReqTab(first);
    } else if (segment === 'orders') {
      const has = (t: OrderTab) => (t === 'current' && jobPartsToBuy.length > 0) || purchases.some((p) => orderTabOf(p.stage) === t);
      const first = (['current', 'done', 'ended'] as const).find(has);
      if (first) setOrderTab(first);
      setOrderKind('all');
    }
    // Only when the page is entered: what happens on it afterwards must not move the tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segment]);
  // When that happens while the owner is looking at Requests, they are taken to Orders, where the code and the way to the shop are.
  const gone = requests.filter((r) => r.tab === 'orders').map((r) => r.key).join(',');
  const goneBefore = useRef(gone);
  useEffect(() => {
    // Not while the cart is open: it stays where it is until the owner closes it.
    if (cartOpen) return;
    const before = goneBefore.current.split(',');
    goneBefore.current = gone;
    if (segment === 'mine' && gone.split(',').some((k) => k && !before.includes(k))) {
      forceTab();
      setOrderTab('current');
      setOrderKind('all');
      onSegmentChange('orders');
    }
  }, [gone, segment, onSegmentChange, cartOpen]);

  // What waits for the owner, shown at the head of the landing: a job's parts first, then shops' answers.
  const { workshops } = useWorkshops();
  const statusesOf = useJobPartStatuses();
  const jobNeed = jobPartsToBuy.length > 0 ? partNeedOf(jobPartsToBuy.flatMap((i) => statusesOf(workshops[i.workshopId]).filter((x) => x.line.id === i.line.id))) : null;
  // A job's own requests are covered by the job row.
  const answered = requests.filter((r) => r.tab === 'received' && !r.items.every((m) => m.enquiry.jobRef));
  const answeredShops = new Set(
    answered.flatMap((r) => r.items.flatMap((m) => offersFor(m.enquiry.id).filter((o) => o.available && o.reply !== 'check' && o.reply !== 'none').map((o) => o.shop.id)))
  ).size;
  const waiting: WaitingRow[] = [];
  if (jobNeed)
    waiting.push({
      id: 'job',
      icon: '🔩',
      title: jobNeed,
      detail: `රැකියාව\u00a0· ${jobPartsToBuy.map((i) => i.line.name).join(', ')}`,
      warn: true,
      label: 'Job parts waiting',
      onPress: () => {
        forceTab();
        setOrderTab('current');
        setOrderKind('all');
        onSegmentChange('orders');
      },
    });
  if (answered.length > 0 && answeredShops > 0) {
    const first = answered[0].items[0].enquiry;
    waiting.push({
      id: 'answers',
      icon: '📥',
      title: `වෙළඳසැල්\u00a0${answeredShops}කින් පිළිතුරු\u00a0ඇත.`,
      detail: answered.length > 1 ? `ඉල්ලීම්\u00a0${answered.length}ක්\u00a0· මිල සසඳන්න` : `${first.batchTitle ?? first.briefs[0].name}\u00a0· මිල සසඳන්න`,
      label: 'Shop answers waiting',
      onPress: () => {
        forceTab();
        setReqTab('received');
        onSegmentChange('mine');
      },
    });
  }

  useEffect(() => {
    if (searchSeed) setQuery(searchSeed);
  }, [searchSeed]);

  useEffect(() => {
    if (!openShopRequest) return;
    const target = all.find((x) => x.id === openShopRequest.id);
    // From a chat with the shop: its request form (this shop chosen); otherwise its profile.
    if (target && openShopRequest.ask) open({ onlyShopIds: [target.id], shopName: target.name, partType, name: '', audience: 'shops' });
    else if (target) setShop(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openShopRequest]);

  const q = query.trim();
  // Deleting the last letter stays on the search page; only the back button leaves it.
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    if (q) setSearchOpen(true);
  }, [q]);
  const searching = searchOpen || q.length > 0;
  const partName = searching ? canonicalPartName(q) : null;
  const inRing = useMemo(() => shopsInRing(all, ring), [all, ring]);
  const categoryShops = useMemo(
    () => (category ? inRing.filter((s) => s.categories.includes(category.serviceCategoryId)) : inRing),
    [category, inRing]
  );
  // What the search asks the shops' catalogues: the part and the active vehicle (make, model, chassis code).
  const catQuery = useMemo(
    () => (partName ? queryFromBrief({ name: partName, partType, vehicle: { name: car.name, plate: car.plate, type: car.type, make: car.make, model: car.model, chassisNo: car.chassisNo } }) : undefined),
    [partName, partType, car.name, car.plate, car.type, car.make, car.model, car.chassisNo]
  );
  // Shops with a catalogue are listed only when it covers the search; shops without one stay (they answer when asked).
  const sellers = useMemo(() => (catQuery?.partId ? categoryShops.filter((s) => !s.catalogue?.length || !!shopCovers(s.catalogue, catQuery)) : categoryShops), [categoryShops, catQuery]);
  const matchSort = searching && !!catQuery?.partId;
  const shops = useMemo(
    () => rankShops(sellers, matchSort && sort === 'distance' ? 'match' : sort, { priceOf: partName ? (s) => shopPriceFor(s.id, partName, partType) : undefined, liveStockFirst: searching && sort !== 'match', query: catQuery }),
    [sellers, sort, partName, partType, searching, matchSort, catQuery]
  );
  // The map shows the same shops as the list: the parts search's shops, or every shop in the category when nothing is searched.
  const mapShops = searching ? shops : categoryShops;
  const publishedStock = useMemo(
    () =>
      shopsInRing(all, 'wider').filter((s) => s.liveStock).flatMap((s) =>
        (MART_STOCK[s.id] ?? [])
          .filter((line) => line.qty > 0 && (!category || s.categories.includes(category.serviceCategoryId)))
          .map((line) => ({ shop: s, line }))
      ),
    [all, category]
  );

  const availability = (s: ShopListing): ShopAvailability | undefined => {
    if (!searching) return undefined;
    // A shop that publishes stock shows what it has; otherwise a shop whose catalogue covers the search says it sells it.
    const stocked = !!partName && s.liveStock ? availabilityAt(s.id, partName, partType) : undefined;
    if (!stocked && catQuery?.partId && s.catalogue?.length) {
      const m = shopCovers(s.catalogue, catQuery);
      if (m) return { state: 'sells', tier: m.tier };
    }
    if (!partName || !s.liveStock) return { state: 'ask' };
    const a = stocked;
    const deal = a && dealFor(s.id, partName, a.partType);
    return a ? { state: a.lowStock ? 'low' : 'inStock', price: deal ? dealPrice(a.price, deal.discountPercent) : a.price, qty: a.qty, partType: a.partType, brand: a.brand } : { state: 'out' };
  };
  const anyHave = !!partName && shops.some((s) => s.liveStock && !!availabilityAt(s.id, partName, partType));
  const widerRing = nextRing(ring);

  const open = (prefill?: EnquiryPrefill) => setComposer({ open: true, prefill });
  // Whether the open Orders tab has anything to show: an order, or (among what is still going) the reminder of a job's part.
  // A chip left on from another tab must not hide anything on the completed one, which shows no chips.
  const shownKind = orderTab === 'done' ? 'all' : orderKind;
  // The total card's vehicle choice: every vehicle by default, or one.
  const spendPlate = spendVehicle ? findVehicle(spendVehicle).plate : '';
  // On the completed list the total card's vehicle choice filters the orders too, so they add up to the card.
  const orderShown = (p: (typeof purchases)[number]) => orderTabOf(p.stage) === orderTab && (shownKind === 'all' || orderKindOf(p) === shownKind) && (orderTab !== 'done' || !spendPlate || p.brief.vehicle.plate === spendPlate);
  const ordersHaveContent =
    purchases.some(orderShown) || (orderTab === 'current' && orderKind !== 'own' && jobPartsToBuy.length > 0);
  const allBought = purchases.filter((p) => p.stage === 'bought');
  const boughtParts = spendPlate ? allBought.filter((p) => p.brief.vehicle.plate === spendPlate) : allBought;
  const spentOn = (list: typeof boughtParts) => list.reduce((sum, p) => sum + p.offer.total + (p.delivery?.fee ?? 0), 0);
  const partsSpent = spentOn(boughtParts);
  const partsSpendRows = (
    [
      { kind: 'job', label: 'රැකියා කොටස්', color: martInk() },
      { kind: 'own', label: 'මගේ කොටස්', color: martSwap('#fcd535') },
    ] as const
  ).map((r) => {
    const list = boughtParts.filter((p) => orderKindOf(p) === r.kind);
    return { label: r.label, color: r.color, count: list.length, amount: spentOn(list) };
  });
  const buyForJob = (i: JobPartItem) =>
    open({
      name: i.line.name,
      partType: i.line.partType ?? 'GarageChoice',
      qty: i.line.qty,
      partNo: i.line.partNo,
      vehicleId: i.vehicleId,
      audience: 'shops',
      jobRef: { bookingId: i.workshopId, lineId: i.line.id, garage: { id: i.garageName, name: i.garageName }, recommendedShopIds: i.line.recommendedShopIds ?? [] },
    });
  const askAbout = (audience: 'shops' | 'wall') => open({ name: partName ?? q, partType, audience });
  const openTarget = (t: MartTarget) => {
    if (t.kind === 'shop') {
      const s = all.find((x) => x.id === t.shopId);
      if (s) setShop(s);
    } else if (t.kind === 'search') setQuery(t.query);
    else if (t.kind === 'kit') setKit(SERVICE_KITS.find((k) => k.id === t.kitId) ?? null);
    else if (t.kind === 'wall') setSegment('wall');
    else {
      setOfferView('deals');
      scrollRef.current?.scrollTo({ y: landingY.current + dealsY.current, animated: true });
    }
  };
  const seeAll = (by?: MartSort) => {
    if (by) setSort(by);
    setAllOpen(true);
  };
  // The landing has no filters, so it goes back to nearest first when the full list closes.
  const closeAll = () => {
    setAllOpen(false);
    setSort('distance');
  };
  const clearSearch = () => {
    setQuery('');
    setSearchOpen(false);
    setCategory(null);
    setFromPost(false);
    setSearchMenu(null);
  };
  const backFromSearch = () => {
    const toPost = fromPost;
    clearSearch();
    if (toPost) {
      setSegment('wall');
      setWritingPost(true);
    }
  };
  // A category opens a search for its most asked part.
  const openGroup = (c: PartCategoryOption) => {
    setCategory(c);
    setQuery(c.parts[0]);
    toTop();
  };
  const openDeal = (d: DealView) => open({ name: d.deal.partName, partType: d.deal.partType, onlyShopIds: [d.shop.id], shopName: d.shop.name, audience: 'shops' });
  const openShop = (id: string) => {
    const s = all.find((x) => x.id === id);
    if (s) setShop(s);
  };

  const shopCard = (s: ShopListing) => <ShopCard material key={s.id} shop={s} saved={savedIds.includes(s.id)} onSave={() => toggleSavedShop(s.id)} availability={availability(s)} onPress={() => setShop(s)} onCall={() => Linking.openURL(`tel:${s.phone.replace(/\s/g, '')}`)} />;
  const listControls = (
    <>
      {/* Sorting and distance belong to the shop list, so they sit at its head (the map has its own distance choices). */}
      <View style={styles.sortBleed}>
        <SortChips value={matchSort && sort === 'distance' ? 'match' : sort} onChange={setSort} options={matchSort ? ['match', 'distance', 'rating', 'price', 'response', 'service'] : undefined} />
      </View>
      <View style={styles.chips}>
        {SEARCH_RINGS.map((r) => (
          <Pressable key={r.ring} style={[styles.chip, ring === r.ring && styles.chipOn]} onPress={() => setRing(r.ring)} accessibilityLabel={`Range ${r.ring}`}>
            <Text style={[styles.chipText, ring === r.ring && styles.chipTextOn]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.countRow}>
        <Text style={[styles.count, styles.flex1]}>
          {shops.length} වෙළඳසැල්
        </Text>
        <Pressable style={styles.stockButton} onPress={() => setStockWindowOpen(true)} accessibilityLabel="Open shop stock">
          <Text style={styles.stockButtonText}>🧰 තොගය</Text>
        </Pressable>
      </View>
      <Text style={styles.sub}>වෙළඳසැල් අනුපිළිවෙල ගරාජවල කොමිස් මත රඳා නොපවතී — ඔබ තෝරන ක්‍රමයට පමණි.</Text>
    </>
  );
  const listResults = (
    <>
      {shops.length === 0 ? (
        <EmptyPage inline icon="🔩" title="ළඟ වෙළඳසැල් නැත" text={widerRing ? 'පරාසය විශාල කර බලන්න.' : 'වෙළඳසැල් හමු නොවීය.'} link={widerRing ? { label: 'පරාසය විශාල කරන්න ›', onPress: () => setRing(widerRing) } : undefined} />
      ) : (
        shops.map(shopCard)
      )}
      {shops.length > 0 && widerRing && (
        <Pressable style={styles.suggest} onPress={() => setRing(widerRing)} accessibilityLabel="Show more shops">
          <Text style={styles.suggestText}>තවත් වෙළඳසැල් බලන්න · {SEARCH_RINGS.find((r) => r.ring === widerRing)!.label} ›</Text>
        </Pressable>
      )}
    </>
  );

  // Searching: the shops that list the part come first, and the count says which have it and which can only be asked.
  const stocked = shops.filter((s) => ['inStock', 'low'].includes(availability(s)?.state ?? ''));
  const askable = shops.filter((s) => !stocked.includes(s));
  const askAll = (
    <Pressable style={styles.askAll} onPress={() => askAbout('shops')} accessibilityLabel="Ask all shops">
      <OnMartAsk label="සියල්ලෙන් අසන්න" textStyle={styles.askAllText} />
    </Pressable>
  );
  // A group tile offers its own parts; typed words offer the parts they could mean. A chosen full name needs no list.
  const suggestions = category ? category.parts : q && !(q in PART_CATEGORY) ? suggestParts(q) : [];
  const searchChip = (label: string, on: boolean, onPress: () => void, a11y: string) => (
    <Pressable key={a11y} style={[styles.searchChip, on && styles.searchChipOn]} onPress={onPress} accessibilityLabel={a11y} accessibilityState={{ selected: on }}>
      <Text style={[styles.searchChipText, on && styles.searchChipTextOn]}>{label}</Text>
    </Pressable>
  );
  const searchControls = (
    <>
      {/* The parts the typed words could mean, on one sideways row so the shops stay in view. */}
      {suggestions.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.searchChips} keyboardShouldPersistTaps="handled">
          {suggestions.map((name) => searchChip(name, name === partName, () => setQuery(name), `Part ${name}`))}
        </ScrollView>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.searchChips} keyboardShouldPersistTaps="handled">
        {searchChip(`📍 ${RING_SHORT[ring]} ▾`, searchMenu === 'range', () => setSearchMenu((m) => (m === 'range' ? null : 'range')), 'Search distance')}
        {searchChip('↕ පිළිවෙළ ▾', searchMenu === 'sort', () => setSearchMenu((m) => (m === 'sort' ? null : 'sort')), 'Search order')}
        {TYPES.map((t) => searchChip(t.label, partType === t.id, () => setPartType(t.id), `Type ${t.id}`))}
      </ScrollView>
      {!partName && suggestions.length === 0 && q.length > 2 && (
        <Text style={styles.sub}>“{q}” නමින් කොටසක් හඳුනාගත්තේ නැත. පහළ බොත්තමෙන් ඔබේ වචනවලින්ම වෙළඳසැල්වලින් අසන්න.</Text>
      )}
      {searchMenu === 'range' && <View style={styles.chips}>{SEARCH_RINGS.map((r) => searchChip(r.label, ring === r.ring, () => { setRing(r.ring); setSearchMenu(null); }, `Range ${r.ring}`))}</View>}
      {searchMenu === 'sort' && (
        <View style={styles.sortBleed}>
          <SortChips value={matchSort && sort === 'distance' ? 'match' : sort} onChange={(v) => { setSort(v); setSearchMenu(null); }} options={matchSort ? ['match', 'distance', 'rating', 'price', 'response', 'service'] : undefined} />
        </View>
      )}
      <View style={styles.countRow}>
        <Text style={[styles.count, styles.flex1]}>
          {partName ? `වෙළඳසැල් ${stocked.length}ක තොගයේ ඇත${askable.length ? ` · තව ${askable.length}කින් අසිය හැක` : ''}` : `අසිය හැකි වෙළඳසැල් ${shops.length}`}
        </Text>
        <Pressable style={styles.stockButton} onPress={() => setStockWindowOpen(true)} accessibilityLabel="Open shop stock">
          <Text style={styles.stockButtonText}>🧰 තොගය</Text>
        </Pressable>
      </View>
      {partName && !anyHave && widerRing && (
        <Pressable style={styles.suggest} onPress={() => setRing(widerRing)} accessibilityLabel="Widen range">
          <Text style={styles.suggestText}>ළඟ සජීවී තොගයක් නැත — {SEARCH_RINGS.find((r) => r.ring === widerRing)!.label} බලන්න ›</Text>
        </Pressable>
      )}
      {/* With the cart bar at the bottom the button sits here instead of over it. */}
      {cartCount > 0 && !!q && askAll}
    </>
  );

  const wallPosts = enquiries.filter((m) => onWall(m.enquiry.audience) && (m.enquiry.status !== 'cancelled' || m.found));

  const card =(m: (typeof enquiries)[number]) => (
    <EnquiryCard
      key={m.enquiry.id}
      me={m}
      offers={offersFor(m.enquiry.id)}
      now={now}
      onOpenShop={openShop}
      onWiden={() => widen(m.enquiry.id)}
      onWall={() => postToWall(m.enquiry.id)}
      onAskMore={() => askMore(m.enquiry.id)}
      onAskShops={(ids) => askShops(m.enquiry.id, ids)}
      onCancel={() => cancelEnquiry(m.enquiry.id)}
      purchase={purchaseFor(m.enquiry.id)}
      onReserve={(offer) => setReserving({ offer, brief: m.enquiry.briefs.find((b) => b.id === offer.briefId) ?? m.enquiry.briefs[0], jobRef: m.enquiry.jobRef })}
      onChat={(offer) => setThread({ enquiryId: m.enquiry.id, shop: offer.shop })}
      onOpenOrders={() => setSegment('orders')}
    />
  );

  // The owner's own wall requests, shown in the feed beside everyone else's posts.
  const myWallPosts: FeedPost[] = wallPosts.map((m) => {
    const brief = m.enquiry.briefs[0];
    return {
      id: `mine-${m.enquiry.id}`,
      author: 'ඔබ',
      place: '',
      at: m.postedAt ?? m.enquiry.createdAt,
      bought: m.enquiry.status === 'reserved' || m.enquiry.status === 'bought',
      closedFound: m.found,
      ended: m.enquiry.status === 'open' && m.enquiry.quoteUntil <= now,
      onFound: () => closeFound(m.enquiry.id),
      onLookAgain: () => renewPost(m.enquiry.id),
      endsAt: m.enquiry.status === 'open' && m.enquiry.quoteUntil > now ? m.enquiry.quoteUntil : undefined,
      held: ((p) => (p && (p.status === 'reserved' || p.status === 'bought') ? { shopName: p.shop.name, bought: p.status === 'bought', open: () => setSegment('orders') } : undefined))(purchaseFor(m.enquiry.id)?.purchase),
      part: brief.name,
      description: brief.note ?? '',
      // A post is read by the whole country: make, model and year find a part, the number plate is nobody's business.
      vehicle: [brief.vehicle.make && !brief.vehicle.name.includes(brief.vehicle.make) ? brief.vehicle.make : '', brief.vehicle.name, brief.vehicle.year].filter(Boolean).join(' '),
      photos: brief.photos ?? [],
      voiceNotes: brief.voiceNotes,
      baseLikes: 0,
      // The cheapest leads and the nearest follows, each labelled; the rest run by price. An unpriced answer is never the cheapest.
      // With several parts in one request the offers are for different things, so nothing is labelled.
      offers: (() => {
        const priceOf = (o: ShopOffer) => o.total || Number.MAX_SAFE_INTEGER;
        const have = offersFor(m.enquiry.id)
          .filter((o) => o.available && o.reply !== 'check' && o.reply !== 'none')
          .sort((a, b) => priceOf(a) - priceOf(b) || a.shop.distanceKm - b.shop.distanceKm);
        const compare = m.enquiry.briefs.length === 1 && have.length > 1;
        const cheapest = compare && have[0].total ? have[0] : undefined;
        const nearest = compare ? have.reduce((best, o) => (o.shop.distanceKm < best.shop.distanceKm ? o : best)) : undefined;
        const lead = [...new Set([cheapest, nearest].filter((o): o is ShopOffer => !!o))];
        return [...lead, ...have.filter((o) => !lead.includes(o))].map((o) => {
          const wanted = m.enquiry.briefs.find((x) => x.id === o.briefId) ?? brief;
          return {
            id: o.id,
            shopId: o.shop.id,
            shopName: o.shop.name,
            facts: [
              [o.brand, o.partType, { Genuine: 'අලුත්, නිෂ්පාදකයාගේම', OEM: 'අලුත්, එම තත්ත්වයටම', Recon: 'පාවිච්චි කළ, නැවත සකස් කළ' }[o.partType as 'Genuine' | 'OEM' | 'Recon']].filter(Boolean).join(' · '),
              o.warrantyMonths ? `🛡️ මාස ${o.warrantyMonths} වගකීම` : '🛡️ වගකීම් නැත',
              o.delivery ? `🛵 බෙදාහැරීම ${o.delivery.fee ? money(o.delivery.fee) : 'නොමිලේ'} · මිනි. ${o.delivery.etaMin}` : '🏪 වෙළඳසැලෙන් පමණි',
              o.fitmentConfirmed ? '✓ ඔබගේ වාහනයට ගැළපෙන බව තහවුරුයි' : 'ගැළපීම වෙළඳසැලෙන් තහවුරු කරගන්න',
            ],
            directions: ((x) => (x ? directionsUrl(x.coords, coords) : ''))(all.find((x) => x.id === o.shop.id)),
            detail: [`★ ${o.shop.rating.toFixed(1)} · ${o.shop.distanceKm.toFixed(1)} km`, o.partType, o.warrantyMonths ? `මාස ${o.warrantyMonths} වගකීම` : 'වගකීම් නැත', o.delivery ? '🛵 බෙදාහරී' : '🏪 වෙළඳසැලෙන් පමණි', o.fitmentConfirmed ? '✓ ගැළපීම තහවුරුයි' : ''].filter(Boolean).join(' · '),
            price: o.total ? money(o.total) : 'මිල කවුන්ටරයේදී',
            tags: [o === cheapest ? 'ලාභම' : '', o === nearest ? 'ළඟම' : ''].filter(Boolean),
            cart:
              m.enquiry.status === 'open' && m.enquiry.quoteUntil > now
                ? ((added) => ({ added, press: () => (added ? setCartOpen(true) : addToCart([o.id], { silent: true })) }))(cart.some((l) => l.offerId === o.id))
                : undefined,
          };
        });
      })(),
      categoryId: brief.categoryId,
      mine: true,
      // A reserved or bought part is a live order, so it cannot be deleted from the wall.
      onDelete: m.enquiry.status === 'reserved' || m.enquiry.status === 'bought' ? undefined : () => cancelEnquiry(m.enquiry.id),
      // The description and photos can be added to while the request is still open.
      onEdit: m.enquiry.status === 'open' ? () => setEditingPost(m) : undefined,
      details: card(m),
    };
  });

  const ink = getThemeMode() === 'dark' ? '#8db1ff' : martInk();
  const sections = <MartSectionTabs section={segment} onSection={setSegment} />;

  return (
    <View style={[styles.flex1, segment === 'shops' && styles.shopPage]}>
      {segment === 'orders' && (
        <View
          style={styles.reqBand}
          onLayout={(e) => {
            if (reqFoldAt.current < 0.001) setReqBandH(Math.round(e.nativeEvent.layout.height));
          }}
        >
          <MartBandHeader<OrderTab>
            noVehicle
            sections={sections}
            fold={reqFold}
            onChipsHeight={setReqChipsH}
            titleH={0}
            onTitleHeight={() => {}}
            tabs={[
              { id: 'current', label: 'පවතින', count: currentOrderCards(purchases) },
              { id: 'done', label: 'සම්පූර්ණ' },
              { id: 'ended', label: 'අවලංගු' },
            ]}
            tab={orderTab}
            onTabChange={(t) => {
              setOrderTab(t);
              toTop();
              reqFoldAt.current = 0;
              reqFold.setValue(0);
            }}
          >
            {/* The completed list has no chips: the total card already splits it, and every bought part is listed. */}
            {orderTab !== 'done' && (
              <FilterChips
                pill
                items={ORDER_CHIPS.map((c) => ({
                  id: c.id,
                  label: c.label,
                  tone: 'blue' as const,
                  icon: (on: boolean, color?: string) => <c.Icon active size={16} color={color ?? (on ? martSwap('#fcd535') : '#ffffff')} />,
                  // As on Activity, the numbers are for what is still going.
                  count: orderTab === 'current' && c.id !== 'all' ? currentOrderCards(purchases.filter((p) => orderKindOf(p) === c.id)) : undefined,
                }))}
                value={orderKind}
                // One chip is always open.
                onChange={(id) => id && setOrderKind(id)}
              />
            )}
          </MartBandHeader>
        </View>
      )}
      {segment === 'mine' && (
        <View
          style={styles.reqBand}
          onLayout={(e) => {
            // Only the whole band is the room the list leaves for it.
            if (reqFoldAt.current < 0.001) setReqBandH(Math.round(e.nativeEvent.layout.height));
          }}
        >
          <RequestsHeader
            sections={sections}
            fold={reqFold}
            onChipsHeight={setReqChipsH}
            tab={reqTab}
            counts={reqCounts}
            onTabChange={(t) => {
              setReqTab(t);
              toTop();
              reqFoldAt.current = 0;
              reqFold.setValue(0);
            }}
          >
            {/* As on Bids: the sort chips show where there are offers to put in order. */}
            {reqTab === 'received' && requests.some((r) => r.tab === 'received') && (
              <FilterChips items={OFFER_SORTS.map((x) => ({ id: x.id, label: x.label, tone: 'blue' as const, icon: (on: boolean, color?: string) => <SortChipIcon id={x.id} on={on} color={color} /> }))} pill scroll value={offerSort} onChange={(id) => id && setOfferSort(id)} />
            )}
          </RequestsHeader>
        </View>
      )}
      {segment === 'wall' && (
        <View
          style={styles.reqBand}
          onLayout={(e) => {
            if (reqFoldAt.current < 0.001) setReqBandH(Math.round(e.nativeEvent.layout.height));
          }}
        >
          <MartBandHeader
            noVehicle
            sections={sections}
            fold={reqFold}
            onChipsHeight={setReqChipsH}
            titleH={0}
            onTitleHeight={() => {}}
          >
            <WallFilters task={wallTask} onTask={setWallTask} query={wallQuery} onQuery={setWallQuery} nearest={wallNearest} onNearest={setWallNearest} />
          </MartBandHeader>
        </View>
      )}
      {segment === 'mine' && (
        <RequestDetailView
          requestKey={detailKey}
          onClose={() => setDetailKey(null)}
          onOpenShop={(id) => {
            setDetailKey(null);
            openShop(id);
          }}
          onEdit={open}
          onResent={(wallOnly) => {
            setReqTab('pending');
            toTop();
            flyTo(wallOnly ? 'partPosted' : 'partAsked');
          }}
        />
      )}
      {segment === 'mine' && mapKey && (
        <RequestsMap
          requests={requests.filter((r) => r.tab === 'received' && r.key === mapKey)}
          onClose={closeReqMap}
          onOpenShop={(id) => {
            setMapKey(null);
            openShop(id);
          }}
        />
      )}
      <ScrollView ref={scrollRef} style={[styles.flex1, (segment === 'wall' || segment === 'mine' || segment === 'orders') && styles.wallBackdrop]} {...scrollProps} onScroll={onScroll} onLayout={(e) => setListH(Math.round(e.nativeEvent.layout.height))} contentContainerStyle={segment === 'shops' ? styles.sheetBody : segment === 'wall' ? [styles.body, { paddingTop: reqBandH + 12 }, listH > 0 && { minHeight: listH + reqFoldBy }] : segment === 'mine' ? [styles.body, { paddingTop: reqBandH + 12 }, requests.some((r) => r.tab === reqTab) ? listH > 0 && { minHeight: listH + reqFoldBy } : [emptyPageBody, { paddingTop: reqBandH + 22 }]] : segment === 'orders' ? [styles.body, { paddingTop: reqBandH + 12 }, ordersHaveContent ? listH > 0 && { minHeight: listH + reqFoldBy } : [emptyPageBody, { paddingTop: reqBandH + (orderTab === 'done' ? 12 : 22) }]] : styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* As on Activity's completed list: what the bought parts came to (delivery included), split into a job's parts and the owner's own. */}
        {segment === 'orders' && orderTab === 'done' && <View style={{ paddingHorizontal: 6 }}><SpendCard total={partsSpent} rows={partsSpendRows} unit="ඇණවුම්" control={<SpendVehiclePick value={spendVehicle} onChange={setSpendVehicle} />} /></View>}
        {/* Parts a garage is waiting for come first, among what is still going. */}
        {segment === 'orders' && orderTab === 'current' && orderKind !== 'own' && <JobPartsToBuy onBuy={buyForJob} needsAction />}

        {segment === 'shops' && (
          // Home's top, for OnMart: the blue header, the white action card over its edge, then the search. While searching, only the search stays; the
          // header and card leave empty slots behind, so the search field is not rebuilt and keeps the keyboard.
          <View style={[styles.topWrap, searching && styles.searchBand]}>
            {!searching && <HomeHeader
              vehicleId={activeVehicle}
              onSelectVehicle={onVehicleChange}
              top={sections}
              actions={
                <>
                  <Pressable style={styles.reqIcon} onPress={() => setMapOpen(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Open the map">
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={bandInk()} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
                      <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
                    </Svg>
                  </Pressable>
                </>
              }
            />}
            <View style={[styles.below, searching && styles.belowSearching]} onLayout={(e) => (belowY.current = e.nativeEvent.layout.y)}>
              {!searching && (
                <View onLayout={(e) => (actionsBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
                  <MartActions onAsk={() => open()} onWall={() => setSegment('wall')} />
                </View>
              )}
              {/* What waits for the owner comes before any shopping. */}
              {!searching && <MartWaiting rows={waiting} />}
              {/* The search pill. The shop map opens from the icon in the page's header. */}
              {/* The row is always there, so the search field is not rebuilt (and keeps the keyboard) when the back button appears. */}
              <View style={styles.searchRow}>
              {searching && (
                <Pressable style={styles.searchBack} onPress={backFromSearch} accessibilityRole="button" accessibilityLabel="Back from search">
                  <Text style={styles.searchBackText}>‹</Text>
                </Pressable>
              )}
              <View style={[styles.searchBar, styles.flex1, searchFocused && styles.searchBarOn]}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={searchFocused ? martInk() : Colors.textMuted} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3" />
                </Svg>
                <TextInput
                  style={styles.searchInput}
                  value={query}
                  onChangeText={(value) => {
                    setQuery(value);
                    if (category && !category.parts.includes(value)) setCategory(null);
                    if (value.trim() && !searching) toTop();
                  }}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder={`අවශ්‍ය කොටස? ${SEARCH_EXAMPLES[Math.floor(now / 3000) % SEARCH_EXAMPLES.length]}`}
                  placeholderTextColor={Colors.textMuted}
                  accessibilityLabel="Search parts"
                />
                {!!q && (
                  <Pressable style={styles.clear} onPress={() => { setQuery(''); setCategory(null); }} hitSlop={6} accessibilityRole="button" accessibilityLabel="Clear search">
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={Colors.textMuted} strokeWidth={3} strokeLinecap="round">
                      <Path d="M6 6l12 12M18 6L6 18" />
                    </Svg>
                  </Pressable>
                )}
              </View>
              {searching && (
                <Pressable style={styles.searchBack} onPress={() => setMapOpen(true)} accessibilityRole="button" accessibilityLabel="Open the map">
                  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
                    <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
                  </Svg>
                </Pressable>
              )}
              </View>
              {searching && fromPost && (
                <Pressable style={styles.toPost} onPress={backFromSearch} accessibilityRole="button" accessibilityLabel="Back to your post">
                  <Text style={styles.toPostText}>‹ ඔබේ පෝස්ට් එකට ආපසු</Text>
                </Pressable>
              )}
              {!searching && (
                <View style={styles.quick}>
                  <PartTiles categories={partCategoriesFor(car.type, car.fuelType)} vehicleType={car.type} onSelect={openGroup} />
                </View>
              )}
            </View>
          </View>
        )}

        {segment === 'shops' && !searching && (
          <View style={styles.landing} onLayout={(e) => (landingY.current = e.nativeEvent.layout.y)}>
            <Reveal delay={70}>
              <MartBannerCarousel banners={banners} onOpen={(b) => openTarget(b.target)} />
            </Reveal>
            {/* Home's rule: shops the owner already knows first, then shops to try, and the paid row last. Empty rows are not drawn. */}
            <ShopRow
              title="සුරැකි වෙළඳසැල්"
              shops={savedShops.slice(0, 6)}
              onOpen={setShop}
              onSeeAll={() => setShopList({ title: 'සුරැකි වෙළඳසැල්', shops: savedShops })}
            />
            <ShopRow
              title="ඔබ පෙර මිලදී ගත් වෙළඳසැල්"
              shops={boughtShops.shops.slice(0, 6)}
              notes={boughtShops.notes}
              hint
              onOpen={setShop}
              onSeeAll={() => setShopList({ title: 'ඔබ පෙර මිලදී ගත් වෙළඳසැල්', shops: boughtShops.shops })}
            />
            {/* One offers section: the tiles, then service kits or deals, one at a time. */}
            <Reveal delay={140} onLayout={(e) => (dealsY.current = e.nativeEvent.layout.y)}>
              <View style={styles.homeSection}>
                <Text style={styles.homeTitle}>ගනුදෙනු සහ දීමනා</Text>
                <OfferTiles offers={offers} onOpen={(o) => openTarget(o.target)} />
                {deals.length > 0 && (
                  <View style={styles.chips}>
                    {([['kits', 'කට්ටල'], ['deals', 'වට්ටම්']] as const).map(([id, label]) => (
                      <Pressable key={id} style={[styles.chip, offerView === id && styles.chipOn]} onPress={() => setOfferView(id)} accessibilityLabel={`Offer view ${id}`} accessibilityState={{ selected: offerView === id }}>
                        <Text style={[styles.chipText, offerView === id && styles.chipTextOn]}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                {offerView === 'deals' && deals.length > 0 ? <DealsSection deals={deals} now={now} onOpen={openDeal} /> : <KitCards kits={SERVICE_KITS} best={kitBest} onOpen={setKit} />}
              </View>
            </Reveal>
            <ShopRow
              title="ඔබට ළඟම වෙළඳසැල්"
              shops={nearbyRow.slice(0, NEARBY_MAX)}
              // The row says what it is sorted by: the reply time shows only while that choice is on.
              notes={nearbySort === 'response' ? Object.fromEntries(nearbyRow.map((s) => [s.id, `පිළිතුර\u00a0මිනි.\u00a0${s.stats.avgResponseMin}`])) : undefined}
              choices={NEARBY_CHOICES}
              choice={nearbySort}
              onChoice={(id) => setNearbySort(nearbySort === id ? 'distance' : (id as NearbySort))}
              hint={boughtShops.shops.length === 0}
              onOpen={setShop}
              onSeeAll={() => seeAll(nearbySort)}
            />
            <ShopRow title="විශේෂාංග · දැන්වීම්" ad shops={featured} onOpen={setShop} />
          </View>
        )}

        {/* Searching: the results are the full list, so its filters sit with them. Otherwise one way into the full list, as Home ends without one. */}
        {segment === 'shops' && (
          <View style={styles.allList}>
            {searching ? (
              <>
                {searchControls}
                {shops.length === 0 ? listResults : [...stocked, ...askable].map(shopCard)}
                {shops.length > 0 && widerRing && (
                  <Pressable style={styles.suggest} onPress={() => setRing(widerRing)} accessibilityLabel="Show more shops">
                    <Text style={styles.suggestText}>තවත් වෙළඳසැල් බලන්න · {SEARCH_RINGS.find((r) => r.ring === widerRing)!.label} ›</Text>
                  </Pressable>
                )}
                <Text style={styles.sub}>වෙළඳසැල් අනුපිළිවෙල ගරාජවල කොමිස් මත රඳා නොපවතී — ඔබ තෝරන ක්‍රමයට පමණි.</Text>
              </>
            ) : (
              <Pressable style={styles.suggest} onPress={() => seeAll()} accessibilityLabel="See all shops">
                <Text style={styles.suggestText}>{'සියලු\u00a0වෙළඳසැල්\u00a0›'}</Text>
              </Pressable>
            )}
          </View>
        )}

        {segment === 'mine' &&
          (() => {
            const shown = requests.filter((r) => r.tab === reqTab);
            const requestProps = (key: string) => ({
              now,
              sort: offerSort,
              rows: rowKeys.includes(key) && reqTab === 'received',
              onToggleRows: reqTab === 'received' ? () => setRowKeys((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key])) : undefined,
              onOpenMap: reqTab === 'received' ? () => setMapKey(key) : undefined,
              onOpenCart: () => setCartOpen(true),
              onOpenShop: openShop,
              onWindow: (isOpen: boolean) => setHeldRequest((held) => (isOpen ? key : held === key ? null : held)),
              onEdit: open,
              onOpenDetails: () => setDetailKey(key),
              onResent: (wallOnly: boolean) => {
                setHeldRequest(null);
                setReqTab('pending');
                toTop();
                flyTo(wallOnly ? 'partPosted' : 'partAsked');
              },
            });
            if (shown.length)
              return shown.map((r, i) =>
                r.items.length === 1 ? (
                  <SingleRequestCard band={reqTab === 'received' ? (i === 0 ? 'first' : 'next') : undefined} key={r.key} me={r.items[0]} {...requestProps(r.key)} onChat={(offer) => setThread({ enquiryId: offer.enquiryId, shop: offer.shop })} />
                ) : (
                  <BasketRequestCard band={reqTab === 'received' ? (i === 0 ? 'first' : 'next') : undefined} key={r.key} items={r.items} {...requestProps(r.key)} onChat={(offer) => setThread({ enquiryId: offer.enquiryId, shop: offer.shop })} />
                )
              );
            // As on Bids: an empty tab points to where the owner's requests are, or offers to ask for a part.
            const elsewhere = (['received', 'pending'] as const).find((t) => t !== reqTab && reqCounts[t] > 0);
            // With nothing anywhere, Received and Pending ask the same question as Bids does.
            const ask = 'වාහනයට කොටසක් අවශ්‍යද?\nළඟම වෙළඳසැල්වලින්\nමිල ගණන් ලබාගන්න.';
            const empty = {
              received: { icon: '📥', title: 'තවම පිළිතුරු ලැබී නැත', text: elsewhere ? 'වෙළඳසැල් පිළිතුරු දෙන තෙක් ඔබේ ඉල්ලීම Pending හි ඇත.' : ask },
              pending: { icon: '⏱️', title: 'රැඳී සිටින ඉල්ලීම් නැත', text: elsewhere ? 'පිළිතුරු ලැබුණු ඉල්ලීම් Received හි ඇත.' : ask },
              expired: { icon: '✅', title: 'කල් ඉකුත් වූ ඉල්ලීම් නැත', text: 'කල් ඉකුත් වූ හෝ අවලංගු කළ ඉල්ලීම් නැවත යැවීමට මෙහි පෙන්වනු ඇත.' },
            }[reqTab];
            const next = reqTab !== 'expired' ? elsewhere : undefined;
            // The Bids empty tab itself: no card, the message in the middle of the page.
            return (
              <EmptyPage
                icon={empty.icon}
                title={empty.title}
                text={empty.text}
                post={reqTab !== 'expired' && !elsewhere ? () => open() : undefined}
                postLabel="කොටසක් ඉල්ලන්න"
                link={next ? { label: `${next === 'received' ? 'Received' : 'Pending'} බලන්න ›`, onPress: () => setReqTab(next) } : undefined}
              />
            );
          })()}

        {segment === 'wall' && (
          <>
            <WallFeed myPosts={myWallPosts} query={wallQuery} task={wallTask} now={now} onCompose={(photos) => { setPostPhotos(photos); setWritingPost(true); }} nearest={wallNearest} onOpenShop={openShop} shopOpen={!!shop} />
          </>
        )}
        {segment === 'orders' && (
          <OrdersList
            show={orderShown}
            onChooseShop={(enquiryId) => {
              const there = requests.find((r) => r.items.some((m) => m.enquiry.id === enquiryId))?.tab;
              forceTab();
              setReqTab(there && there !== 'orders' ? there : 'received');
              setSegment('mine');
            }}
            empty={
              ordersHaveContent ? null : orderTab === 'done' && spendPlate && purchases.some((p) => orderTabOf(p.stage) === 'done') ? (
                // The chosen vehicle has none, though others do: say so, and offer the way back.
                <EmptyPage {...ORDERS_EMPTY.done} title="මේ වාහනයට මිලදී ගත් කොටස් නැත" text={'අනෙක් වාහනවලට කොටස් ඇත.'} inline link={{ label: 'සියලු වාහන බලන්න ›', onPress: () => setSpendVehicle('') }} />
              ) : shownKind !== 'all' && purchases.some((p) => orderTabOf(p.stage) === orderTab) ? (
                // The chip is hiding orders of the other kind: say so, and offer the way to them.
                <EmptyPage {...ORDERS_EMPTY[orderTab]} title={`“${ORDER_CHIPS.find((c) => c.id === orderKind)!.label}” යටතේ ඇණවුම් නැත`} text={'මේ ටැබයේ වෙනත් ඇණවුම් ඇත.'} link={{ label: 'සියල්ල බලන්න ›', onPress: () => setOrderKind('all') }} />
              ) : (
                <EmptyPage {...ORDERS_EMPTY[orderTab]} inline={orderTab === 'done'} post={orderTab === 'current' ? () => open() : undefined} postLabel="කොටසක් ඉල්ලන්න" />
              )
            }
          />
        )}
      </ScrollView>
      {/* The one main action of a search, near the thumb; it stops short of the chat button at the right. */}
      {segment === 'shops' && !!q && cartCount === 0 && <View style={styles.askDock}>{askAll}</View>}
      <PinnedCart open={cartOpen} onOpen={() => setCartOpen(true)} onClose={() => setCartOpen(false)} />

      {segment === 'shops' && !searching && (tabsGone || stuck) && (
        <View style={styles.stickyTop}>
          {tabsGone && <View style={styles.stickyTabs}>{sections}</View>}
          {stuck && (
            <View style={styles.stickyBar}>
          <Pressable style={({ pressed }) => [styles.stickyAsk, styles.stickyWide, pressed && { opacity: 0.9 }]} onPress={() => open()} accessibilityRole="button" accessibilityLabel="Ask for a part from the bar">
            <Text style={styles.stickyAskText}>＋ කොටසක් ඉල්ලන්න</Text>
          </Pressable>
          {/* The header's map icon has scrolled away by now, so the bar carries one. */}
          <Pressable style={({ pressed }) => [styles.stickyAsk, styles.stickyMap, pressed && { opacity: 0.9 }]} onPress={() => setMapOpen(true)} accessibilityRole="button" accessibilityLabel="Open the map from the bar">
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
              <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
            </Svg>
          </Pressable>
            </View>
          )}
        </View>
      )}
      {/* The full shop list, with its sorting, distance and stock. It steps aside while a shop or the stock window is open. */}
      <Sheet visible={allOpen && !shop && !stockWindowOpen} title="සියලු වෙළඳසැල්" onClose={closeAll}>
        <View style={styles.sheetList}>
          {listControls}
          {listResults}
        </View>
      </Sheet>
      <Sheet visible={!!shopList} title={shopList?.title ?? ''} onClose={() => setShopList(null)}>
        {shopList?.shops.map((m) => (
          <ShopCard
            material
            key={m.id}
            shop={m}
            saved={savedIds.includes(m.id)}
            onSave={() => toggleSavedShop(m.id)}
            onPress={() => {
              setShopList(null);
              setShop(m);
            }}
          />
        ))}
      </Sheet>
      <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
        <View style={styles.flex1}>
          {mapOpen && (
            <GoogleMap
              center={coords}
              zoom={MAP_ZOOM[ring]}
              style={StyleSheet.absoluteFill}
              renderOverlay={(project) => {
                const ownerPoint = project(coords);
                return (
                  <>
                    {ownerPoint && (
                      <View pointerEvents="none" style={[styles.ownerMarker, { left: ownerPoint.x - 12, top: ownerPoint.y - 12 }]} accessibilityLabel="My location">
                        <View style={styles.ownerMarkerDot} />
                      </View>
                    )}
                    {/* The search range as a circle around the owner, as on the OnGarage map. Nationwide has no circle. */}
                    {(() => {
                      const c = project(coords);
                      const km = SEARCH_RINGS.find((r) => r.ring === ring)!.km;
                      const px = c && Number.isFinite(km) ? (km * 1000 * 2 ** MAP_ZOOM[ring]) / (156543.03392 * Math.cos((coords.latitude * Math.PI) / 180)) : 0;
                      return c && px > 0 ? <RangeRing x={c.x} y={c.y} radius={px} /> : null;
                    })()}
                    {mapShops.map((m) => {
                      const point = project(m.coords);
                      // Searching a known part, a pin answers "who has it": the price where it is in stock, a grey dot where it can only be asked.
                      const price = searching && partName ? availability(m)?.price : undefined;
                      return point ? (
                        <MapPin
                          key={m.id}
                          x={point.x}
                          y={point.y}
                          label={!searching || !partName ? m.name.split(' ')[0] : price ? price.toLocaleString('en-US') : '•'}
                          tone={searching && partName ? (price ? 'price' : 'plain') : undefined}
                          picked={mapPick === m.id}
                          open={m.isOpen}
                          accessibilityLabel={`Map shop ${m.name}`}
                          onPress={() => setMapPick(m.id)}
                        />
                      ) : null;
                    })}
                  </>
                );
              }}
            />
          )}
          <View style={styles.mapTop}>
            <Pressable style={styles.mapClose} onPress={() => setMapOpen(false)} accessibilityRole="button" accessibilityLabel="Close map">
              <Text style={styles.mapCloseText}>✕</Text>
            </Pressable>
            <View style={styles.mapTitle}>
              <Text style={styles.mapTitleText} numberOfLines={1}>
                {(partName ?? q) || 'ළඟ වෙළඳසැල්'}
              </Text>
            </View>
          </View>
          {/* The count of what is on the map, as the OnGarage map's sheet says "ගරාජ N ක් මෙය කරයි"; the list stays one tap away. */}
          <View style={styles.mapPanel}>
            {(() => {
              // A tapped pin's shop, without leaving the map, so several can be compared.
              const picked = mapShops.find((m) => m.id === mapPick);
              if (!picked) return null;
              const a = availability(picked);
              return (
                <View accessibilityLabel={`Map card ${picked.name}`}>
                  <View style={styles.mapCardHead}>
                    <Text style={[styles.mapPanelTitle, styles.flex1]} numberOfLines={1}>{picked.name}</Text>
                    <Pressable style={styles.mapCardClose} onPress={() => setMapPick(null)} hitSlop={8} accessibilityLabel="Close shop card">
                      <Text style={styles.mapCardCloseText}>✕</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.mapCardText}>{`★ ${picked.rating.toFixed(1)} · ${picked.distanceKm.toFixed(1)} km · ${picked.isOpen ? 'විවෘතයි' : 'වසා ඇත'}`}</Text>
                  {searching && (
                    <Text style={a?.price ? styles.mapCardPrice : styles.mapCardText}>
                      {a?.price ? `✓ තොගයේ ඇත · ${money(a.price)}${a.partType ? ` · ${a.partType}` : ''}` : 'සජීවී තොගයක් නැත — වෙළඳසැලෙන් අසන්න'}
                    </Text>
                  )}
                  <View style={styles.mapCardRow}>
                    <Pressable style={[styles.mapPanelBtn, styles.flex1]} onPress={() => Linking.openURL(directionsUrl(picked.coords))} accessibilityRole="button" accessibilityLabel={`Directions to ${picked.name}`}>
                      <Text style={styles.mapPanelBtnText}>🗺️ දිශාවන්</Text>
                    </Pressable>
                    <Pressable style={[styles.mapPanelBtn, styles.flex1]} onPress={() => { setMapOpen(false); setMapPick(null); setShop(picked); }} accessibilityRole="button" accessibilityLabel={`View shop ${picked.name}`}>
                      <Text style={styles.mapPanelBtnText}>වෙළඳසැල බලන්න</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })()}
            {!mapShops.some((m) => m.id === mapPick) && (
              <>
            <Text style={styles.mapPanelTitle}>
              {searching && partName ? `වෙළඳසැල් ${mapShops.length} · ${stocked.length}ක තොගයේ ඇත` : `වෙළඳසැල් ${mapShops.length}`}
            </Text>
            <RangeSlider
              stops={SEARCH_RINGS.map((r) => ({ key: r.ring, label: RING_SHORT[r.ring], count: `${shopsInRing(all, r.ring).filter((s) => !category || s.categories.includes(category.serviceCategoryId)).length}ක්` }))}
              index={SEARCH_RINGS.findIndex((r) => r.ring === ring)}
              onChange={(i) => setRing(SEARCH_RINGS[i].ring)}
            />
            <Pressable style={styles.mapPanelBtn} onPress={() => setMapOpen(false)} accessibilityLabel="Back to the shop list" accessibilityRole="button">
              <Text style={styles.mapPanelBtnText}>ලැයිස්තුව බලන්න</Text>
            </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
      <FeedPostSheet visible={writingPost || !!editingPost} startPhotos={postPhotos} item={editingPost} onClose={() => { setWritingPost(false); setEditingPost(null); }} onSeeShops={(part) => { setFromPost(true); setQuery(part); setRing('nearby'); setSegment('shops'); }} />
      <ShopSheet
        shop={shop}
        onClose={() => setShop(null)}
        onAsk={(s, askName) => {
          setShop(null);
          open({ onlyShopIds: [s.id], shopName: s.name, partType, name: askName || (partName ?? q), audience: 'shops' });
        }}
      />
      <Modal visible={stockWindowOpen} animationType="slide" onRequestClose={() => setStockWindowOpen(false)}>
        <View style={styles.stockModal}>
          <View style={styles.stockModalHeader}>
            <View style={styles.sheetHeadingText}>
              <Text style={styles.stockModalTitle}>🧰 වෙළඳසැල් තොගයේ කොටස්</Text>
              <Text style={styles.sub}>ළඟම වෙළඳසැල් පළ කර ඇති තොගය සහ මිල ගණන්</Text>
            </View>
            <Pressable style={styles.closeStock} onPress={() => setStockWindowOpen(false)} accessibilityLabel="Close shop stock">
              <Text style={styles.closeStockText}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.stockList} showsVerticalScrollIndicator={false}>
            {publishedStock.map(({ shop: stockShop, line }) => {
              const deal = dealFor(stockShop.id, line.name, line.partType);
              const price = deal ? dealPrice(line.price, deal.discountPercent) : line.price;
              return (
                <Pressable
                  key={`${stockShop.id}-${line.name}-${line.partType}`}
                  style={styles.stockItem}
                  onPress={() => {
                    setQuery(line.name);
                    setPartType(line.partType);
                    setRing('wider');
                    setSort('distance');
                    setStockWindowOpen(false);
                  }}
                  accessibilityLabel={`Search ${line.name} at ${stockShop.name}`}
                >
                  <View style={styles.stockItemTop}>
                    <Text style={styles.stockItemName}>{line.name}</Text>
                    <Text style={styles.stockPrice}>රු. {price.toLocaleString()}</Text>
                  </View>
                  <Text style={styles.stockItemSub}>{stockShop.name} · {stockShop.distanceKm} km · {line.partType}{line.brand ? ` · ${line.brand}` : ''}</Text>
                  <Text style={styles.stockItemSub}>තොගයේ {line.qty} ක්{deal ? ` · −${deal.discountPercent}% දීමනාව` : ''}</Text>
                </Pressable>
              );
            })}
            {publishedStock.length === 0 && <EmptyPage inline icon="🧰" title="පළ කළ තොගයක් නැත" text="මෙම පරාසයේ වෙළඳසැල් දැනට පළ කර ඇති කොටස් නැත." />}
          </ScrollView>
        </View>
      </Modal>
      <ReserveSheet offer={reserving?.offer ?? null} brief={reserving?.brief ?? null} jobRef={reserving?.jobRef} onClose={() => setReserving(null)} onReserved={() => setSegment('orders')} />
      <ThreadSheet target={thread} onClose={() => setThread(null)} />
      <KitSheet kit={kit} vehicleId={activeVehicle} onClose={() => setKit(null)} onSent={() => { forceTab(); setReqTab('pending'); setSegment('mine'); }} />
      <EnquirySheet
        visible={composer.open}
        vehicleId={activeVehicle}
        prefill={composer.prefill}
        onClose={() => setComposer((c) => ({ ...c, open: false }))}
        onSent={(_id, audience) => {
          // A new request has no answer yet: Requests opens on Pending, as Bids does after a job is posted.
          forceTab();
          setReqTab('pending');
          setSegment(audience === 'wall' ? 'wall' : 'mine');
        }}
      />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    landing: { paddingHorizontal: 10, paddingTop: 12, gap: 24 },
    // Home's section rhythm and title (the same values as HomeScreen and GarageGrid).
    homeSection: { gap: 10 },
    // The all-shops controls and cards sit at the same 16px sides as the sections above.
    allList: { paddingHorizontal: 10, gap: 12 },
    // The sort chips bring their own 16px, so their strip spans the full width.
    sortBleed: { marginHorizontal: -16 },
    sheetList: { gap: 12 },
    // With the 14px block gap this gives Home's distance from the search bar to the first title.
    quick: { marginTop: 10 },
    homeTitle: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    stickyTop: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 20 },
    // The pinned sections on Shops: the same band as the other sections' (8 above, 10 at the sides, a straight foot).
    stickyTabs: { paddingHorizontal: 10, paddingTop: 8, backgroundColor: pageHeaderBlue().from },
    wallRecord: { height: 44, paddingHorizontal: 14, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.15)' },
    wallRecordText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    stickyBar: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: Colors.bgCard, borderBottomWidth: 1, borderBottomColor: Colors.subtleBorder, ...softShadow() },
    stickyAsk: { height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : martSwap('#bcd3f4'), backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.14)' : martSwap('#eaf1fc') },
    stickyWide: { flex: 1 },
    stickyMap: { width: 46 },
    stickyAskText: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    // The search and the map in one pill: soft blue shadow, a blue ring while typing, the map as a navy button inside it.
    searchBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6, paddingVertical: 4, paddingLeft: 14, paddingRight: 4, borderRadius: 8, backgroundColor: '#ffffff', shadowColor: '#0f2a3d', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 12, elevation: 4, borderWidth: 1.5, borderColor: 'transparent' },
    searchBarOn: { borderColor: martInk(), shadowOpacity: getThemeMode() === 'dark' ? 0.6 : 0.22 },
    searchInput: { outlineStyle: 'none', flex: 1, minWidth: 0, minHeight: 44, color: '#0f2a3d', fontSize: 14, fontFamily: FONTS.bodyRegular, outlineWidth: 0 } as never,
    clear: { width: 28, aspectRatio: 1, borderRadius: 8, backgroundColor: '#eef1f6', alignItems: 'center', justifyContent: 'center' },
    searchBand: { backgroundColor: martSwap('#0e2a5c'), paddingBottom: 12, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    searchBack: { width: 44, height: 44, borderRadius: 22, marginTop: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
    searchBackText: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.bodyBold, color: '#111827' },
    toPost: { minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: martSwap('#fcd535') },
    toPostText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: martSwap('#0e2a5c') },
    searchChips: { flexDirection: 'row', gap: 8, paddingRight: 16 },
    searchChip: { height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: softFill() },
    searchChipOn: { backgroundColor: martInk() },
    searchChipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    searchChipTextOn: { color: '#ffffff' },
    askDock: { position: 'absolute', left: 12, right: 136, bottom: 80 },
    askAll: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: martInk(), shadowColor: '#0f2a3d', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
    askAllText: { fontSize: 15, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    shopPage: { backgroundColor: pageBg() },
    // Full width inside the padded list.
    topWrap: { marginHorizontal: -8, marginTop: -8 },
    below: { paddingHorizontal: 16, marginTop: -56, gap: 14 },
    belowSearching: { marginTop: 0, paddingTop: 12, paddingHorizontal: 6 },
    countRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    mapTop: { position: 'absolute', top: 44, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
    mapClose: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, ...softShadow() },
    mapCloseText: { fontSize: 18, color: Colors.textMain },
    mapTitle: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22, backgroundColor: Colors.bgCard, ...softShadow() },
    mapTitleText: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    // Day theme: the wall sits on a light grey so each white post stands apart from the page (dark theme keeps its own surfaces).
    wallBackdrop: getThemeMode() === 'dark' ? {} : { backgroundColor: pageBg() },
    reqBand: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 40 },
    reqIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    categoryHeading: { paddingHorizontal: 18, marginBottom: -5, fontSize: 10.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    ownerMarker: { position: 'absolute', width: 24, height: 24, borderRadius: 12, borderWidth: 3, borderColor: '#ffffff', backgroundColor: martSwap('#2589f5'), alignItems: 'center', justifyContent: 'center', zIndex: 2 },
    ownerMarkerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ffffff' },
    mapShopMarker: { position: 'absolute', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), ...softShadow() },
    mapShopMarkerText: { fontSize: 17 },
    sheetHeadingText: { flex: 1, gap: 2 },
    stockButton: { paddingHorizontal: 12, height: 34, justifyContent: 'center', borderRadius: 8, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    stockButtonText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    sheetBody: { paddingHorizontal: 6, paddingTop: 6, gap: 12, paddingBottom: 110 },
    body: { paddingHorizontal: 6, paddingTop: 8, gap: 12, paddingBottom: 110 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 14, height: 32, justifyContent: 'center', borderRadius: 8, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    // One selected style for every chip row (the sort row's navy), so the range row no longer looks like a different kind of choice.
    chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    mapPanel: { position: 'absolute', left: 12, right: 12, bottom: 28, borderRadius: 22, backgroundColor: Colors.bgCard, padding: 16, gap: 4, elevation: 6 },
    mapPanelTitle: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    mapPanelBtn: { marginTop: 10, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: martSwap('#d6e4fa'), borderWidth: 1.5, borderColor: martSwap('#fcd535') },
    mapCardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mapCardClose: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    mapCardCloseText: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    mapCardText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    mapCardPrice: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.success },
    mapCardRow: { flexDirection: 'row', gap: 8 },
    mapPanelBtnText: { fontSize: 14, fontFamily: FONTS.bodyBold, color: martInk() },
    chipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    chipTextOn: { color: '#ffffff' },
    // Google Material filter chips: 8dp corners, outlined, the selected one tonal blue with a check.
    pastHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
    pastToggle: { fontSize: 12, color: Colors.textMuted },
    pastEmpty: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    sectionTitle: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 4 },
    count: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    title: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 17 },
    // The picked part: a tinted card, so it reads as "what you chose", not as one more shop card.
    partFocus: { gap: 12, padding: 16, borderRadius: 12, backgroundColor: martSwap('#5a85ee'), shadowColor: martInk(), shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.18, shadowRadius: 10, elevation: 3 },
    partFocusHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    partFocusLabel: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: 'rgba(255,255,255,0.85)', letterSpacing: 0.4 },
    partFocusClear: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.22)' },
    partFocusClearText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    partFocusTitle: { fontSize: 22, fontFamily: FONTS.titleBold, color: '#ffffff' },
    focusChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
    focusChipOn: { backgroundColor: '#ffffff', borderColor: '#ffffff' },
    focusChipText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    focusChipTextOn: { color: martSwap('#3a68e0') },
    focusTypeHelp: { fontSize: 12.5, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff' },
    focusAsk: { height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
    focusAskText: { fontSize: 14, fontFamily: FONTS.titleBold, color: martSwap('#3a68e0') },
    focusSuggestText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff', textDecorationLine: 'underline' },
    partFocusLink: { alignSelf: 'center', paddingVertical: 2 },
    partFocusLinkText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: 'rgba(255,255,255,0.92)' },
    resultsHeading: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.textMuted, marginTop: 4 },
    search2: { gap: 10, padding: 14, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    suggest: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, backgroundColor: martSwap('rgba(2, 132, 199, 0.12)') },
    suggestText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    stockModal: { flex: 1, paddingTop: 24, paddingHorizontal: 16, backgroundColor: Colors.bgBody },
    stockModalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    stockModalTitle: { fontSize: 19, fontFamily: FONTS.titleBold, color: Colors.textMain },
    closeStock: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    closeStockText: { fontSize: 16, color: Colors.textMain },
    stockList: { gap: 10, paddingTop: 8, paddingBottom: 32 },
    stockItem: { gap: 5, padding: 14, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    stockItemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    stockItemName: { flex: 1, fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    stockPrice: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary },
    stockItemSub: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
