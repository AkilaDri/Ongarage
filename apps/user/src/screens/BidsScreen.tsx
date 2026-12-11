import { ConfirmSheet } from '../components/ConfirmSheet';
import { GarageHistoryTag, useUsedGarages } from '../components/GarageHistory';
import { PinnedEdge } from '../components/PinnedEdge';
import { OfferViewButtons } from '../components/mart/SingleRequestCard';
import { TOP_GAP } from '../utils/topGap';
import { FlowButton } from '../components/FlowButton';
import { EmptyPage } from '../components/EmptyPage';
import { garageProfileContent } from '../constants/garageProfile';
import { bidDeal } from '../utils/bidDeal';
import { useBidPrice } from '../components/useBidPrice';
import { Gradient, LkPlate, PhotoStrip, VoiceNotePlayer, bidWork, marketPrice, MoneyText } from '@ongarage/shared';
import { cardGlow, elevation1, outline, pageBg } from '../utils/material';
import React, { useEffect, useRef, useState } from 'react';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';
import { chatDockOffset, chatHide } from '../utils/chatDock';
import { PopCount } from '../components/PopCount';
import { Animated, Easing, Linking, Pressable, ScrollView, StyleSheet, Text, View, Image } from 'react-native';
import { Colors, LevelBadge, pageHeaderBlue, getThemeMode, themedStyles, LEVELS } from '@ongarage/shared';
import { FONTS } from '@ongarage/shared';

import { SERVICE_CATEGORIES } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { VehicleChip } from '../components/VehicleChip';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookingStatusText } from '../components/BidBookingStatus';
import { FoldingChips } from '../components/FoldingChips';
import { FilterChips, Icon, ClipboardLineIcon, ReceiptLineIcon, ScheduleLineIcon, SegmentTabs } from '@ongarage/shared';
import { GoogleMap, zoomToFit } from '@ongarage/shared';
import { ActionButton, GlassIcon, ModalCard, SwipeCard } from '@ongarage/shared';
import { OwnerDetailView } from '../components/OwnerDetailView';
import { GarageReviewsSheet, garageForBid } from '../components/GarageReviewsSheet';
import { ThreeStateSheet, type SheetApi } from '../components/ThreeStateSheet';
import { GARAGE_COVERS } from '../constants/home';
import { BIDS_TITLE_H } from '../constants/layout';
import { CategoryPhoto } from '../components/home/CategoryPhoto';
import { money } from '../utils/format';
import { Sheet } from '../components/Sheet';
import { sparePartLabel } from '../constants/labels';
import { biddingEndsAt, isExpired, isHandedOver, lowestBidId, useBids } from '../context/BidsContext';
import { useUserLocation } from '../context/LocationContext';
import { useWorkshops } from '../context/WorkshopContext';
import { usePayStanding } from '../context/PayStanding';
import { directionsUrl } from '@ongarage/shared';
import type { Bid, JobDraft, RepairJob } from '@ongarage/shared';
import { ProfileName } from '../components/ProfileName';

export type BidsTab = 'received' | 'pending' | 'expired';

// The tab bar's look: Material primary tabs on one white surface; the chosen tab is Google-blue with a line under it.
const TAB_BLUE = () => (getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c');
// The count badge is green on "received" (good news) and red on the others (things waiting on you).
const badgeColor = (id: BidsTab) => (id === 'received' ? '#16a34a' : '#ef4444');

const pad = (n: number) => String(n).padStart(2, '0');

/** The time left until the bids close, in hours and minutes: it changes once a minute, not every second. */
const remaining = (ms: number) => {
  if (ms <= 0) return 'කල් ඉකුත් විය';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `පැය ${h} ක් ${m} මිනි.` : `මිනි. ${m}`;
};

const countdown = (ms: number) => {
  if (ms <= 0) return 'කල් ඉකුත් විය';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h}h ${pad(m)}m ${pad(s)}s`;
};

const ago = (ms: number) => {
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'දැන්';
  if (min < 60) return `මිනි. ${min}කට පෙර`;
  return `පැය ${Math.floor(min / 60)}කට පෙර`;
};

interface BidsScreenProps {
  tab: BidsTab;
  /** 0 to 1 as the open sheet's list is scrolled: the app's header band folds away in step (as on Activity) and the tab bar stays pinned. */
  onHeaderCollapse?: (node: { interpolate: Animated.Value['interpolate'] } | null) => void;
  /** Filled with the function that lowers the sheet, so the app's header (which carries the close mark while the sheet is up) can call it. */
  minimizeRef?: React.MutableRefObject<(() => void) | null>;
  /** The header's map icon opens the map full screen and its close mark shuts it, through these. */
  mapRef?: React.MutableRefObject<(() => void) | null>;
  closeMapRef?: React.MutableRefObject<(() => void) | null>;
  onMapChange?: (open: boolean) => void;
  onTabChange: (tab: BidsTab) => void;
  onRepublish: (draft: JobDraft) => void;
  /** The "＋ නව ලංසුවක්" chip at the top of the sheet: start a new job request. */
  onNewBid?: () => void;
  /** Accepting a bid is paused while a long-overdue balance limits new work: the app tells the owner to pay first. */
  onPayFirst: () => void;
  /** Opens the booking sheet (pick a time with the garage) for an accepted quote. */
  onPickTime: (jobId: string) => void;
  onViewActivity: () => void;
  /** The top bar folds away while the sheet is fully open (and returns when it comes back down). */
  onHeaderVisibilityChange?: (visible: boolean) => void;
}

/** Minimised sheet: a handle and one row of round photos. */
const PEEK_HEIGHT = 128;
/** The floating tab bar the sheet must clear. */
const NAV_HEIGHT = 72;
/** The room the pinned tab bar takes at the top of the Bids tab: the Received sheet stops below it. */
const TABS_BLOCK_H = 66;
/** A bid's price on its card: "රු. 12,500". */
const lkr = (n: number) => `රු. ${Math.round(n).toLocaleString()}`;
const ZERO = new Animated.Value(0);
const ONE = new Animated.Value(1);
/** 3,700 → "3.7k": a price short enough for a small badge. */
const shortMoney = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : String(n));

const BidsEmpty = EmptyPage;

/** The words for a first-time (or quiet) owner: the question first, then what they get. */
const ASK_TEXT = 'වාහනයේ අලුත්වැඩියාවක් තිබේද? ළඟම ගරාජවලින් මිල ගණන් ලබාගන්න.';

export const BidsScreen: React.FC<BidsScreenProps> = ({ tab, onTabChange, onRepublish, onNewBid, onPayFirst, onPickTime, onViewActivity, onHeaderVisibilityChange, onHeaderCollapse, minimizeRef, mapRef, closeMapRef, onMapChange }) => {
  // "Garages I have used": narrows the received bids to the garages the owner has finished a job with before.
  const isUsed = useUsedGarages();
  const [usedOnly, setUsedOnly] = useState(false);
  const [bidSort, setBidSort] = useState<BidSort>('price');
  const { jobs: allJobs, acceptBid, removeBid, removeJob, postJob } = useBids();
  const { workshops } = useWorkshops();
  const { findVehicle, activeVehicle, isInScope } = useVehicles();
  // The vehicle chip narrows what is listed (every vehicle unless one is picked).
  const jobs = allJobs.filter((j) => isInScope(j.vehicleId));
  const user = useUserLocation();
  const [now, setNow] = useState(Date.now());
  // A waiting or expired job the owner is about to delete (asked first).
  const [deleting, setDeleting] = useState<RepairJob | null>(null);
  // A bid the owner asked to remove: confirmed before it goes.
  const [deletingBid, setDeletingBid] = useState<{ job: RepairJob; bid: Bid } | null>(null);
  const [confirming, setConfirming] = useState<{ job: RepairJob; bid: Bid } | null>(null);
  const usedGarage = useUsedGarages();
  const priceOf = useBidPrice();
  // The garage's offer this owner gets on a bid, applied when they accept it.
  const dealOf = (bid: Bid) => bidDeal(bid, garageProfileContent(garageForBid(bid)).offers, usedGarage(garageForBid(bid)));
  const standing = usePayStanding();
  const askAccept = (v: { job: RepairJob; bid: Bid }) => (standing.limited && standing.only !== v.bid.garageName ? onPayFirst() : setConfirming(v));
  // One garage's bid, opened by tapping or swiping it inside the job card.
  // Height of the tab (the map and the sheet's expanded height).
  const [area, setArea] = useState(0);
  // The measured height of the Bids header band (title row, tabs, chips): the sheet stops under it.
  const [headH, setHeadH] = useState(0);
  // The status bar above this screen: with the header's height it is where the popups must stop.
  const insets = useSafeAreaInsets();
  // The height of the header's title row (it folds away as the list scrolls).
  const [titleH, setTitleH] = useState(0);
  // The sort chips fold away with the band, so the sheet rises by their height too.
  const [chipsH, setChipsH] = useState(0);
  // The tab's height with the page header showing: the sheet is sized from this, so folding the header (which makes the tab taller) does not re-size it; its top edge rides up with the header through `boost` instead.
  const [stableArea, setStableArea] = useState(0);
  const [boost, setBoost] = useState<Animated.AnimatedNode | null>(null);
  const hiddenVal = useRef(0);
  // True only once the sheet has really reached the top: the header's blue is not pulled down over the map while it rises; the sheet's own bar turns blue on arrival.
  const [atTop, setAtTop] = useState(false);
  const atTopRef = useRef(false);
  const arrivedAt = useRef(0);
  const [sheetH, setSheetH] = useState<Animated.Value | null>(null);
  // How close to the top the sheet is (0 = low, 1 = open): the heading, the tabs and the map controls fade with the sheet's height instead of popping when it settles.
  const topFull = Math.max((stableArea || area) - NAV_HEIGHT - headH, PEEK_HEIGHT + 120);
  const topFullRef = useRef(0);
  topFullRef.current = topFull;
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const topP = sheetH ? sheetH.interpolate({ inputRange: [topFull - 140, topFull], outputRange: [0, 1], extrapolate: 'clamp' }) : ZERO;
  const mapP = sheetH ? sheetH.interpolate({ inputRange: [topFull - 130, topFull - 60], outputRange: [1, 0], extrapolate: 'clamp' }) : ONE;
  const [sheetState, setSheetState] = useState<'peek' | 'collapsed' | 'expanded'>('collapsed');
  // The map keeps the height the tab has with the top band showing (the smallest it ever measures) and stays anchored to the
  // bottom: when the band folds away and the tab grows upward, the map does not move or re-centre; only the sheet rises over it.
  const [mapArea, setMapArea] = useState(0);
  // An old job the owner wants to put out again: its summary opens first (post it as it was, or edit it), not an empty form.
  const [repub, setRepub] = useState<RepairJob | null>(null);
  const [bidView, setBidView] = useState<{ job: RepairJob; bid: Bid } | null>(null);
  // The bid whose pin on the map was touched: shown as a small record card over the map.
  const [pinBid, setPinBid] = useState<{ job: RepairJob; bid: Bid } | null>(null);
  // The garage's card on the map closes as soon as the sheet is pulled up over it.
  const pinOpenH = useRef<number | null>(null);
  const lastSheetH = useRef(0);
  useEffect(() => {
    if (!sheetH) return;
    const id = sheetH.addListener(({ value }) => {
      lastSheetH.current = value;
      const top = value >= topFullRef.current - 3 && tabRef.current === 'received';
      if (top !== atTopRef.current) {
        atTopRef.current = top;
        if (top) arrivedAt.current = Date.now();
        setAtTop(top);
      }
      if (pinOpenH.current !== null && value > pinOpenH.current + 8) {
        pinOpenH.current = null;
        setPinBid(null);
      }
    });
    return () => sheetH.removeListener(id);
  }, [sheetH]);
  useEffect(() => {
    pinOpenH.current = pinBid ? lastSheetH.current : null;
  }, [pinBid]);
  // Swipe (or tap the header of) a job card for everything about it.
  const [detailId, setDetailId] = useState<string | null>(null);
  const pressStart = useRef({ x: 0, y: 0 });
  // The chat icon sits under the pinned tab bar once the title band has folded away.
  const tabBarH = useRef(0);
  // The pinned part at the top is the chip row ("＋ නව ලංසුවක්") and the tab bar under it: the icon drops below both.
  const headRowH = useRef(0);
  // The "＋ නව ලංසුවක්" chip hides as the sheet scrolls up and comes back on a small drag down. Its row (which also holds the minimise button
  // while the sheet is open to the top) keeps its height then; with the sheet lower the empty row folds away.
  const chipAnim = useRef(new Animated.Value(1)).current;
  const rowAnim = useRef(new Animated.Value(1)).current;
  const [chipShown, setChipShown] = useState(true);
  const rowShown = useRef(true);
  const lastScrollY = useRef(0);
  const syncDock = () => chatDockOffset.setValue((rowShown.current ? headRowH.current : 0) + tabBarH.current + 16);
  const applyChip = (show: boolean, expanded: boolean) => {
    setChipShown(show);
    rowShown.current = show || expanded;
    Animated.timing(chipAnim, { toValue: show ? 1 : 0, duration: 180, useNativeDriver: false }).start();
    Animated.timing(rowAnim, { toValue: rowShown.current ? 1 : 0, duration: 180, useNativeDriver: false }).start();
    // The chat icon goes with the chip: hidden as the page scrolls up, back on a drag down.
    Animated.timing(chatHide, { toValue: show ? 0 : 1, duration: 180, useNativeDriver: false }).start();
    syncDock();
  };
  useEffect(() => {
    syncDock();
    return () => {
      chatDockOffset.setValue(0);
      chatHide.setValue(0);
    };
  }, []);
  const detailJob = jobs.find((j) => j.id === detailId) ?? null;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Each job has its own two icons: its bids as rows, and its bids on the map (as on an OnMart request). The map shows only the job it was opened from.
  const [rowJobs, setRowJobs] = useState<string[]>([]);
  const [mapJob, setMapJob] = useState<string | null>(null);
  // A booked job has moved to Activity: what is listed here still needs deciding or arranging.
  const received = jobs.filter((j) => j.bids.length > 0 && !isHandedOver(j));
  const pending = jobs.filter((j) => j.bids.length === 0 && !isExpired(j, now));
  const expired = jobs.filter((j) => isExpired(j, now));
  const mapBids = received.filter((j) => !j.acceptedBidId && (!mapJob || j.id === mapJob)).flatMap((j) => j.bids.map((b) => ({ job: j, bid: b, lowest: b.id === lowestBidId(j.bids, priceOf) })));
  // On the map the sort chips choose which pin is picked out: the first bid in that order (the cheapest, the best rated, the nearest…).
  const topPinId = sortBids(mapBids.map((m) => m.bid), bidSort, priceOf)[0]?.id;

  // The other tabs (waiting, expired) keep the header as it is before the Received sheet is raised: whole, with its heading and ONCHAT.
  useEffect(() => {
    if (tab !== 'received') {
      headerHidden.current = false;
      hiddenAnim.setValue(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  // The header folds away only while the sheet is open to the top, and its height follows the sheet's own height: dragging the sheet down brings the header back in step with it, as one movement.
  useEffect(() => {
    if (!sheetH) return;
    // Measured against the area with the header showing, so folding the header (which makes the area taller) does not move the target.
    const baseFull = Math.max((stableArea || baseArea.current) - NAV_HEIGHT - headH, PEEK_HEIGHT + 120);
    // A small drag of the sheet down (about 24 px) brings the top band back in full.
    // The band folds in step with the list's own scroll (listFold), not on a switch: it comes back as the list scrolls back.
    const collapse = listFold;
    onHeaderCollapse?.(collapse);
    setBoost(Animated.multiply(collapse, (titleH || 42) + 34 + chipsH));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetH, tab, stableArea, titleH, chipsH]);


  const lastListY = useRef(0);
  const headerHidden = useRef(false);
  const lastToggle = useRef(0);
  // 0 / 1: the list has been scrolled on, so the header is folded (while the sheet is up).
  const hiddenAnim = useRef(new Animated.Value(0)).current;
  // 0 to 1 as the list is scrolled up inside the open sheet: the top band folds away with it, step by step.
  const listFold = useRef(new Animated.Value(0)).current;
  // The title row of the header folds away as the list scrolls (as Activity's does); its measured height drives the fold and the sheet's boost.
  const foldVal = useRef(0);
  useEffect(() => {
    const id = listFold.addListener(({ value }) => {
      foldVal.current = value;
    });
    return () => listFold.removeListener(id);
  }, [listFold]);
  // A garage's profile pops up under the "Your Bids" title: if the list has been scrolled and the title has folded away, it comes back first.
  useEffect(() => {
    if (bidView) Animated.timing(listFold, { toValue: 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [bidView, listFold]);
  const localMin = useRef<() => void>(() => {});
  // The map opens full screen from the header's map icon; the same icon closes it again.
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    if (!mapOpen) setMapJob(null);
  }, [mapOpen]);
  if (mapRef) mapRef.current = () => setMapOpen(true);
  if (closeMapRef) closeMapRef.current = () => setMapOpen(false);
  useEffect(() => {
    onMapChange?.(mapOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapOpen]);
  const baseArea = useRef(0);
  const stableAreaRef = useRef(0);
  useEffect(() => {
    const id = hiddenAnim.addListener(({ value }) => {
      hiddenVal.current = value;
    });
    return () => hiddenAnim.removeListener(id);
  }, [hiddenAnim]);

  const tabs: { id: BidsTab; label: string; icon: React.ComponentType<{ active: boolean; size?: number; color?: string }>; count: number }[] = [
    { id: 'received', label: 'Received', icon: ClipboardLineIcon, count: received.length },
    { id: 'pending', label: 'Pending', icon: ScheduleLineIcon, count: pending.length },
    { id: 'expired', label: 'Expired', icon: ReceiptLineIcon, count: expired.length },
  ];

  /** The details link sits in the card's bottom right corner. */
  /** The details link at the end of a card; with `onDelete` a delete link stands in front of it. */
  const detailsCorner = (job: RepairJob) => (
    <View style={styles.detailsCorner}>
      <Pressable onPress={() => setDetailId(job.id)} hitSlop={8} accessibilityLabel="Job details">
        <Text style={styles.detailsLink}>විස්තර ›</Text>
      </Pressable>
    </View>
  );
  const jobHeader = (job: RepairJob, badge: React.ReactNode, icons?: React.ReactNode) => {
    const cat = SERVICE_CATEGORIES.find((c) => c.id === job.categoryId);
    const vehicle = findVehicle(job.vehicleId);
    const media = [job.photos?.length && `📷 ${job.photos.length}`, job.voiceNotes?.length && `🎙️ ${job.voiceNotes.length}`].filter(Boolean).join('  ');
    return (
      <View style={styles.jobHeadRow}>
      <Pressable
        style={[styles.jobHead, styles.flex1]}
        onPressIn={(e) => (pressStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })}
        // A tap opens the job; a drag that merely ends inside the header (a swipe) does not.
        onPress={(e) => {
          const moved = Math.hypot(e.nativeEvent.pageX - pressStart.current.x, e.nativeEvent.pageY - pressStart.current.y);
          if (moved < 12) setDetailId(job.id);
        }}
        accessibilityLabel={`${cat?.name ?? 'Job'} details`}
      >
        <CategoryPhoto categoryId={job.categoryId} size={50} />
        <View style={styles.flex1}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {cat?.name ?? 'Service'}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {vehicle ? vehicle.name : ''}
            {media ? `${vehicle ? '  ·  ' : ''}${media}` : ''}
          </Text>
          {vehicle && <LkPlate plate={vehicle.registrationNo || vehicle.plate} small />}
        </View>
        {badge}
      </Pressable>
      {icons}
      </View>
    );
  };

  /** The summary of a job being put out again: what was posted, then "post again" as it was or "edit first". */
  const renderRepublish = () => {
    const job = repub;
    const vehicle = job ? findVehicle(job.vehicleId) : undefined;
    const rows: [string, string][] = job
      ? [
          ['🛠️ සේවාව', SERVICE_CATEGORIES.find((c) => c.id === job.categoryId)?.name ?? 'Service'],
          ['🚗 වාහනය', vehicle ? `${vehicle.name} · ${vehicle.plate}` : '—'],
          ['🔩 කොටස්', sparePartLabel(job.sparePart)],
          ['📍 ස්ථානය', job.doorstep ? `ගරාජය ඔබ ළඟට එයි · ${job.address}` : job.address],
          ['⏱️ ලංසු කාලය', `පැය ${job.biddingHours}`],
        ]
      : [];
    return (
      <Sheet
        visible={!!job}
        topInset={headH + insets.top}
        title="නැවත පළ කරන්න"
        subtitle="ඔබ පළ කළ ලංසු ඉල්ලීමේ සාරාංශය"
        onClose={() => setRepub(null)}
        footer={
          job ? (
            <View style={styles.repubBtns}>
              <ActionButton
                label="නැවත පළ කරන්න"
                icon="🔁"
                variant="sos"
                onPress={() => {
                  const { id, submittedAt, bids, acceptedBidId, ...rest } = job;
                  setRepub(null);
                  postJob({ ...rest, replacesJobId: id });
                }}
              />
              <ActionButton
                label="සංස්කරණය කර පළ කරන්න"
                icon="📝"
                variant="ghost"
                onPress={() => {
                  const j = job;
                  setRepub(null);
                  onRepublish(draftFor(j));
                }}
              />
            </View>
          ) : undefined
        }
      >
        {job && (
          <>
            <View style={styles.repubCard}>
              {rows.map(([k, v]) => (
                <View key={k} style={styles.repubRow}>
                  <Text style={styles.repubKey}>{k}</Text>
                  <Text style={styles.repubVal}>{v}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.repubDesc}>{job.description}</Text>
            <Text style={styles.repubSection}>ඡායාරූප {job.photos?.length ? `(${job.photos.length})` : ''}</Text>
            <PhotoStrip photos={job.photos ?? []} height={110} emptyText="ඡායාරූප එවා නැත" />
            <Text style={styles.repubSection}>හඬ සටහන් {job.voiceNotes?.length ? `(${job.voiceNotes.length})` : ''}</Text>
            {job.voiceNotes?.length ? job.voiceNotes.map((n, i) => <VoiceNotePlayer key={n.id} note={n} index={i} />) : <Text style={styles.repubDesc}>හඬ සටහන් එවා නැත</Text>}
          </>
        )}
      </Sheet>
    );
  };

  const draftFor = (job: RepairJob): JobDraft => ({
    categoryId: job.categoryId,
    description: job.description,
    vehicleId: job.vehicleId,
    replacesJobId: job.id,
  });

  const removeBidAndPin = (jobId: string, bidId: string) => {
    if (pinBid?.bid.id === bidId) setPinBid(null);
    removeBid(jobId, bidId);
  };

  const renderBidCard = (job: RepairJob, bid: Bid) => {
    const market = marketNote(job, bid);
    const isLowest = bid.id === lowestBidId(job.bids, priceOf);
    const isAccepted = job.acceptedBidId === bid.id;
    const garage = garageForBid(bid);
    // The one price shown is what this owner pays: after accepting, the offer it was accepted with; before, the offer they would get.
    const offer = isAccepted ? job.booking?.offer : dealOf(bid);
    const off = offer?.amount ?? 0;
    const extraMonths = offer?.warrantyMonths ?? 0;
    return (
      <SwipeCard key={bid.id} style={[styles.bidCard, isLowest && !job.acceptedBidId && styles.bidCardLowest, isAccepted && styles.bidCardAccepted]} onOpen={() => setBidView({ job, bid })}>
        {/* Laid out like a Facebook post: who (photo, name, when) with a "more" menu, the content, a counts line, a rule, then the equal action buttons. */}
        <View style={styles.fbHead}>
          <Image source={GARAGE_COVERS[garage.id]} style={styles.bidAvatar} accessibilityLabel={`${bid.garageName} photo`} />
          <View style={styles.flex1}>
            {/* Like a profile name on a post: bold, with the level as a small badge after it (where a page shows its tick). */}
            <View style={styles.fbNameRow}>
            <ProfileName garage={bid.garageName} onPress={() => setBidView({ job, bid })}  style={[styles.fbName, styles.fbNameText]} numberOfLines={1}>
              {bid.garageName}
              {bid.level ? <Text style={styles.fbBadge}>{` ${LEVELS.find((l) => l.id === bid.level)?.icon}`}</Text> : null}
            </ProfileName>
            {/* The New / returning tag stands right after the name. */}
            <GarageHistoryTag garage={garage} part="tag" />
            </View>
            <Text style={styles.fbRating} numberOfLines={1}>
              <Text style={styles.fbStars}>{'★'.repeat(Math.round(bid.rating))}{'☆'.repeat(5 - Math.round(bid.rating))}</Text> {bid.rating.toFixed(1)} ({bid.reviews})
            </Text>
          </View>
        </View>
        <Text style={styles.fbSubLine} numberOfLines={1}>
          📍 {bid.distanceKm} km · {ago(now - bid.submittedAt)}{isLowest && !job.acceptedBidId ? ' · 💰 අඩුම ලංසුව' : ''}
        </Text>
        <Pressable style={styles.fbContent} onPress={() => setBidView({ job, bid })} accessibilityLabel={`${bid.garageName} bid details`}>
          {/* Everything about the money in one box: the price, why it is lower, and how it compares. */}
          <View style={styles.sumBox} accessibilityLabel="Price with the travel fee">
            {bid.travelFee ? (
              <BidSum work={bidWork(bid)} travel={bid.travelFee} off={off} offName={offer?.title} total={bid.price - off} />
            ) : (
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>මුළු ගාස්තුව</Text>
                <View style={styles.fbPriceRow}>
                  {!!off && <Text style={styles.priceWas}>{lkr(bid.price)}</Text>}
                  <MoneyText icon style={styles.fbPrice}>{lkr(bid.price - off)}</MoneyText>
                </View>
              </View>
            )}
            {/* The two reasons about the price sit close together; a receipt already names the offer on its discount line. */}
            <View style={styles.priceNotes}>
              {!!off && !bid.travelFee && <Text style={styles.priceNote}>🎁 {offer!.title}</Text>}
              {!!market && <Text style={[styles.marketNote, market.cheaper ? styles.marketCheaper : styles.marketDearer]}>{market.text}</Text>}
            </View>
          </View>
          <Text style={styles.fbText}>
            🛡️ මාස {bid.warrantyMonths + extraMonths} වගකීම{extraMonths ? ` (🎁 +${extraMonths})` : ''} · ⏱️ පැය {bid.estHours}
          </Text>
          <GarageHistoryTag garage={garage} part="line" />
        </Pressable>
        <View style={styles.fbActions}>
          <Pressable style={styles.fbLink} onPress={() => setBidView({ job, bid })} accessibilityLabel="Open bid details">
            <Text style={styles.fbLinkText}>විස්තර ›</Text>
          </Pressable>
          <Pressable style={styles.fbLink} onPress={() => Linking.openURL(directionsUrl(bid.coords, user.coords))} accessibilityLabel="Directions to the garage">
            <Text style={styles.fbLinkText}>🗺️ දිශාවන්</Text>
          </Pressable>
          {isAccepted ? (
            job.booking && job.booking.status !== 'confirmed' ? (
              <Pressable style={[styles.fbAction, styles.fbActionAccept, styles.fbActionWide]} onPress={() => onPickTime(job.id)} accessibilityRole="button" accessibilityLabel="Pick a time with the garage">
                <Text style={[styles.fbActionText, styles.fbActionPrimary]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{job.booking.status === 'choosing' ? '📅 වේලාව තෝරන්න' : job.booking.status === 'proposed' ? '🕘 යෝජිත වේලාව' : '⏳ පිළිතුරු බලාපොරොත්තුවෙන්'}</Text>
              </Pressable>
            ) : (
              <View style={[styles.fbAction, styles.fbActionDone]}>
                <Text style={[styles.fbActionText, { color: '#713f12' }]}>✓ තහවුරුයි</Text>
              </View>
            )
          ) : (
            <Pressable style={[styles.fbAction, styles.fbActionAccept, isLowest && styles.fbActionLowest]} onPress={() => askAccept({ job, bid })} accessibilityLabel={`Accept the bid of ${bid.garageName}`}>
              <Text style={[styles.fbActionText, styles.fbActionPrimary, isLowest && styles.fbActionLowestText]}>✓ පිළිගන්න</Text>
            </Pressable>
          )}
        </View>
      </SwipeCard>
    );
  };

  /** A bid in one row: the garage, how it rates and how far it is, the price, and the button to accept it. */
  const renderBidRow = (job: RepairJob, bid: Bid) => {
    const isLowest = bid.id === lowestBidId(job.bids, priceOf);
    const isAccepted = job.acceptedBidId === bid.id;
    return (
      <Pressable key={bid.id} style={[styles.bidRow, isLowest && !job.acceptedBidId && styles.bidRowLowest, isAccepted && styles.bidRowAccepted]} onPress={() => setBidView({ job, bid })} accessibilityLabel={`${bid.garageName} bid`}>
        <View style={styles.flex1}>
          <Text style={styles.bidRowName} numberOfLines={2}>
            {bid.level ? `${LEVELS.find((l) => l.id === bid.level)?.icon} ` : ''}
            {bid.garageName}
          </Text>
          <Text style={styles.bidRowSub} numberOfLines={1}>
            ★ {bid.rating.toFixed(1)} ({bid.reviews}) · {bid.distanceKm} km{isLowest && !job.acceptedBidId ? ' · 💰 අඩුම' : ''}
          </Text>
        </View>
        {isAccepted ? (
          <View style={styles.bidRowEnd}>
            <MoneyText icon style={styles.bidRowPrice}>{money(priceOf(bid, job))}</MoneyText>
            <Text style={styles.bidRowDone}>✓</Text>
          </View>
        ) : (
          <Pressable style={[styles.bidRowPriceBtn, isLowest && styles.bidRowAcceptLowest]} onPress={() => askAccept({ job, bid })} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Accept the bid of ${bid.garageName} for ${money(bid.price)}`}>
            <Text style={styles.bidRowPriceBtnText}>{money(priceOf(bid, job))}</Text>
          </Pressable>
        )}
      </Pressable>
    );
  };

  // The three tabs (received / waiting / expired): over the map while the sheet is low, in the sheet once it is open to the top.
  // The same tab pills as the Activity page (the shared SegmentTabs): the label and the count on each.
  const tabIcon: Record<BidsTab, 'inbox' | 'clock' | 'x'> = { received: 'inbox', pending: 'clock', expired: 'x' };
  const renderTabs = () => (
    <SegmentTabs
      pills
      equal
      radius={12}
      items={tabs.map((t) => ({ id: t.id, label: t.label, count: t.count }))}
      value={tab}
      onChange={onTabChange}
    />
  );

  // Open to the top, the sheet's header (Free Quote row, tab bar, filter chips) sits on the same blue as the app header above it.
  const onBlueBand = tab === 'received' && atTop;
  const renderMapButton = (api: SheetApi) => {
    return (
      <View style={[styles.mapRow, styles.mapRowWide]}>
      </View>
    );
  };
  // Under the tabs, pinned while the list scrolls: the used-garages filter (received bids).
  const renderTools = () =>
    tab === 'received' && received.some((j) => j.bids.length > 0) ? (
      <View style={[styles.receivedTools, onBlueBand && { marginTop: 10 }]}>
        {received.some((j) => j.bids.some((b) => isUsed(garageForBid(b)))) && (
        <Pressable style={[styles.usedChip, usedOnly && styles.usedChipOn]} onPress={() => setUsedOnly((v) => !v)} accessibilityRole="button" accessibilityState={{ selected: usedOnly }} accessibilityLabel="Only garages I have used">
          <Text style={[styles.usedChipText, usedOnly && styles.usedChipTextOn]}>↻ Only garages I have used</Text>
        </Pressable>
        )}
      </View>
    ) : null;

  const renderReceived = () => (
    <>
      {received.length === 0 ? (
        pending.length > 0 ? (
          // A job is already waiting: no second request is asked for, only the way to see it.
          <BidsEmpty icon="📥" title="තවම ලංසු ලැබී නැත" text="ඔබේ රැකියාවට තවම ලංසු නැත. ගරාජවලින් ලංසු එනතෙක් රැඳී සිටින්න." link={{ label: 'Pending බලන්න ›', onPress: () => onTabChange('pending') }} />
        ) : (
          <BidsEmpty icon="📥" title="තවම ලංසු ලැබී නැත" text={ASK_TEXT} post={onNewBid} postLabel="Ongarage Quotes ඉල්ලන්න" />
        )
      ) : (
        received.map((job, jIdx) => {
          const shown = (job.acceptedBidId ? job.bids.filter((b) => b.id === job.acceptedBidId) : sortBids(job.bids, bidSort, priceOf)).filter((b) => !usedOnly || isUsed(garageForBid(b)));
          return (
            <View key={job.id} style={[styles.card, styles.jobBox, jIdx > 0 && styles.jobSep]}>
              {jobHeader(
                job,
                job.acceptedBidId ? (
                  <View style={[styles.badge, styles.badgeSuccess]}>
                    <Text style={[styles.badgeText, { color: workshops[job.id]?.progress.cancelled ? Colors.errorText : Colors.success }]}>
                      {workshops[job.id]?.progress.cancelled ? 'අවලංගු කළා' : bookingStatusText(job.booking) ?? 'වෙන් කළා'}
                    </Text>
                  </View>
                ) : null,
                !job.acceptedBidId && job.bids.length > 0 ? (
                  <OfferViewButtons
                    rows={rowJobs.includes(job.id)}
                    onToggleRows={() => setRowJobs((ids) => (ids.includes(job.id) ? ids.filter((x) => x !== job.id) : [...ids, job.id]))}
                    onOpenMap={() => {
                      setMapJob(job.id);
                      setMapOpen(true);
                    }}
                  />
                ) : undefined
              )}
              {!job.acceptedBidId && now < biddingEndsAt(job) && (
                <>
                  <View style={[styles.countChip, biddingEndsAt(job) - now < 3600000 && styles.countChipUrgent]} accessibilityLabel="Time left for bids">
                    <Text style={[styles.countChipText, biddingEndsAt(job) - now < 3600000 && styles.countChipTextUrgent]}>⏱️ {remaining(biddingEndsAt(job) - now)} ඉතිරියි</Text>
                  </View>
                  {/* A thin line closes the countdown off from the bids below it. */}
                  <View style={styles.countRule} />
                </>
              )}
              {!job.acceptedBidId && job.bids.length > 0 && (
                <Text style={styles.bidsCountLabel} accessibilityRole="header">{`ලංසු ${job.bids.length} ක් ලැබී ඇත · තෝරන්න`}</Text>
              )}
              {rowJobs.includes(job.id) ? <View style={styles.bidRows}>{shown.map((bid) => renderBidRow(job, bid))}</View> : shown.map((bid) => renderBidCard(job, bid))}
              {job.acceptedBidId && job.bids.length > 1 && (
                <Text style={styles.hint}>අනෙකුත් ලංසු {job.bids.length - 1}ක් වසා දමන ලදී.</Text>
              )}
              {detailsCorner(job)}
            </View>
          );
        })
      )}
    </>
  );

  const renderWaiting = (list: RepairJob[], kind: 'pending' | 'expired') =>
    list.length === 0 ? (
      kind === 'pending' ? (
        received.length > 0 ? (
          <BidsEmpty icon="⏱️" title="රැඳී සිටින රැකියා නැත" text="ඔබට ලැබුණු ලංසු Received හි ඇත." link={{ label: 'Received බලන්න ›', onPress: () => onTabChange('received') }} />
        ) : (
          <BidsEmpty icon="⏱️" title="රැඳී සිටින රැකියා නැත" text={ASK_TEXT} post={onNewBid} postLabel="Ongarage Quotes ඉල්ලන්න" />
        )
      ) : (
        <BidsEmpty icon="✅" title="කල් ඉකුත් වූ රැකියා නැත" text="ලංසු කාලය අවසන් වූ රැකියා නැවත පළ කිරීමට මෙහි පෙන්වනු ඇත." />
      )
    ) : (
      // Built as a Received job is: the job's header, the time chip, one line that says what next, then one card with the facts and the actions.
      list.map((job, jIdx) => {
        const isPending = kind === 'pending';
        const left = biddingEndsAt(job) - now;
        const urgent = !isPending || left < 3600000;
        const facts: [string, string][] = [
          ['පළ කළේ', ago(now - job.submittedAt)],
          ['කොටස්', sparePartLabel(job.sparePart)],
          ['ස්ථානය', job.doorstep ? `ගරාජය ඔබ ළඟට එයි · ${job.address}` : job.address],
          ['ලංසු කාලය', `පැය ${job.biddingHours}`],
        ];
        return (
          <View key={job.id} style={[styles.card, styles.jobBox, jIdx > 0 && styles.jobSep]}>
            {jobHeader(job, null)}
            <View style={[styles.countChip, urgent && styles.countChipUrgent]} accessibilityLabel={isPending ? 'Time left for bids' : 'Bidding time ended'}>
              <Text style={[styles.countChipText, urgent && styles.countChipTextUrgent]}>{isPending ? `⏱️ ${remaining(left)} ඉතිරියි` : '⚠️ කල් ඉකුත් විය'}</Text>
            </View>
            <View style={styles.countRule} />
            <Text style={styles.bidsCountLabel} accessibilityRole="header">{isPending ? 'තවම ලංසු නැත · ලංසු එනතෙක් රැඳී සිටින්න' : 'ලංසු කාලය අවසන් · නැවත පළ කරන්න'}</Text>
            <View style={styles.bidCard}>
              <Pressable style={[styles.fbContent, styles.waitContent]} onPress={() => setDetailId(job.id)} accessibilityLabel="Posted request details">
                <View style={[styles.sumBox, styles.waitBox]}>
                  {facts.map(([label, value]) => (
                    <View key={label} style={styles.waitFact}>
                      <Text style={styles.priceLabel}>{label}</Text>
                      <Text style={styles.waitValue} numberOfLines={2}>{value}</Text>
                    </View>
                  ))}
                </View>
              </Pressable>
              <View style={styles.fbActions}>
                <Pressable style={styles.fbLink} onPress={() => setDetailId(job.id)} accessibilityLabel="Job details">
                  <Text style={styles.fbLinkText}>විස්තර ›</Text>
                </Pressable>
                <Pressable style={styles.fbLink} onPress={() => setDeleting(job)} accessibilityLabel="Delete this job">
                  <Text style={[styles.fbLinkText, styles.waitDelete]}>🗑️ මකන්න</Text>
                </Pressable>
                <Pressable style={[styles.fbAction, styles.fbActionAccept, styles.waitAction]} onPress={() => setRepub(job)} accessibilityRole="button" accessibilityLabel={isPending ? 'සාරාංශය බලන්න / සංස්කරණය' : 'නැවත පළ කරන්න'}>
                  <Text style={[styles.fbActionText, styles.fbActionPrimary]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{isPending ? '📝 සංස්කරණය' : '🔁 නැවත පළ කරන්න'}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        );
      })
    );

  // Every received bid (not yet booked) as a small photo: what the minimised sheet shows.
  const allBids = received.filter((j) => !j.acceptedBidId).flatMap((j) => [...j.bids].sort((x, y) => priceOf(x) - priceOf(y)).map((bid) => ({ job: j, bid })));
  const farthest = mapBids.length ? Math.max(...mapBids.map(({ bid }) => bid.distanceKm)) : 3;
  const mapZoom = zoomToFit(farthest * 2.6, user.coords.latitude, Math.max(120, mapArea * 0.4));
  // Centre the map so the owner's dot sits in the part the sheet leaves free.
  const mapCenter = (() => {
    if (!mapArea) return user.coords;
    const zoom = mapZoom;
    const metersPerPx = (156543.03 * Math.cos((user.coords.latitude * Math.PI) / 180)) / 2 ** zoom;
    return { latitude: user.coords.latitude - (mapArea * 0.22 * metersPerPx) / 111320, longitude: user.coords.longitude };
  })();

  // The opened map has no sheet over it: it is framed round the owner and every pin together, with room left for the header at the top and a pin's card below.
  const openFrame = (() => {
    const points = [user.coords, ...mapBids.map((m) => m.bid.coords)];
    const lats = points.map((c) => c.latitude);
    const lngs = points.map((c) => c.longitude);
    const center = { latitude: (Math.max(...lats) + Math.min(...lats)) / 2, longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2 };
    const spanKm = Math.max((Math.max(...lats) - Math.min(...lats)) * 111, (Math.max(...lngs) - Math.min(...lngs)) * 111 * Math.cos((center.latitude * Math.PI) / 180), 2);
    return { center, zoom: zoomToFit(spanKm * 1.35, center.latitude, Math.max(220, Math.min(340, mapArea - 240))) };
  })();

  return (
    <View style={styles.container} onLayout={(e) => {
        const h = Math.round(e.nativeEvent.layout.height);
        // While the header is folded or folding, the tab is taller by its height: that is not a new size, and re-drawing this whole screen on every frame of the fold is what made it stutter.
        if (hiddenVal.current > 0) return;
        setArea(h);
        if (hiddenVal.current === 0 || stableAreaRef.current === 0) {
          stableAreaRef.current = h;
          setStableArea(h);
        }
        if (!headerHidden.current || baseArea.current === 0) baseArea.current = h;
        // No title bar folds away on this tab any more, so the map is always exactly as tall as the tab.
        setMapArea(h);
      }}
    >
      {/* The map, full screen, from the map icon: the sheet is covered, the header with its close mark stays. */}
      {tab === 'received' && mapOpen && (
        <View style={styles.mapFullLayer}>
          <GoogleMap
            style={styles.fullMap}
            center={openFrame.center}
            zoom={openFrame.zoom}
        renderOverlay={(project) => (
          <>
            {mapBids.map(({ job, bid, lowest }) => {
              const p = project(bid.coords);
              return p ? (
                <View key={bid.id} style={[styles.pinAnchor, { left: p.x, top: p.y }]} pointerEvents="box-none">
                  <Pressable
                    style={[styles.pricePin, lowest && styles.pricePinLowest, !lowest && !marketNote(job, bid).cheaper && styles.pricePinDear, (pinBid?.bid.id === bid.id || (!pinBid && bid.id === topPinId)) && styles.pricePinOn]}
                    onPress={() => setPinBid({ job, bid })}
                    accessibilityLabel={`Bid pin ${bid.garageName}`}
                    hitSlop={8}
                  >
                    <Text style={styles.pricePinText}>{money(priceOf(bid))}</Text>
                  </Pressable>
                </View>
              ) : null;
            })}
            {(() => {
              const me = project(user.coords);
              return me ? <View style={[styles.meDot, { left: me.x, top: me.y }]} pointerEvents="none" /> : null;
            })()}
          </>
        )}
          />
        </View>
      )}

      {/* Over the map, as on the SOS map: a round close button and a pill, then the sort chips on one sliding row. The blue band steps aside, so the map fills the page. */}
      {tab === 'received' && mapOpen && (
        <View style={styles.mapTop} pointerEvents="box-none">
          <View style={styles.mapTopRow} pointerEvents="box-none">
            <Pressable style={styles.mapRound} onPress={() => { setPinBid(null); setMapOpen(false); }} accessibilityRole="button" accessibilityLabel="Close the map">
              <Icon name="x" size={18} color={Colors.textMain} />
            </Pressable>
            <View style={styles.mapPill}>
              <Text style={styles.mapPillTitle} numberOfLines={1} accessibilityRole="header">Your Bids</Text>
              <View style={styles.mapPillCount}>
                <Text style={styles.mapPillCountText}>ලංසු {mapBids.length} ක්</Text>
              </View>
            </View>
          </View>
          {mapBids.length > 0 && (
            <View style={styles.mapChips}>
              <FilterChips
                items={SORTS.map((x) => ({ id: x.id, label: x.label, tone: 'blue' as const, icon: (on: boolean, color?: string) => <SortChipIcon id={x.id} on={on} color={color} /> }))}
                pill
                scroll
                value={bidSort}
                onChange={(id) => {
                  if (!id) return;
                  setPinBid(null);
                  setBidSort(id as typeof bidSort);
                }}
              />
            </View>
          )}
        </View>
      )}

      {/* The tab bar floats over the bottom 72px and its top corners are round: this strip, in the sheet's colour, fills what shows behind those corners. */}
      <View style={styles.navBackfill} pointerEvents="none" />

      {/* The Bids header, the same as Activity's: the title row (with the list and map icons), the tabs and the sort chips, on one blue band. */}
      {!(tab === 'received' && mapOpen) && (
        <Animated.View
          style={styles.bidsHeader}
          onLayout={(e) => {
            // Folding changes the band's height every frame: only an unfolded band is a new size for the sheet.
            if (foldVal.current > 0.001) return;
            setHeadH(Math.round(e.nativeEvent.layout.height));
          }}
        >
          <Animated.View style={[styles.bidsBlue, { paddingTop: listFold.interpolate({ inputRange: [0, 1], outputRange: [TOP_GAP, 12] }) }]}>
          <Animated.View style={{ overflow: 'hidden', opacity: listFold.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: titleH ? listFold.interpolate({ inputRange: [0, 1], outputRange: [titleH, 0] }) : undefined }}>
          <View style={styles.bidsTitleRow} onLayout={(e) => setTitleH(Math.round(e.nativeEvent.layout.height))}>
            <Text style={styles.bidsTitle} numberOfLines={1} accessibilityRole="header">Your Bids</Text>
            <VehicleChip onBlue />
          </View>
          </Animated.View>
          <View style={styles.bidsNav}>
            {renderTabs()}
          </View>
          </Animated.View>
          {/* The sort chips sit on the page under the blue band, as pills, pinned with it (as on Activity). */}
          {tab === 'received' && received.some((j) => j.bids.length > 0) && (
            <FoldingChips progress={listFold} onHeight={setChipsH}>
              <FilterChips
                items={SORTS.map((x) => ({ id: x.id, label: x.label, tone: 'blue' as const, icon: (on: boolean, color?: string) => <SortChipIcon id={x.id} on={on} color={color} /> }))}
                pill
                scroll
                value={bidSort}
                onChange={(id) => id && setBidSort(id as typeof bidSort)}
              />
              {renderTools()}
            </FoldingChips>
          )}
          <PinnedEdge progress={listFold} />
        </Animated.View>
      )}

      {/* The header's blue carries on behind the tabs and ends in round corners (as on Activity), so the tab bar overlaps it. */}
      {tab !== 'received' && <Animated.View pointerEvents="none" style={[styles.floatBand, { opacity: mapP }]} />}



      {/* My location: a round button on the map that rides the sheet's top edge (right side), so it always sits just above the sheet; it reads the GPS again and shows the owner's dot. */}
      {sheetH && (
        <Animated.View style={[styles.myLocation, { bottom: Animated.add(sheetH, NAV_HEIGHT + 12), opacity: mapP }]} pointerEvents={sheetState === 'expanded' ? 'none' : 'box-none'}>
        <Pressable
          style={styles.myLocationBtn}
          onPress={() => {
            setPinBid(null);
            user.refresh().catch(() => {});
          }}
          accessibilityLabel="My location"
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#0e2a5c" strokeWidth={2} strokeLinecap="round">
            <Circle cx={12} cy={12} r={3.5} fill="#0e2a5c" />
            <Circle cx={12} cy={12} r={7.5} />
            <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </Svg>
        </Pressable>
        </Animated.View>
      )}

      {pinBid && tab === 'received' && mapOpen && (
        <View style={[styles.pinCard, styles.pinCardOnMap]} accessibilityLabel="Bid record">
          <View style={styles.pinCardHead}>
            <View style={styles.flex1}>
              <Text style={styles.pinCardTitle} numberOfLines={1}>
                {pinBid.bid.level ? `${LEVELS.find((l) => l.id === pinBid.bid.level)?.icon} ` : ''}
                {pinBid.bid.garageName}
              </Text>
              <Text style={styles.pinCardSub} numberOfLines={1}>
                {SERVICE_CATEGORIES.find((c) => c.id === pinBid.job.categoryId)?.name ?? 'Service'} · {ago(now - pinBid.bid.submittedAt)}
              </Text>
            </View>
            <Pressable style={styles.pinCardClose} onPress={() => setPinBid(null)} accessibilityLabel="Close bid record" hitSlop={8}>
              <Text style={styles.pinCardCloseText}>✕</Text>
            </Pressable>
          </View>
          <View style={styles.pinCardRow}>
            <MoneyText icon style={styles.pinCardPrice}>{money(priceOf(pinBid.bid, pinBid.job))}</MoneyText>
            <Text style={styles.pinCardMeta}>
              ★ {pinBid.bid.rating.toFixed(1)} ({pinBid.bid.reviews}) · {pinBid.bid.distanceKm} km
            </Text>
          </View>
          <Text style={styles.pinCardMeta}>
            🛡️ මාස {pinBid.bid.warrantyMonths} වගකීම · ⏱️ පැය {pinBid.bid.estHours}{pinBid.bid.travelFee ? ` · 🚗 ගමන් ගාස්තුව ${money(pinBid.bid.travelFee)} ඇතුළුව` : ''}
          </Text>
          <View style={styles.pinCardBtns}>
            <Pressable
              style={styles.pinCardLink}
              onPress={() => {
                const v = pinBid;
                setPinBid(null);
                setBidView(v);
              }}
              accessibilityLabel="Open bid details"
            >
              <Text style={styles.pinCardLinkText}>විස්තර ›</Text>
            </Pressable>
            <Pressable style={styles.pinCardLink} onPress={() => Linking.openURL(directionsUrl(pinBid.bid.coords, user.coords))} accessibilityLabel="Directions to the garage">
              <Text style={styles.pinCardLinkText}>🗺️ දිශාවන්</Text>
            </Pressable>
            <Pressable
              style={styles.pinCardAccept}
              onPress={() => {
                const v = pinBid;
                setPinBid(null);
                askAccept(v);
              }}
              accessibilityLabel="Accept this bid"
            >
              <Text style={styles.pinCardAcceptText}>පිළිගන්න</Text>
            </Pressable>
          </View>
        </View>
      )}

      {area > 0 && (
        <ThreeStateSheet
          locked
          surface={pageBg()}
          onHeight={setSheetH}
          areaHeight={stableArea || area}
          boost={boost ?? undefined}
          canLower={() => !headerHidden.current && Date.now() - lastToggle.current > 500}
          peekHeight={PEEK_HEIGHT}
          bottomInset={NAV_HEIGHT}
          // Open to the top the Received sheet stops under the tab bar (which stays pinned where it is), not over it.
          expandedExtra={-headH}
          // The title bar at the top folds away while the sheet is opened to the top, and the chat icon drops below the tabs; both come back as it settles lower.
          onStateChange={(st) => {
            setSheetState(st);
            if (st !== 'expanded') {
              headerHidden.current = false;
              // Reset once the sheet has settled low, so lowering it keeps the header in step with it.
              setTimeout(() => hiddenAnim.setValue(0), 700);
            }
            onHeaderVisibilityChange?.(st !== 'expanded' || tab !== 'received');
            lastScrollY.current = 0;
            applyChip(true, st === 'expanded');
            if (st !== 'expanded') headRowH.current = 0;
            syncDock();
          }}
          peek={(api) => (
            <View style={styles.peek}>
              <View style={styles.peekHead}>
                <Text style={styles.peekTitle}>
                  {allBids.length ? `ලැබුණු ලංසු ${allBids.length}` : 'තවම ලංසු ලැබී නැත'}
                </Text>
                <Pressable style={styles.pullUp} onPress={api.collapse} accessibilityLabel="Pull the sheet up">
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0e2a5c" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="6 15 12 9 18 15" />
                  </Svg>
                </Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.peekRow}>
                {allBids.map(({ job, bid }) => (
                  <Pressable key={bid.id} style={styles.peekItem} onPress={() => setBidView({ job, bid })} accessibilityLabel={`Peek ${bid.garageName}`}>
                    <View style={[styles.peekRing, bid.id === lowestBidId(job.bids, priceOf) && styles.peekRingLowest]}>
                      <Image source={GARAGE_COVERS[garageForBid(bid).id]} style={styles.peekPhoto} />
                    </View>
                    <View style={styles.peekBadge}>
                      <Text style={styles.peekBadgeText}>{shortMoney(priceOf(bid))}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
        >
          {(api) => {
            if (minimizeRef) minimizeRef.current = api.minimize;
            localMin.current = api.minimize;
            return (
            <>
      <Animated.View
        style={[styles.tabBar, { paddingTop: topP.interpolate({ inputRange: [0, 1], outputRange: [2, 2] }) }]}
        onLayout={(e) => {
          tabBarH.current = Math.round(e.nativeEvent.layout.height);
          syncDock();
        }}
      >
        <Animated.View style={{ height: 0, opacity: topP, overflow: 'hidden' }} pointerEvents={sheetState === 'expanded' ? 'auto' : 'none'}>
          <View style={styles.titleRow}>
            <View style={styles.flex1} />
          </View>
        </Animated.View>
        <View style={styles.segRow}>
        {/* While the map is in view the free-quote tag and the two icons stand on the tab line; open to the top the bar starts with its "Bids" heading, the icons at its end. */}
        <Animated.View style={[styles.mapLayer, { opacity: mapP }]} pointerEvents={sheetState === 'expanded' ? 'none' : 'auto'}>
          {renderMapButton(api)}
        </Animated.View>
        </View>
      </Animated.View>

              <ScrollView
                ref={api.scrollRef}
                style={styles.flex1}
                // With nothing to list, the content fills the sheet so the message can stand in its middle.
                contentContainerStyle={[styles.body, { paddingTop: 2 }, (tab === 'received' ? received : tab === 'pending' ? pending : expired).length === 0 && styles.bodyEmpty]}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
                // Like Home: scrolling the sheet leaves the "＋ නව ලංසුවක්" chip and the tabs pinned at the top, and the chat icon docked right under them.
                onScroll={(e) => {
                  const y = e.nativeEvent.contentOffset.y;
                  api.onScroll(y);
                  listFold.setValue(sheetState === 'expanded' && tab === 'received' ? Math.min(1, Math.max(0, y / 180)) : 0);
                  if (sheetState === 'expanded' && tab === 'received') {
                    // Scrolling on folds the top header bar (Free Quote, ☰, ✕) away; the least scroll back brings it straight back, and the tab bar and filter chips stay pinned.
                    const dy = y - lastListY.current;
                    let hide = headerHidden.current;
                    // The list gets taller / shorter while the header folds, which can nudge the offset by itself: scrolls right after a change are not the owner's.
                    // A browser re-layout can report one impossible jump (a couple of hundred px and straight back): never the owner's scroll.
                    // The scroll that carries the sheet up to the top is not a scroll of the list: the header (Free Quote, ☰, ✕) stays until the owner scrolls the list again once the sheet has settled.
                    const settling = Date.now() - lastToggle.current < 450 || Math.abs(dy) > 200 || !atTopRef.current || Date.now() - arrivedAt.current < 800;
                    if (!settling) {
                      // Showing again takes a real scroll back (not a wheel's jitter): the header would otherwise flicker in and out.
                      if (y <= 8 || dy < -14) hide = false;
                      else if (dy > 6 && y > 24) hide = true;
                    }
                    if (hide !== headerHidden.current) {
                      lastToggle.current = Date.now();
                      headerHidden.current = hide;
                      Animated.timing(hiddenAnim, { toValue: hide ? 1 : 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
                    }
                  }
                  lastListY.current = y;
                }}
              >
                {tab === 'received' && renderReceived()}
                {tab === 'pending' && renderWaiting(pending, 'pending')}
                {tab === 'expired' && renderWaiting(expired, 'expired')}
              </ScrollView>
            </>
            );
          }}
        </ThreeStateSheet>
      )}

      <OwnerDetailView
        target={detailJob ? { kind: 'job', job: detailJob } : null}
        onClose={() => setDetailId(null)}
        onAcceptBid={(job, bid) => askAccept({ job, bid })}
        onRepublish={(job) => setRepub(job)}
      />
      {renderRepublish()}
      <GarageReviewsSheet
        garage={bidView ? garageForBid(bidView.bid) : null}
        bid={bidView?.bid}
        lowestBid={!!bidView && bidView.bid.id === lowestBidId(bidView.job.bids, priceOf)}
        // The pop-up rises over the tab bar but stops under the "Your Bids" title (the tabs start where the title row ends).
        topInset={insets.top + TOP_GAP + (titleH || 56) - 2}
        onClose={() => setBidView(null)}
        onAccept={
          bidView && !bidView.job.acceptedBidId
            ? () => {
                const v = bidView;
                setBidView(null);
                askAccept(v);
              }
            : undefined
        }
        onDecline={
          bidView && !bidView.job.acceptedBidId
            ? () => {
                const v = bidView;
                setBidView(null);
                setDeletingBid(v);
              }
            : undefined
        }
      />

      <ConfirmSheet
        visible={!!deletingBid}
        title="ලංසුව ඉවත් කරන්නද?"
        subject={deletingBid?.bid.garageName}
        body="මෙම ලංසුව ලැයිස්තුවෙන් ඉවත් වේ."
        confirmLabel="ඔව්, ඉවත් කරන්න"
        onKeep={() => setDeletingBid(null)}
        onConfirm={() => {
          if (deletingBid) removeBidAndPin(deletingBid.job.id, deletingBid.bid.id);
          setDeletingBid(null);
        }}
      />
      <ConfirmSheet
        visible={!!deleting}
        title="මෙම රැකියාව මකන්නද?"
        subject={deleting ? [SERVICE_CATEGORIES.find((c) => c.id === deleting.categoryId)?.name, findVehicle(deleting.vehicleId)?.name].filter(Boolean).join(' · ') : undefined}
        body="ලංසු ඉල්ලීම ඉවත් වේ. මෙය ආපසු ගත නොහැක."
        confirmLabel="ඔව්, මකන්න"
        onKeep={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removeJob(deleting.id);
          setDeleting(null);
        }}
      />

      {confirming && (
        <ModalCard
          icon="🤝"
          tone="primary"
          title="ලංසුව පිළිගන්නද?"
          body={`${confirming.bid.garageName} — ${money(confirming.bid.price - (dealOf(confirming.bid)?.amount ?? 0))}${dealOf(confirming.bid)?.amount ? ` (${money(confirming.bid.price)} න් ${money(dealOf(confirming.bid)!.amount)} වට්ටම් කර)` : ''}. මාස ${confirming.bid.warrantyMonths + (dealOf(confirming.bid)?.warrantyMonths ?? 0)} වගකීමක් සහිතව ඔබගේ වෙන් කිරීම තහවුරු කෙරේ.`}
        >
          <ActionButton label="අවලංගු" variant="ghost" compact onPress={() => setConfirming(null)} />
          <ActionButton
            label="පිළිගන්න"
            variant="success"
            compact
            onPress={() => {
              acceptBid(confirming.job.id, confirming.bid.id, dealOf(confirming.bid));
              onPickTime(confirming.job.id);
              setConfirming(null);
            }}
          />
        </ModalCard>
      )}

    </View>
  );
};

type BidSort = 'price' | 'rating' | 'near' | 'fast';
/** The line icon on a sort chip: white, and yellow while the chip is chosen (as the chips on Activity). */
/** A written sum, like a receipt: the label on the left, the figure on the right edge; the repair fee, "+" the travel fee, a rule across, then the total. */
const BidSum: React.FC<{ work: number; travel: number; /** An offer's discount, taken off the work. */ off?: number; offName?: string; total: number }> = ({ work, travel, off, offName, total }) => {
  const n = (v: number) => Math.round(v).toLocaleString();
  return (
    <>
      <View style={styles.sumLine}>
        <Text style={styles.sumLabel}>අලුත්වැඩියා ගාස්තුව</Text>
        <Text style={styles.sumFigure}>{n(work)}</Text>
      </View>
      <View style={styles.sumLine}>
        <Text style={styles.sumLabel}>ගමන් ගාස්තුව</Text>
        <Text style={styles.sumFigure}>
          <Text style={styles.sumPlusMark}>+ </Text>
          {n(travel)}
        </Text>
      </View>
      {!!off && (
        <View style={styles.sumLine}>
          <Text style={styles.sumLabel}>🎁 {offName ?? 'වට්ටම'}</Text>
          <Text style={styles.sumFigure}>
            <Text style={styles.sumPlusMark}>− </Text>
            {n(off)}
          </Text>
        </View>
      )}
      <View style={styles.sumRule} />
      <View style={styles.sumLine}>
        <Text style={styles.sumLabel}>මුළු ගාස්තුව</Text>
        <Text style={[styles.fbPrice, styles.sumGrand]}>රු. {n(total)}</Text>
      </View>
    </>
  );
};

export const SortChipIcon: React.FC<{ id: BidSort; on: boolean; /** On a light page instead of the blue band. */ color?: string }> = ({ id, on, color }) => {
  const c = color ?? (on ? '#fcd535' : '#ffffff');
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {id === 'price' && (
        <>
          <Circle cx={12} cy={12} r={9} />
          <Path d="M12 6.5v11M9.2 9.4c0-1 1.2-1.7 2.8-1.7s2.8.7 2.8 1.7-1.2 1.5-2.8 1.8-2.8.9-2.8 1.9 1.2 1.8 2.8 1.8 2.8-.8 2.8-1.8" />
        </>
      )}
      {id === 'rating' && <Path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />}
      {id === 'near' && (
        <>
          <Path d="M12 21s7-5.5 7-11a7 7 0 10-14 0c0 5.5 7 11 7 11z" />
          <Circle cx={12} cy={10} r={2.5} />
        </>
      )}
      {id === 'fast' && (
        <>
          <Circle cx={12} cy={12} r={9} />
          <Path d="M12 7v5l3 2" />
        </>
      )}
    </Svg>
  );
};

const SORTS: { id: BidSort; label: string; icon: string }[] = [
  { id: 'price', label: 'Lowest price', icon: '💰' },
  { id: 'rating', label: 'Top rated', icon: '★' },
  { id: 'near', label: 'Nearest', icon: '📍' },
  { id: 'fast', label: 'Fastest', icon: '⏱️' },
];
/** The bids of a job in the order the owner chose; the price breaks every tie. */
const sortBids = (bids: Bid[], by: BidSort, priceOf: (b: Bid) => number) =>
  [...bids].sort((a, b) => {
    const k = by === 'rating' ? b.rating - a.rating : by === 'near' ? a.distanceKm - b.distanceKm : by === 'fast' ? a.estHours - b.estHours : 0;
    return k || priceOf(a) - priceOf(b);
  });
/** How a bid stands against the usual price of the job's service (a far garage's travel fee is left out). */
const marketNote = (job: RepairJob, bid: Bid) => {
  const base = marketPrice(job.categoryId);
  const pct = Math.round(((bidWork(bid) - base) / base) * 100);
  if (Math.abs(pct) < 3) return { cheaper: true, text: '≈ සාමාන්‍ය වෙළඳපොළ මිල', short: '≈ වෙළඳපොළ මිල' };
  return pct < 0 ? { cheaper: true, text: `📉 වෙළඳපොළ මිලට වඩා ${-pct}% අඩුයි`, short: `${-pct}% අඩු` } : { cheaper: false, text: `📈 වෙළඳපොළ මිලට වඩා ${pct}% වැඩියි`, short: `${pct}% වැඩි` };
};

/** The "Free Quote" tag, in the look of Home's Free Quote card: a pale blue pill with a blue round plus, the label, and the yellow "නොමිලේ" tag. */
export const FreeQuoteTag: React.FC<{ onPress?: () => void }> = ({ onPress }) => (
  <Pressable style={styles.freeQuote} onPress={onPress} accessibilityLabel="Post a job and get free quotes">
    <View style={styles.freeQuotePlus}>
      <Text style={styles.freeQuotePlusText}>+</Text>
    </View>
    <View style={styles.freeQuoteFree}>
      <Text style={styles.freeQuoteFreeText}>Free</Text>
    </View>
    <Text style={styles.freeQuoteText}>Quote</Text>
  </Pressable>
);

const styles = themedStyles(() => StyleSheet.create({
  // Transparent: the rounded sheet in App.tsx supplies the background.
  container: { flex: 1 },
  flex1: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  // Same "add" button as the garage app's Parts tab.
  detailsLink: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12 },
  myLocation: { position: 'absolute', right: 14, zIndex: 6 },
  myLocationBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? '#1c2b4a' : '#ffffff', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6 },
  navBackfill: { position: 'absolute', left: 0, right: 0, bottom: 0, height: NAV_HEIGHT, backgroundColor: getThemeMode() === 'dark' ? Colors.bgBody : '#ffffff' },
  floatNewBid: { position: 'absolute', top: 12, left: 12, zIndex: 0, paddingHorizontal: 14, height: 36, borderRadius: 18, justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? '#1c2b4a' : '#ffffff', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6 },
  floatNewBidText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  newBidChip: { paddingHorizontal: 14, height: 34, borderRadius: 17, justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc', borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#bcd3f4' },
  newBidText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  sheetHamburger: { fontSize: 20, lineHeight: 22, color: '#0e2a5c' },
  sheetHeadTitle: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
  minBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(56, 189, 248, 0.12)', borderWidth: 1, borderColor: 'rgba(56, 189, 248, 0.45)' },
  // One white surface with a thin outline and a light elevation; the selected tab has a line under it (Material primary tabs).
  // The three views (received, waiting, expired) are three separate chips, like the garage app's: each its own outlined chip, the selected one tonal blue.
  // Open to the top, the pinned tab bar and the filter chips sit on the header's blue.
  tabBarBlue: { backgroundColor: pageHeaderBlue().from },
  // Flat, like Activity's header: no curved edge under the nav pill.
  tabBand: { position: 'absolute', top: 0, left: 0, right: 0, height: 76, backgroundColor: pageHeaderBlue().from },
  tabBar: { paddingHorizontal: 6, paddingTop: 2, paddingBottom: 8 },
  tabsLayer: { flex: 1, flexDirection: 'row', gap: 6, paddingHorizontal: 6 },
  mapLayer: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' },
  // Opened to the top, the grip is gone, so the chips get some room above them.
  tabBarTop: { paddingTop: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 6 },
  sheetTitle: { fontSize: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
  mapRowWide: { flex: 1 },
  freeQuote: { marginRight: 'auto', flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 3, paddingRight: 5, height: 30, borderRadius: 15, backgroundColor: '#eaf1fc', borderWidth: 1, borderColor: 'rgba(219, 234, 254, 0.8)' },
  freeQuoteText: { fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: '#000000' },
  freeQuoteFree: { backgroundColor: '#fcd535', height: 20, paddingHorizontal: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  freeQuoteFreeText: { fontSize: 11.5, fontWeight: '800', color: '#111827' },
  freeQuotePlus: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#d6e4fa', borderWidth: 1, borderColor: '#bcd3f4' },
  freeQuotePlusText: { fontSize: 16, lineHeight: 18, fontWeight: '700', color: '#0e2a5c', includeFontPadding: false },
  segRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  // Open to the top the blue behind the tab bar runs down to the sheet, whose own blue bar carries on from it.
  floatBandUp: { height: TABS_BLOCK_H + 8, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  floatBand: { position: 'absolute', top: 0, left: 0, right: 0, height: 44, backgroundColor: pageHeaderBlue().from, zIndex: 1 },
  floatTabs: { position: 'absolute', top: 17, left: 12, right: 12, zIndex: 2, gap: 8 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  floatTitle: { fontSize: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
  floatChips: { flexDirection: 'row', gap: 6 },
  // The same bar as Activity's: one white round card with the open tab as a blue pill, the count a small yellow chip.
  pillTrack: { flex: 1, flexDirection: 'row', gap: 4, padding: 2, borderRadius: 26, backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.26, shadowRadius: 20, elevation: 8 },
  segChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, height: 38, paddingHorizontal: 6, borderRadius: 22 },
  segChipOn: { backgroundColor: '#0e2a5c' },
  segChipText: { flexShrink: 1, fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  segChipTextOn: { color: '#ffffff', fontFamily: FONTS.bodyMedium },
  // The count is a soft blue pill (like a small info chip) on the corner, so the label row never wraps on narrow tabs.
  // The count is a blue round tag on the chip's top right edge (a white ring round it), not inside the chip.
  tabCount: { position: 'absolute', top: -5, right: -4, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fcd535' },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mapViewBtnOn: {},
  mapViewBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  closeCircle: { marginLeft: 12, marginRight: 10, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#0e2a5c' },
  sortStrip: { backgroundColor: pageBg(), paddingBottom: 8 },
  receivedTools: { gap: 8, marginTop: 8, paddingHorizontal: 12 },
  // Pinned under the nav pill (the sheet's tab bar, open to the top); the blue carries behind it.
  // Starts right under the nav pill (the page's own top is 68px down), so the blue runs from the nav bar into the filter bar as one header.
  // The same place as Activity's filter row: a gap under the nav pill, not on it.
  pinnedTools: { position: 'absolute', top: 71, left: 0, right: 0, zIndex: 4, paddingTop: 0, paddingBottom: 8, backgroundColor: pageHeaderBlue().from },
  headBlock: { position: 'absolute', top: 0, left: 0, right: 0, height: 100, zIndex: 1, backgroundColor: pageHeaderBlue().from },
  headTitleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, height: 56 },
  headTitleText: { flex: 1 },
  headTitle: { fontSize: 19, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
  headSub: { fontSize: 10.5, lineHeight: 14, fontFamily: FONTS.bodyMedium, color: '#ffffff', marginTop: 2 },
  viewToggle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
  viewToggleOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc', borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#bcd3f4' },
  bidRows: { gap: 8 },
  bidRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
  bidRowLowest: { borderColor: Colors.success },
  bidRowAccepted: { borderColor: Colors.success, backgroundColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.1)' : '#e6f4ea' },
  bidRowName: { fontSize: 14.5, lineHeight: 19, fontFamily: FONTS.titleBold, color: Colors.textMain },
  bidRowSub: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
  bidRowPriceBtn: { minWidth: 104, height: 40, paddingHorizontal: 14, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e2a5c' },
  bidRowPriceBtnText: { fontSize: 15, fontFamily: FONTS.titleBold, color: '#ffffff' },
  bidRowEnd: { alignItems: 'flex-end', gap: 6 },
  bidRowPrice: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
  bidRowDone: { fontSize: 16, color: Colors.successText },
  bidRowAccept: { paddingHorizontal: 14, height: 36, justifyContent: 'center', borderRadius: 16, backgroundColor: '#0e2a5c' },
  bidRowAcceptLowest: { backgroundColor: '#188038' },
  bidRowAcceptText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
  bidsHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 40 },
  bidsBlue: { paddingTop: TOP_GAP, paddingHorizontal: 10, paddingBottom: 6, backgroundColor: pageHeaderBlue().from },
  bidsTitleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8, paddingBottom: 14, minHeight: 44 },
  bidsTitle: { flex: 1, fontSize: 19, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
  bidsIcons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bidsIconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  bidsIconText: { fontSize: 22, lineHeight: 24, color: '#ffffff' },
  bidsNav: { marginBottom: 10 },
  sortRow: { gap: 8, paddingLeft: 12, paddingRight: 16 },
  // The sort chips sit on the header's blue: blue chips with a yellow edge; the open one is a deeper blue with a thicker edge.
  // Like Activity's filter chips: the unselected one has a white edge, the selected one a yellow edge; both sit on the band's blue.
  sortChip: { paddingHorizontal: 14, height: 36, justifyContent: 'center', borderRadius: 12, borderWidth: 0.5, borderColor: 'rgba(255, 255, 255, 0.85)', backgroundColor: '#0e2a5c' },
  sortChipOn: { backgroundColor: '#0e2a5c', borderColor: '#fcd535', borderWidth: 1 },
  sortText: { fontSize: 12, fontFamily: FONTS.bodyMedium, color: '#ffffff' },
  sortTextOn: { color: '#ffffff', fontFamily: FONTS.bodyMedium },
  marketNote: { fontSize: 12, lineHeight: 20, fontFamily: FONTS.bodySemiBold },
  marketCheaper: { color: Colors.successText },
  marketDearer: { color: Colors.warning },
  usedChip: { alignSelf: 'flex-start', paddingHorizontal: 14, height: 34, justifyContent: 'center', borderRadius: 17, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
  usedChipOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc', borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#bcd3f4' },
  usedChipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  usedChipTextOn: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  tabCountText: { fontSize: 10, fontFamily: FONTS.bodyBold, color: '#111827' },
  tabCountTextActive: {},
  // The bottom space is the tab bar's height, so the message is centred in the part of the page that is seen.
  bodyEmpty: { flexGrow: 1, paddingBottom: 72 },
  body: { paddingHorizontal: 4, paddingTop: 4, gap: 18, paddingBottom: 24, backgroundColor: pageBg() },
  fullMap: { ...StyleSheet.absoluteFill },
  mapTop: { position: 'absolute', top: 12, left: 0, right: 0, zIndex: 6, elevation: 6, gap: 10 },
  mapTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  mapRound: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.bgCard, justifyContent: 'center', alignItems: 'center', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.22, shadowRadius: 14, elevation: 6 },
  mapPill: { flex: 1, height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingLeft: 18, paddingRight: 8, borderRadius: 23, backgroundColor: Colors.bgCard, shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.22, shadowRadius: 14, elevation: 6 },
  mapPillTitle: { flexShrink: 1, fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
  mapPillCount: { height: 30, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 15, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#d6e4fa' },
  mapPillCountText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  mapChips: { paddingHorizontal: 10 },
  mapFullLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2, elevation: 2 },
  // Fixed height, stuck to the bottom of the tab: it does not move when the tab grows upward as the band folds away.
  mapAnchored: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  peek: { paddingHorizontal: 6, gap: 10 },
  peekHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pullUp: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
  peekTitle: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  peekRow: { gap: 14, paddingRight: 8, paddingTop: 2 },
  peekItem: { width: 62, height: 62 },
  peekRing: { width: 58, height: 58, borderRadius: 29, borderWidth: 2, borderColor: Colors.borderColor, padding: 2 },
  peekRingLowest: { borderColor: Colors.success },
  peekPhoto: { width: '100%', height: '100%', borderRadius: 26 },
  peekBadge: { position: 'absolute', right: -2, bottom: -2, minWidth: 26, paddingHorizontal: 5, height: 18, borderRadius: 9, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  peekBadgeText: { fontSize: 9.5, fontWeight: '800', color: '#fff' },
  bidsCountLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 12, paddingTop: 4 },
  countChip: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
  countRule: { height: 1, marginHorizontal: 12, marginTop: 2, backgroundColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e1e5eb' },
  countChipUrgent: { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
  countChipText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
  countChipTextUrgent: { color: '#b91c1c' },
  hint: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  link: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  // Soft shadow instead of an outline (an outline only on dark, where a shadow would not show), like the Home garage tiles.
  // The same look as the Activity cards: a roomy white card, big round corners, no hard outline, a soft wide shadow.
  // Home's card look: white with a light edge and a soft blue shadow.
  card: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', borderRadius: 26, paddingVertical: 16, paddingHorizontal: 2, gap: 12, shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.16, shadowRadius: 22, elevation: 6 },
  detailsCorner: { alignSelf: 'flex-end', marginRight: 8, flexDirection: 'row', alignItems: 'center', gap: 16 },
  deleteLink: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
  cardTitle: { fontSize: 13, fontFamily: FONTS.titleBold, color: Colors.textMain },
  travelNote: { marginTop: 6, gap: 2, padding: 8, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.14)', borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.5)' },
  travelNoteTitle: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: Colors.warning },
  travelNoteText: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 15 },
  cardSub: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 2, marginTop: 3 },
  metaItem: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  desc: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, marginTop: 4 },
  jobHeadRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  jobHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16, borderWidth: 1 },
  badgeSuccess: { backgroundColor: 'rgba(16, 185, 129, 0.12)', borderColor: 'rgba(16, 185, 129, 0.45)' },
  badgeText: { fontSize: 10, fontFamily: FONTS.bodySemiBold },
  // Photo tile: the garage's cover with the price on it, then name and one line of details.
  jobBox: { borderWidth: 0, borderRadius: 0, paddingHorizontal: 10, shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  // Like a post on a feed: no box, a thick grey band between one job and the next.
  jobSep: { borderTopWidth: 6, borderTopColor: getThemeMode() === 'dark' ? '#0b1220' : '#e5e7eb', marginTop: -18, marginHorizontal: -4 },
  bidCard: { borderRadius: 26, marginBottom: 6, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? '#2a3b5c' : '#d6e4fa', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 14 }, shadowOpacity: getThemeMode() === 'dark' ? 0.8 : 0.4, shadowRadius: 32, elevation: 14 },
  bidCardLowest: { borderColor: getThemeMode() === 'dark' ? 'rgba(16, 185, 129, 0.4)' : '#a7f3d0', backgroundColor: getThemeMode() === 'dark' ? 'rgba(16, 185, 129, 0.08)' : '#f4fcf8' },
  bidCardAccepted: { borderColor: Colors.success },
  bidCover: { width: '100%', height: 48 },
  bidBody: { padding: 12, gap: 6 },
  fbHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16, paddingRight: 16, paddingTop: 12, paddingBottom: 8 },
  fbName: { fontSize: 15, lineHeight: 19, fontFamily: FONTS.titleBold, color: Colors.textMain },
  fbNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fbNameText: { flexShrink: 1 },
  fbBadge: { fontSize: 13 },
  fbSubLine: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, paddingLeft: 16, paddingRight: 16, paddingBottom: 8, marginTop: -2 },
  fbSub: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 0 },
  fbMore: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  fbContent: { paddingLeft: 16, paddingRight: 16, paddingBottom: 10, gap: 6 },
  sumBox: { alignSelf: 'stretch', gap: 6, paddingVertical: 12, paddingHorizontal: 12, marginTop: 4, marginBottom: 4, borderRadius: 12, backgroundColor: Colors.subtleFill },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  priceLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },  sumLine: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  sumFigure: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  sumPlusMark: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  sumRepair: { marginVertical: 0, fontSize: 16, color: Colors.textMain },
  sumGrand: { marginVertical: 0 },
  sumAmount: { width: 128, textAlign: 'right' },
  sumPlus: { width: 14 },
  sumCellEnd: { justifyContent: 'flex-end' },
  sumFigBox: { flexDirection: 'row', justifyContent: 'flex-end' },
  sumFigSpread: { justifyContent: 'space-between' },
  sumCell: { width: 120, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sumLabel: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  sumTravel: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  sumRule: { alignSelf: 'stretch', height: 1.5, backgroundColor: Colors.textMuted, opacity: 0.6 },
  sumTotal: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
  fbPriceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  priceWas: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textDecorationLine: 'line-through' },
  priceNotes: { gap: 0, marginTop: -2 },
  priceNote: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
  fbPriceTravel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  travelTag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  travelTotal: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.18)' },
  travelTotalText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#b45309' },
  travelTagText: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  fbPrice: { marginVertical: 6, fontSize: 22, fontFamily: FONTS.titleBold, color: Colors.success },
  fbText: { fontSize: 15, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 22 },
  fbRating: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyMedium, color: Colors.textMain, marginTop: 1 },
  fbCounts: { flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 16, paddingRight: 16, paddingVertical: 8 },
  fbStars: { color: '#f5a623', letterSpacing: 1 },
  fbCountText: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  fbActions: { flexDirection: 'row', gap: 8, marginHorizontal: 8, marginBottom: 12, paddingVertical: 2 },
  // Only accepting is a button; details and directions are blue links with the same tap height (as on OnMart Requests).
  fbLink: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  fbLinkText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  fbAction: { flex: 1.2, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: getThemeMode() === 'dark' ? '#18233a' : '#f1f6fe' },
  fbActionText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  fbActionPrimary: { color: '#0e2a5c' },
  // The booking button's label is longer than the other two ("වේලාව තෝරන්න"): it takes more of the row, the other two stay as wide as before, and the label stays on one line.
  fbActionWide: { flex: 1.5, paddingHorizontal: 6 },
  fbActionAccept: { backgroundColor: '#bcd3f4', borderRadius: 22 },
  fbActionDone: { backgroundColor: '#fde68a', borderRadius: 22 },
  fbActionLowest: { backgroundColor: '#bbf7d0' },
  fbActionLowestText: { color: '#15803d' },
  repubBtns: { gap: 8 },
  repubCard: { borderRadius: 16, backgroundColor: Colors.subtleFill, padding: 12, gap: 10 },
  repubRow: { flexDirection: 'row', gap: 10 },
  repubKey: { width: 104, fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
  repubVal: { flex: 1, fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  repubSection: { fontSize: 13, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 6 },
  repubDesc: { fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 21, padding: 4 },
  bidAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.subtleFill },
  bidTap: { gap: 6 },
  lowestInline: { alignSelf: 'flex-start', fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#047857' },
  bidAction: { padding: 12, paddingTop: 8 },
  deleteBtn: { position: 'absolute', top: 9, right: 10, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(239, 68, 68, 0.92)' },
  pricePill: { position: 'absolute', top: 10, right: 48, backgroundColor: 'rgba(15, 23, 42, 0.8)', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 5 },
  pricePillFlush: { right: 10 },
  priceText: { fontSize: 14, fontFamily: FONTS.titleBold, color: '#fff' },
  lowestTag: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(255, 255, 255, 0.92)', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  lowestTagText: { fontSize: 10, fontFamily: FONTS.bodyBold, color: '#047857' },
  star: { color: Colors.warning, fontFamily: FONTS.bodyBold },
  waitContent: { paddingTop: 12 },
  // Short label and value pairs read as one list: the app's wide card gap (applied to any rounded box) is not wanted between them.
  waitBox: { gap: 3 },
  waitAction: { flex: 2.1, paddingHorizontal: 6 },
  waitFact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  waitValue: { flex: 1, textAlign: 'right', fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  waitDelete: { color: Colors.errorText },
  pinAnchor: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-50%' }] },
  pricePin: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: '#1e40af', borderWidth: 1.5, borderColor: '#fff' },
  pricePinOn: { backgroundColor: '#7c3aed', transform: [{ scale: 1.15 }] },
  pricePinDear: { backgroundColor: '#d97706' },
  pinCardBtns: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  pinCardAccept: { alignSelf: 'flex-start', paddingHorizontal: 14, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: '#0e2a5c' },
  pinCardAcceptText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  // On the full map the summary sits at the bottom, above the floating tab bar.
  pinCardOnMap: { top: 'auto', bottom: NAV_HEIGHT + 12 },
  pinCard: { position: 'absolute', zIndex: 20, top: 110, left: 12, right: 12, gap: 6, padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#d3d9e2', shadowColor: '#0f172a', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 18, elevation: 8 },
  pinCardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pinCardTitle: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
  pinCardSub: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
  pinCardClose: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
  pinCardCloseText: { fontSize: 12, color: Colors.textMuted, fontFamily: FONTS.bodyBold },
  pinCardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pinCardPrice: { fontSize: 20, fontFamily: FONTS.titleBold, color: Colors.success },
  pinCardMeta: { fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
  pinCardLink: { height: 44, paddingHorizontal: 6, justifyContent: 'center' },
  pinCardLinkText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  pricePinLowest: { backgroundColor: Colors.success },
  pricePinText: { fontSize: 10, fontWeight: '800', color: '#fff' },
  meDot: {
    position: 'absolute',
    width: 16,
    height: 16,
    marginLeft: -8,
    marginTop: -8,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: '#fff',
  },
}));
