import { MART_GREEN } from '../utils/martInk';
import { agreedBidPrice, agreedBidWarranty } from '../utils/bidDeal';
import { StoppedPickup } from '../components/workshop/StoppedPickup';
import { awaitingCollection } from '../utils/ownerNeed';
import { TOP_GAP } from '../utils/topGap';
import { formatDateYear, INSPECTION_FEE, stopFee, LkPlate } from '@ongarage/shared';
import { VehicleChip } from '../components/VehicleChip';
import { DoneTag, PostBody, PostHead, PriceText, StoppedTag } from '../components/PostCard';
import { WorkTimer } from '../components/WorkTimer';
import { onActivityFocus, takeActivityFocus, type ActivityFocus } from '../utils/activityFocus';
import { elevation1, outline, pageBg } from '../utils/material';
import { PAGE_TITLE_H } from '../constants/layout';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, getThemeMode, OnMartIcon, pageHeaderBlue, themedStyles, ReceiptLineIcon, ScheduleLineIcon, SosLineIcon } from '@ongarage/shared';
import { FONTS } from '@ongarage/shared';
import { categoryInfo, SERVICE_CATEGORIES } from '@ongarage/shared';
import { useVehicles } from '../context/VehiclesContext';
import { FilterChips, GridRow, SwipeCard, SegmentTabs, CalendarGridIcon } from '@ongarage/shared';
import { FoldingChips } from '../components/FoldingChips';
import { PinnedEdge } from '../components/PinnedEdge';
import { CategoryPhoto } from '../components/home/CategoryPhoto';
import { PopCount } from '../components/PopCount';
import { ActivityCalendar, type CalendarItem } from '../components/ActivityCalendar';
import { onOpenActivityCalendar, openActivityCalendar } from '../utils/activityCalendar';
import { BREAKDOWN_IMAGES } from '../constants/home';
import { OwnerDetailView, type OwnerDetailTarget } from '../components/OwnerDetailView';
import { isHandedOver, useBids } from '../context/BidsContext';
import { useUserLocation } from '../context/LocationContext';
import { directionsUrl } from '@ongarage/shared';
import { useBookings } from '../context/BookingsContext';
import { sosCancelNote, useSOSRecords } from '../context/SOSRecordsContext';
import { TxnTag } from '../components/TxnTag';
import { useMart } from '../context/MartContext';
import { DirectBookingCard } from '../components/DirectBookingCard';
import { chatDockOffset, chatHide } from '../utils/chatDock';
import { ChatHeaderButton } from '../components/ChatHeaderButton';
import { BidBookingStatus, bookingStatusText } from '../components/BidBookingStatus';
import { VehicleBlock } from '../components/VehicleBlock';
import { MOCK_GARAGES } from '../constants/mockData';
import { OrdersList, orderTabOf } from '../components/mart/OrdersList';
import { PayablesCard } from '../components/PayablesCard';
import { usePayStanding } from '../context/PayStanding';
import { JobPartsToBuy, useJobPartsToBuy } from '../components/mart/JobPartsToBuy';
import { EmptyPage, emptyPageBody } from '../components/EmptyPage';
import { RecordDetailView, type RecordTarget } from '../components/RecordDetailView';
import { WorkshopTracker } from '../components/workshop/WorkshopTracker';
import { useOwnerNeed } from '../utils/jobParts';
import { RatingSheet } from '../components/workshop/RatingSheet';
import { useWorkshops, type OwnerWorkshop } from '../context/WorkshopContext';
import { money } from '../utils/format';
import { SpendCard } from '../components/SpendCard';
import type { DirectBooking } from '../types';

const MONTHS = ['ජන.', 'පෙබ.', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝ.', 'සැප්.', 'ඔක්.', 'නොවැ.', 'දෙසැ.'];

/** The rating the owner gave a finished job, as stars under its heading; a small "Rate" chip when none was given yet. */
/** The three kinds of record as filter chips (bids amber, bookings blue, SOS red), with the number of each. */
const kindItems = (counts: number[]) => [
  { id: 'bids' as const, label: 'ලංසු', tone: 'amber' as const, icon: (on: boolean, color?: string) => <SubChipIcon id="bids" on={on} color={color} />, count: counts[0] },
  { id: 'direct' as const, label: 'Booking', tone: 'blue' as const, icon: (on: boolean, color?: string) => <SubChipIcon id="direct" on={on} color={color} />, count: counts[1] },
  { id: 'sos' as const, label: 'SOS', tone: 'red' as const, icon: (on: boolean, color?: string) => <SubChipIcon id="sos" on={on} color={color} />, count: counts[2] },
];

/** The OnMart chip that ends each row of kinds. */
const withMart = (items: ReturnType<typeof kindItems>) => [...items, { id: 'mart' as const, label: 'OnMart', tone: 'green' as const, icon: (on: boolean, color?: string) => <OnMartIcon size={16} color={color ?? (on ? '#fcd535' : '#ffffff')} /> }];

const RatingLine: React.FC<{ rating?: number; onRate?: () => void }> = ({ rating, onRate }) =>
  rating ? (
    <Text style={ratingStyles.on}>
      {'★'.repeat(Math.round(rating))}
      {'☆'.repeat(5 - Math.round(rating))} {rating.toFixed(1)}
    </Text>
  ) : onRate ? (
    <Pressable style={ratingStyles.chip} onPress={onRate} hitSlop={6} accessibilityLabel="Rate this job">
      <Text style={ratingStyles.chipText}>☆ Rate</Text>
    </Pressable>
  ) : null;


const formatDate = (d: Date) => `${d.getFullYear()} ${MONTHS[d.getMonth()]} ${d.getDate()}`;

/** The sub chips' icons: the same line icons as the bottom navigation bar. */
const SubChipIcon: React.FC<{ id: string; on: boolean; color?: string }> = ({ id, on, color }) => {
  const Ico = id === 'bids' ? ReceiptLineIcon : id === 'direct' ? ScheduleLineIcon : SosLineIcon;
  // White on the blue band; the open chip is a white pill, so its icon takes the chip's own colour.
  return <Ico active size={16} color={color ?? (on ? '#fcd535' : '#ffffff')} />;
};

export const ActivityScreen: React.FC<{ onOpenBids: () => void; onBookAgain: (b: DirectBooking) => void; onOpenMart?: () => void; onHeaderProgress?: (progress: number) => void;
/** Takes the owner to Home, where a garage is found. */ onOpenHome?: () => void; /** Opens the booking sheet (pick a time with the garage) for an accepted quote. */ onPickTime?: (jobId: string) => void }> = ({ onOpenBids, onBookAgain, onOpenMart, onOpenHome, onHeaderProgress, onPickTime }) => {
  const { jobs: allJobs } = useBids();
  const { bookings: allBookings } = useBookings();
  const { workshops } = useWorkshops();
  // The vehicle chip in the title bar narrows every list, count and total here (every vehicle unless one is picked).
  const { findVehicle, vehicles, activeVehicle, showAllVehicles, setShowAllVehicles, isInScope } = useVehicles();
  const jobs = allJobs.filter((j) => isInScope(j.vehicleId));
  const bookings = allBookings.filter((b) => isInScope(b.vehicleId));
  const vehicleOf = (w: OwnerWorkshop) => w.vehicleId ?? allJobs.find((j) => j.id === w.id)?.vehicleId ?? allBookings.find((b) => b.id === w.id)?.vehicleId;
  const scopedWorkshops = Object.values(workshops).filter((w) => isInScope(vehicleOf(w)));
  const plateInScope = (plate?: string) => showAllVehicles || plate === activeVehicle.plate;
  const needOf = useOwnerNeed();
  const { records: allSosRecords } = useSOSRecords();
  const scopedSos = allSosRecords.filter((r) => plateInScope(r.vehiclePlate));
  const sosRecords = scopedSos.filter((r) => !r.cancelled);
  const sosCancelled = scopedSos.filter((r) => !!r.cancelled);
  const { purchases: allPurchases } = useMart();
  const purchases = allPurchases.filter((m) => plateInScope(m.brief.vehicle?.plate));
  // A workshop job that is over: stopped by the owner at the report, or closed and seen.
  const finished = (id: string) => {
    const w = workshops[id];
    return (w?.progress.stage === 'declined' && !awaitingCollection(w)) || (w?.progress.stage === 'closed' && !!w.acknowledged);
  };
  // A job the owner cancelled with the garage, or stopped at the report, moves to the "ended" list.
  const cancelled = (id: string) => !!workshops[id]?.progress.cancelled || (workshops[id]?.progress.stage === 'declined' && !awaitingCollection(workshops[id]));
  const liveBookings = bookings.filter((b) => (b.status === 'requested' || b.status === 'proposed' || b.status === 'confirmed') && !finished(b.id) && !cancelled(b.id));
  const pendingBookings = liveBookings.filter((b) => b.status === 'requested' || b.status === 'proposed');
  const activeBookings = liveBookings.filter((b) => b.status === 'confirmed');
  const doneBookings = bookings.filter((b) => b.status === 'confirmed' && finished(b.id) && !cancelled(b.id));
  const endedBookings = bookings.filter((b) => !liveBookings.includes(b) && !doneBookings.includes(b));
  // Swipe a booking for everything about it (follows the live record).
  const [detail, setDetail] = useState<{ kind: 'job' | 'booking'; id: string } | null>(null);
  const detailTarget: OwnerDetailTarget | null = (() => {
    if (!detail) return null;
    if (detail.kind === 'booking') {
      const b = bookings.find((x) => x.id === detail.id);
      return b ? { kind: 'booking', booking: b } : null;
    }
    const j = jobs.find((x) => x.id === detail.id);
    return j ? { kind: 'job', job: j } : null;
  })();
  // A finished SOS service or past workshop job opens its full record.
  const [record, setRecord] = useState<RecordTarget | null>(null);
  // The finished job being rated from its card's "Rate" chip.
  const [rating, setRating] = useState<OwnerWorkshop | null>(null);
  const bookingCard = (b: (typeof bookings)[number]) => (
    <SwipeCard key={b.id} style={styles.swipeWrap} onOpen={() => setDetail({ kind: 'booking', id: b.id })}>
      <DirectBookingCard booking={b} onBookAgain={onBookAgain} onOpen={() => setDetail({ kind: 'booking', id: b.id })} />
      <StoppedPickup id={b.id} phone={b.garage.phone} coords={b.garage.coords} />
    </SwipeCard>
  );
  // 0 to 1 as the summary tiles pin at the top; fades the edge shadow in.
  const edge = useRef(new Animated.Value(0)).current;
  // The chat icon in the pinned filter card is always the short one; the floating icon hides while the page is scrolled.
  const shortChat = useRef(new Animated.Value(1)).current;
  // The height of the title row, so it can fold away smoothly as the page scrolls.
  const [titleH, setTitleH] = useState(0);
  useEffect(() => () => { chatHide.setValue(0); }, []);
  const pinnedH = useRef(0);
  // How far the band is folded, and its unfolded height (the room the list leaves for it).
  const foldAt = useRef(0);
  const [bandFull, setBandFull] = useState(190);
  // The scrolling that folds the band equals what the band loses (the title row and 34px of top space), so the first card stays right under it all the way.
  // The chips fold too, completely: the scroll that folds the band grows by what they lose.
  const [chipsH, setChipsH] = useState(0);
  const foldBy = (titleH || 58) + 34 + chipsH;
  const listRef = useRef<ScrollView>(null);
  const [listH, setListH] = useState(0);
  // A scroll that stops part way is carried to the nearer end: the header is never left half folded.
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (settle.current) clearTimeout(settle.current); }, []);
  // Each kind of record has its own chip: pick one to see only those records.
  // Opens on the ongoing work each time; a notice or a button may ask for another tab (utils/activityFocus).
  const [tab, setTab] = useState<'current' | 'done' | 'ended'>('current');
  // While the late-payment card is on screen, it alone moves.
  const payLate = usePayStanding().overdueDays > 0;
  // The top band's own height: it folds up as the page scrolls (edge 0 to 1).
  const [bandH, setBandH] = useState(0);
  // OnMart is a chip beside the kinds of record (under every tab), not a tab: when it is on it shows the OnMart records instead.
  const [martOn, setMartOn] = useState(false);
  const kind: 'current' | 'done' | 'ended' | 'mart' = martOn ? 'mart' : tab;
  const setKind = (k: 'current' | 'done' | 'ended' | 'mart') => {
    if (k === 'mart') setMartOn(true);
    else {
      setMartOn(false);
      setTab(k);
    }
  };
  const show = (k: typeof kind) => kind === k;
  // Inside "ongoing": which kind of running work to look at.
  const [currentKind, setCurrentKind] = useState<'bids' | 'direct' | 'sos'>('bids');
  // True when a notice or a button asked for a particular chip: that wins over the automatic pick.
  const askedKind = useRef(false);
  const showCurrent = (k: typeof currentKind) => currentKind === k;
  // After a booking is sent, Activity opens on Ongoing → Booking (whether this screen was already open or is only just opening).
  useEffect(() => {
    const apply = (f: ActivityFocus) => {
      // What the owner was sent here to see must not be hidden by the vehicle filter.
      setShowAllVehicles(true);
      setKind(f.kind);
      if (f.current) {
        askedKind.current = true;
        setCurrentKind(f.current);
      }
    };
    const waiting = takeActivityFocus();
    if (waiting) apply(waiting);
    return onActivityFocus((f) => {
      takeActivityFocus();
      apply(f);
    });
  }, []);
  // Inside "completed": which kind of finished work to look at.
  const [doneKind, setDoneKind] = useState<'bids' | 'direct' | 'sos'>('bids');
  const showDone = (k: typeof doneKind) => kind === 'done' && doneKind === k;
  // Inside "cancelled": which kind of cancelled work to look at.
  const [endedKind, setEndedKind] = useState<'bids' | 'direct' | 'sos'>('bids');
  // A chip was touched: OnMart switches the OnMart records on (touch it again to leave); a kind of record switches them off and opens that kind.
  const pickKind = (id: 'bids' | 'direct' | 'sos' | 'mart' | null, setSub: (k: 'bids' | 'direct' | 'sos') => void) => {
    if (id === 'mart') setMartOn(true);
    else if (id === null) setMartOn(false);
    else {
      setMartOn(false);
      setSub(id);
    }
  };
  const vehicleName = (id: string) => findVehicle(id).name;
  const user = useUserLocation();

  const accepted = jobs
    // Only booked quotes: one still being arranged is in Bids.
    .filter(isHandedOver)
    .map((j) => ({ job: j, bid: j.bids.find((b) => b.id === j.acceptedBidId)! }))
    .filter((x) => x.bid);
  const ongoing = accepted.filter((x) => !finished(x.job.id) && !cancelled(x.job.id));
  // Opening Activity lands on the first chip that has ongoing work in it (not always the first chip, which may be empty), unless a particular one was asked for.
  useEffect(() => {
    if (askedKind.current) return;
    const counts = [ongoing.length, liveBookings.length, 0];
    const first = (['bids', 'direct', 'sos'] as const).find((_, k) => counts[k] > 0);
    if (first) setCurrentKind(first);
    // Only on opening: after that the chip stays where the owner puts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const doneJobs = accepted.filter((x) => finished(x.job.id) && !cancelled(x.job.id));
  const cancelledJobs = accepted.filter((x) => cancelled(x.job.id));

  // Whether the warranty still holds: its last day once the job is closed, the length until then.
  const warrantyText = (id: string, months: number) => {
    const until = workshops[id]?.progress.warrantyUntil;
    if (!until) return `🛡️ මාස ${months} වගකීම`;
    return until > Date.now() ? `🛡️ වගකීම ${formatDateYear(until)} දක්වා` : '🛡️ වගකීම අවසන්';
  };

  const bidCard = (job: (typeof jobs)[number], bid: (typeof jobs)[number]['bids'][number]) => {
    // Stopped at the report: only the inspection fee is due, nothing carries a warranty and there is no repair to rate.
    const stopped = workshops[job.id]?.progress.stage === 'declined';
    const cat = SERVICE_CATEGORIES.find((c) => c.id === job.categoryId);
    return (
      <SwipeCard key={job.id} style={[styles.card, !finished(job.id) && styles.cardOngoing, finished(job.id) && !cancelled(job.id) && styles.cardDone, styles.edgeBid]} onOpen={() => setDetail({ kind: 'job', id: job.id })}>
        {/* Laid out like a Facebook post (the same as the garage app's cards): the picture, the garage and its tag, the date, the price with three dots; the vehicle line and the subject under. */}
        <PostHead
          bleed={5}
          photo={<CategoryPhoto categoryId={job.categoryId} size={48} />}
          name={bid.garageName}
          garage={{ id: bid.garageId, name: bid.garageName }}
          meta={`වෙන් කළේ ${formatDate(new Date(job.booking?.confirmedAt ?? bid.submittedAt))}`}
          attention={!!needOf(workshops[job.id])}
        />
        <PostBody
          price={money(stopped ? INSPECTION_FEE : agreedBidPrice(job, bid))}
          swap={!finished(job.id)}
          vehicle={findVehicle(job.vehicleId)}
          kind="bid"
          subject={cat?.name ?? 'Service'}
          onPress={() => setDetail({ kind: 'job', id: job.id })}
          status={
            // Once the work is running its clock takes the status's place on the title line.
            !finished(job.id) && workshops[job.id]?.progress.workStartedAt ? (
              <WorkTimer startedAt={workshops[job.id]!.progress.workStartedAt!} endedAt={workshops[job.id]!.progress.handover?.readyAt} />
            ) : finished(job.id) && !cancelled(job.id) ? undefined : (
            <View style={[styles.status, finished(job.id) ? styles.statusDone : styles.statusOngoing]}>
              <Text style={[styles.statusText, { color: stopped || cancelled(job.id) ? Colors.errorText : finished(job.id) ? Colors.success : Colors.warning }]}>{stopped ? '✕ ඔබ නැවැත්වූවා' : cancelled(job.id) ? '✕ අවලංගු කළා' : finished(job.id) ? '✓ සම්පූර්ණයි' : `● ${bookingStatusText(job.booking) ?? 'වෙන් කළා'}`}</Text>
            </View>
            )
          }
        >
          {finished(job.id) && !cancelled(job.id) && (
            <GridRow left={stopped ? <Text style={styles.sub}>පරීක්ෂා ගාස්තුව පමණයි</Text> : <RatingLine rating={workshops[job.id]?.review?.rating} onRate={workshops[job.id] ? () => setRating(workshops[job.id]) : undefined} />} right={stopped ? <StoppedTag /> : <DoneTag />} />
          )}
        </PostBody>
        {stopped && <StoppedPickup id={job.id} phone={MOCK_GARAGES.find((g) => (bid.garageId ? g.id === bid.garageId : g.name === bid.garageName))?.phone} coords={bid.coords} />}
        <View style={styles.divider} />
        {finished(job.id) ? (
          <GridRow
            left={
              <Text style={styles.sub} numberOfLines={1}>
                {stopped ? 'අලුත්වැඩියාවක් නොකළා · පරීක්ෂා ගාස්තුව පමණයි' : warrantyText(job.id, agreedBidWarranty(job, bid))}
              </Text>
            }
            right={
              <Pressable onPress={() => setDetail({ kind: 'job', id: job.id })} hitSlop={8}>
                <Text style={styles.link}>විස්තර ›</Text>
              </Pressable>
            }
          />
        ) : (
          <>
            {/* Stopped and waiting for collection: the pickup box above carries the directions, and there is no warranty. */}
            {job.booking && job.booking.status !== 'confirmed' ? <BidBookingStatus job={job} onPickTime={(id) => onPickTime?.(id)} /> : <WorkshopTracker id={job.id} />}
            {!stopped && <View style={styles.divider} />}
            {!stopped && <GridRow
              left={
                <Text style={styles.sub}>
                🛡️ මාස {agreedBidWarranty(job, bid)} වගකීම · ⏱️ පැය {bid.estHours}{bid.travelFee ? ` · 🚗 ගමන් ගාස්තුව රු. ${bid.travelFee.toLocaleString('en-US')} ඇතුළුව` : ''}
              </Text>
              }
              right={
                <Pressable onPress={() => Linking.openURL(directionsUrl(bid.coords, user.coords))}>
                <Text style={styles.link}>🗺️ දිශාවන්</Text>
              </Pressable>
              }
            />}
          </>
        )}
      </SwipeCard>
    );
  };

  // Past jobs with no booking / post in this session: closed workshop records (receipts, warranty).
  const history = scopedWorkshops
    .filter((w) => w.progress.stage === 'closed' && w.acknowledged && !allBookings.some((b) => b.id === w.id) && !allJobs.some((j) => j.id === w.id))
    .sort((a, b) => (b.progress.closedAt ?? 0) - (a.progress.closedAt ?? 0));
  // Where the money went: finished garage jobs (their bills), SOS services, and parts bought in OnMart (with any delivery fee).
  const closedJobs = scopedWorkshops.filter((w) => w.progress.stage === 'closed');
  const jobsSpent = closedJobs.reduce((sum, w) => sum + (w.progress.handover?.bill.total ?? 0), 0);
  // A stopped job costs its inspection fee, counted once the vehicle has been collected (and the fee paid).
  const collected = scopedWorkshops.filter((w) => w.progress.stage === 'declined' && !!w.collectedAt);
  const feesSpent = collected.reduce((sum, w) => sum + stopFee(w.progress), 0);
  const sosSpent = sosRecords.reduce((sum, r) => sum + r.total, 0);
  const boughtParts = purchases.filter((m) => m.stage === 'bought');
  const partsSpent = boughtParts.reduce((sum, m) => sum + m.offer.total + (m.delivery?.fee ?? 0), 0);
  const totalSpent = jobsSpent + feesSpent + sosSpent + partsSpent;
  const owed = closedJobs.reduce((sum, w) => sum + (w.progress.payment?.balance ?? 0), 0);
  // With one vehicle chosen, an empty "ongoing" list says so and offers the others' work, which the bottom bar's badge still counts.
  const elsewhere = showAllVehicles ? 0 : allBookings.filter((b) => !isInScope(b.vehicleId) && (b.status === 'requested' || b.status === 'proposed' || b.status === 'confirmed') && !finished(b.id) && !cancelled(b.id)).length + allJobs.filter((j) => !isInScope(j.vehicleId) && isHandedOver(j) && !finished(j.id) && !cancelled(j.id)).length;
  const otherVehicles = elsewhere > 0 ? { text: `දැන් පෙන්වන්නේ ${activeVehicle.plate} පමණයි. වෙනත් වාහනවල පවතින රැකියා ${elsewhere}ක් ඇත.`, link: { label: 'සියලු වාහන බලන්න ›', onPress: () => setShowAllVehicles(true) } } : null;
  // The calendar (opened from the title bar): every repair and service that was finished, on the day it was done.
  const [calOpen, setCalOpen] = useState(false);
  useEffect(() => onOpenActivityCalendar(() => setCalOpen(true)), []);
  const calendarItems: CalendarItem[] = [
    ...scopedWorkshops
      .filter((w) => w.progress.stage === 'closed' && !!w.progress.closedAt)
      .map((w): CalendarItem => {
        const isJob = jobs.some((j) => j.id === w.id);
        const isBooking = bookings.some((b) => b.id === w.id);
        return {
          id: w.id,
          at: w.progress.closedAt!,
          icon: w.icon ?? categoryInfo(w.categoryId).icon,
          title: w.title ?? categoryInfo(w.categoryId).name,
          sub: w.garageName,
          amount: w.progress.handover?.bill.total,
          open: () => (isJob ? setDetail({ kind: 'job', id: w.id }) : isBooking ? setDetail({ kind: 'booking', id: w.id }) : setRecord({ kind: 'history', workshop: w })),
        };
      }),
    ...scopedSos.filter((r) => !r.cancelled || r.total > 0).map((r): CalendarItem => ({ id: r.id, at: r.completedAt, icon: r.breakdown.icon, title: `SOS · ${r.breakdown.label}`, sub: r.responder.name, amount: r.total, open: () => setRecord({ kind: 'sos', record: r }) })),
  ];

  // Whether the open list is empty: its message then fills the page, in the middle, as on Bids (the completed lists keep their cards above it, so theirs sits inline).
  const jobPartsTodo = useJobPartsToBuy();
  const martShown = (p: (typeof purchases)[number]) => orderTabOf(p.stage) === tab;
  const martEmpty = !purchases.some(martShown) && !(tab === 'current' && jobPartsTodo.length > 0);
  const activityEmpty =
    (kind === 'current' && ((currentKind === 'direct' && liveBookings.length === 0) || (currentKind === 'bids' && ongoing.length === 0) || currentKind === 'sos')) ||
    (kind === 'ended' && ((endedKind === 'direct' && endedBookings.length === 0) || (endedKind === 'bids' && cancelledJobs.length === 0) || (endedKind === 'sos' && sosCancelled.length === 0))) ||
    (kind === 'mart' && martEmpty);

  const spendRows = [
    { icon: '🛠️', label: 'ගරාජ රැකියා', count: closedJobs.length + collected.length, amount: jobsSpent + feesSpent, color: '#0e2a5c' },
    { icon: '🚨', label: 'SOS සේවා', count: sosRecords.length, amount: sosSpent, color: '#f43f5e' },
    { icon: '🛍️', label: 'OnMart', count: boughtParts.length, amount: partsSpent, color: MART_GREEN },
  ];

  return (
    <View style={styles.container}>
      {/* The header floats over the list (as on Bids): it folds in step with the scroll while the list under it keeps its place, so nothing jumps. */}
      <View style={styles.statsPinned} onLayout={(e) => {
        pinnedH.current = Math.round(e.nativeEvent.layout.height);
        // The list keeps room for the unfolded band only: folding must not move the list.
        if (foldAt.current < 0.001) setBandFull(pinnedH.current);
      }}>
      {/* The header's blue carries on behind the tab bar and the filter chips, ending straight under the chips. */}
      {/* The blue goes with the band: it fades away as the band folds, so no strip stays behind. */}
      {/* The band folds up as the page scrolls (the same as the Bids band), so the list gets the room. */}
      <Animated.View style={{ overflow: 'hidden' }}>
      <View onLayout={(e) => setBandH(Math.round(e.nativeEvent.layout.height))}>
      {/* The shared top of the page (the garage's Garage layout): title, calendar, the tabs, and the kind-of-record chips under them. */}
      {/* Under the tabs: the kind of record (bids, bookings, SOS), one always open, the number of each on its chip. */}
      {/* The garage's Jobs layout: the title row, then the pill tabs, then the filter chips, all on the same blue band. */}
      <Animated.View style={[styles.bandHead, { paddingTop: edge.interpolate({ inputRange: [0, 1], outputRange: [TOP_GAP, 12] }) }]}>
        {/* Scrolling folds the title row away: only the tabs and the chips stay pinned. */}
        <Animated.View style={{ overflow: 'hidden', opacity: edge.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), height: titleH ? edge.interpolate({ inputRange: [0, 1], outputRange: [titleH, 0] }) : undefined }}>
        <View style={styles.bandTitleRow} onLayout={(e) => setTitleH(Math.round(e.nativeEvent.layout.height))}>
          <Text style={styles.bandTitle} numberOfLines={1} accessibilityRole="header">Activity</Text>
          <VehicleChip onBlue />
          <Pressable style={styles.bandIcon} onPress={openActivityCalendar} hitSlop={8} accessibilityRole="button" accessibilityLabel="Open calendar">
            <CalendarGridIcon size={24} color="#ffffff" />
          </Pressable>
        </View>
        </Animated.View>
        <View style={styles.bandNav}>
          <SegmentTabs
            pills
            equal
            radius={12}
            items={[
              { id: 'current' as const, label: 'පවතින', count: ongoing.length + liveBookings.length },
              { id: 'done' as const, label: 'සම්පූර්ණ' },
              { id: 'ended' as const, label: 'අවලංගු' },
            ]}
            value={tab}
            onChange={(k) => {
              setKind(k);
              // Opening a tab lands on the chip that has something in it (the one with the notification), not an empty one.
              const counts = k === 'current' ? [ongoing.length, liveBookings.length, 0] : k === 'done' ? [doneJobs.length + history.length, doneBookings.length, sosRecords.length] : [cancelledJobs.length, endedBookings.length, sosCancelled.length];
              const ids = ['bids', 'direct', 'sos'] as const;
              const cur = k === 'current' ? currentKind : k === 'done' ? doneKind : endedKind;
              if (counts[ids.indexOf(cur)] > 0) return;
              const first = ids.find((_, i) => counts[i] > 0);
              if (first) (k === 'current' ? setCurrentKind : k === 'done' ? setDoneKind : setEndedKind)(first);
            }}
          />
        </View>
      </Animated.View>
      </View>
      </Animated.View>
        {/* The kinds of record sit on the page itself, under the blue band, as pills. */}
        <FoldingChips progress={edge} onHeight={setChipsH}>
          <FilterChips
            pill
            items={
              tab === 'current' ? withMart(kindItems([ongoing.length, liveBookings.length, 0]))
                : tab === 'done' ? withMart(kindItems([doneJobs.length + history.length, doneBookings.length, sosRecords.length]))
                : withMart(kindItems([cancelledJobs.length, endedBookings.length, sosCancelled.length]))
            }
            value={martOn ? 'mart' : tab === 'current' ? currentKind : tab === 'done' ? doneKind : endedKind}
            onChange={(id) => pickKind(id as 'bids' | 'direct' | 'sos' | 'mart' | null, tab === 'current' ? setCurrentKind : tab === 'done' ? setDoneKind : setEndedKind)}
          />
        </FoldingChips>
        <PinnedEdge progress={edge} />
      </View>
      <ScrollView
        ref={listRef}
        style={styles.flex1}
        onLayout={(e) => setListH(Math.round(e.nativeEvent.layout.height))}
        // Even a short list can scroll far enough to fold the header completely.
        contentContainerStyle={[styles.body, { paddingTop: bandFull + 12 }, activityEmpty ? [emptyPageBody, { paddingTop: bandFull + 22 }] : listH > 0 && { minHeight: listH + foldBy }]}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          // Straight from the offset (no thresholds), so the band moves with the finger.
          const fold = Math.min(1, Math.max(0, y / foldBy));
          foldAt.current = fold;
          edge.setValue(fold);
          onHeaderProgress?.(fold);
          if (settle.current) clearTimeout(settle.current);
          if (fold > 0.001 && fold < 0.999) settle.current = setTimeout(() => listRef.current?.scrollTo({ y: fold < 0.5 ? 0 : foldBy, animated: true }), 160);
        }}
      >


        {/* Money owed needs the owner's attention, so it comes before the spending summary. */}
        {kind === 'done' && <PayablesCard />}

        {kind === 'done' && <SpendCard total={totalSpent} rows={spendRows} owed={owed} still={payLate} />}

        {show('mart') && (
          <>
            {tab === 'current' && <JobPartsToBuy compact onOpenMart={onOpenMart} />}
            <OrdersList compact show={martShown} />
            {martEmpty && <EmptyPage icon="📦" title={tab === 'current' ? 'පවතින OnMart ඇණවුම් නැත' : tab === 'done' ? 'මිලදී ගත් කොටස් නැත' : 'අවලංගු OnMart ඇණවුම් නැත'} text={tab === 'current' ? 'වෙළඳසැලක කොටසක් වෙන් කළ විට එය මෙහි පෙන්වනු ඇත.' : tab === 'done' ? 'ඔබ මිලදී ගන්නා කොටස් මෙහි පෙන්වනු ඇත.' : 'අවලංගු කළ හෝ ආපසු දුන් ඇණවුම් මෙහි පෙන්වනු ඇත.'} post={tab === 'current' ? onOpenMart : undefined} postLabel="කොටසක් ඉල්ලන්න" />}
          </>
        )}

        {show('current') && (
          <>

        {/* Every booking that is on, together: the ones waiting for the garage first, then the confirmed ones. */}
        {/* Each kind of ongoing work has its own empty message: a card saying what shows here and when. */}
        {showCurrent('direct') && liveBookings.length > 0 && <TurnCount need={liveBookings.filter((b) => b.status === 'proposed' || !!needOf(workshops[b.id])).length} total={liveBookings.length} />}
        {showCurrent('direct') && (liveBookings.length > 0 ? [...pendingBookings, ...activeBookings].map(bookingCard) : <EmptyPage icon="📅" title="සක්‍රීය වෙන් කිරීම් නැත" text="ඔබ ගරාජයකට වෙන්කිරීමක් යැවූ විට එය මෙහි පෙන්වනු ඇත." link={onOpenHome ? { label: 'ගරාජයක් සොයන්න ›', onPress: onOpenHome } : undefined} {...otherVehicles} />)}
        {showCurrent('bids') && ongoing.length > 0 && <TurnCount need={ongoing.filter(({ job }) => !!needOf(workshops[job.id])).length} total={ongoing.length} />}
        {showCurrent('bids') && (ongoing.length > 0 ? ongoing.map(({ job, bid }) => bidCard(job, bid)) : <EmptyPage icon="🤝" title="සක්‍රීය ලංසු නැත" text="ඔබ ලංසුවක් පිළිගත් විට එම රැකියාව මෙහි පෙන්වනු ඇත." link={{ label: 'Bids බලන්න ›', onPress: onOpenBids }} {...otherVehicles} />)}
        {showCurrent('sos') && (
          <EmptyPage icon="🚨" title="සක්‍රීය SOS නැත" text="SOS ඉල්ලීමක් පිළිගත් විට එය මෙහි පෙන්වනු ඇත; අවසන් වූ විට ‘සම්පූර්ණ’ යටතට යයි." />
        )}

          </>
        )}

        {show('ended') && endedKind === 'direct' && endedBookings.length > 0 && <TurnCount ended total={endedBookings.length} />}
        {show('ended') && endedKind === 'direct' && (endedBookings.length > 0 ? endedBookings.map(bookingCard) : <EmptyPage icon="📅" title="අවලංගු වෙන්කිරීම් නැත" text="අවලංගු වූ හෝ ප්‍රතික්ෂේප වූ වෙන්කිරීම් මෙහි පෙන්වනු ඇත." />)}
        {show('ended') && endedKind === 'bids' && cancelledJobs.length > 0 && <TurnCount ended total={cancelledJobs.length} />}
        {show('ended') && endedKind === 'bids' && (cancelledJobs.length > 0 ? cancelledJobs.map(({ job, bid }) => bidCard(job, bid)) : <EmptyPage icon="🤝" title="අවලංගු ලංසු නැත" text="අවලංගු වූ ලංසු රැකියා මෙහි පෙන්වනු ඇත." />)}
        {show('ended') && endedKind === 'sos' && sosCancelled.length === 0 && <EmptyPage icon="🚨" title="අවලංගු SOS නැත" text="අවලංගු වූ SOS ඉල්ලීම් මෙහි පෙන්වනු ඇත." />}
        {show('ended') && endedKind === 'sos' && sosCancelled.length > 0 && <TurnCount ended total={sosCancelled.length} />}
        {show('ended') && endedKind === 'sos' && sosCancelled.map((r) => {
          const c = r.cancelled!;
          const open = () => setRecord({ kind: 'sos', record: r });
          return (
            <SwipeCard key={r.id} style={[styles.card, styles.cardDone, styles.edgeSos]} onOpen={open}>
              <Pressable style={styles.cardInner} onPress={open} accessibilityLabel={`Cancelled SOS ${r.breakdown.label}`}>
                <PostHead
                  bleed={5}
                  photo={<View style={styles.sosIcon}>{r.breakdown.id && BREAKDOWN_IMAGES[r.breakdown.id] ? <Image source={BREAKDOWN_IMAGES[r.breakdown.id]} style={styles.sosImage} resizeMode="contain" /> : <Text style={styles.sosIconText}>{r.breakdown.icon}</Text>}</View>}
                  name={r.responder.name}
                  meta={`${r.responder.mechanic} · ${formatDate(new Date(r.completedAt))}`}
                  kind="sos"
                />
                <PostBody price={money(r.total)} vehicle={vehicles.find((x) => x.plate === r.vehiclePlate) ?? { type: 'Sedan', name: r.vehicleName, plate: r.vehiclePlate }} kind="sos" subject={`SOS · ${r.breakdown.label}`}>
                  <Text style={[styles.statusText, { color: Colors.errorText }]}>{c.by === 'garage' ? '✕ ගරාජයට පැමිණිය නොහැකි විය' : '✕ ඔබ අවලංගු කළා'}</Text>
                  <TxnTag kind="SOS" source={r.id} />
                </PostBody>
                <View style={styles.divider} />
                <Text style={styles.sub}>{sosCancelNote(r)}</Text>
                {!!r.payment && !r.payAnswer && <Text style={[styles.statusText, { color: Colors.warning }]}>💰 ගෙවීම් සටහන තහවුරු කරන්න</Text>}
              </Pressable>
            </SwipeCard>
          );
        })}

        {kind === 'done' && doneKind === 'sos' && sosRecords.length === 0 && (
          <EmptyPage inline icon="🚨" title="SOS සේවා නැත" text="සම්පූර්ණ කළ SOS සේවා මෙහි වාර්තා වේ." />
        )}
        {showDone('sos') && sosRecords.length > 0 && (
          <>
            {sosRecords.map((r) => (
              <SwipeCard key={r.id} style={[styles.card, styles.cardDone, styles.edgeSos]} onOpen={() => setRecord({ kind: 'sos', record: r })}>
              <Pressable style={styles.cardInner} onPress={() => setRecord({ kind: 'sos', record: r })} accessibilityLabel={`SOS record ${r.breakdown.label}`}>
                <PostHead
          bleed={5}
                  photo={
                    <View style={styles.sosIcon}>{r.breakdown.id && BREAKDOWN_IMAGES[r.breakdown.id] ? <Image source={BREAKDOWN_IMAGES[r.breakdown.id]} style={styles.sosImage} resizeMode="contain" /> : <Text style={styles.sosIconText}>{r.breakdown.icon}</Text>} </View>
                  }
                  name={r.responder.name}
                  meta={`${r.responder.mechanic} · ${formatDate(new Date(r.completedAt))}`}
                  kind="sos"
                />
                <PostBody price={money(r.total)} vehicle={vehicles.find((x) => x.plate === r.vehiclePlate) ?? { type: 'Sedan', name: r.vehicleName, plate: r.vehiclePlate }} kind="sos" subject={`SOS · ${r.breakdown.label}`}>
                  <View style={styles.rowBetween}>
                    <RatingLine rating={r.rating} />
                    <View style={[styles.status, styles.statusDone]}>
                      <Text style={[styles.statusText, { color: Colors.success }]}>✓ සම්පූර්ණයි</Text>
                    </View>
                  </View>
                  <TxnTag kind="SOS" source={r.id} />
                  {!!r.payment && !r.payAnswer && <Text style={[styles.statusText, { color: Colors.warning }]}>💰 ගෙවීම් සටහන තහවුරු කරන්න</Text>}
                </PostBody>
                <View style={styles.divider} />
                <Text style={styles.sub} numberOfLines={2}>
                  📍 {r.address}
                </Text>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={[styles.sub, styles.flex1]} numberOfLines={2}>
                    පැමිණීම {money(r.fees.callout)} · අලුත්වැඩියා {money(r.fees.repair)}
                    {r.fees.part ? ` · ${r.fees.part.name} ${money(r.fees.part.amount)}` : ''}
                  </Text>
                  <Text style={[styles.sub, { color: Colors.warning }]}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</Text>
                </View>
              </Pressable>
              </SwipeCard>
            ))}
          </>
        )}

        {show('done') && (
          <>
        {showDone('direct') && (doneBookings.length > 0 ? doneBookings.map(bookingCard) : <EmptyPage inline icon="📅" title="සම්පූර්ණ වෙන්කිරීම් නැත" text="අවසන් වූ වෙන්කිරීම් මෙහි පෙන්වනු ඇත." />)}
        {showDone('bids') && doneJobs.map(({ job, bid }) => bidCard(job, bid))}
        {showDone('bids') && doneJobs.length === 0 && history.length === 0 && <EmptyPage inline icon="🤝" title="සම්පූර්ණ රැකියා නැත" text="අවසන් වූ රැකියා මෙහි පෙන්වනු ඇත." />}
        {showDone('bids') && history.map((w) => (
          <SwipeCard key={w.id} style={[styles.card, styles.cardDone, styles.edgeBid]} onOpen={() => setRecord({ kind: 'history', workshop: w })}>
          <Pressable style={styles.cardInner} onPress={() => setRecord({ kind: 'history', workshop: w })} accessibilityLabel={`Past job ${w.title ?? categoryInfo(w.categoryId).name}`}>
            <PostHead
          bleed={5}
              photo={<CategoryPhoto categoryId={w.categoryId} size={48} />}
              name={w.garageName}
              garage={{ id: w.garageId, name: w.garageName }}
              meta={formatDate(new Date(w.progress.closedAt ?? 0))}
            />
            <PostBody price={money(w.progress.handover?.bill.total ?? 0)} vehicle={w.vehicleId ? findVehicle(w.vehicleId) : undefined} kind="bid" subject={w.title ?? categoryInfo(w.categoryId).name}>
              <GridRow left={<RatingLine rating={w.review?.rating} onRate={() => setRating(w)} />} right={<DoneTag />} />
            </PostBody>
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <Text style={[styles.sub, styles.flex1]} numberOfLines={1}>
                {warrantyText(w.id, w.warrantyMonths)}
              </Text>
              <View style={styles.linkRow}>
                <Text style={styles.link}>විස්තර ›</Text>
              </View>
            </View>
          </Pressable>
          </SwipeCard>
        ))}
          </>
        )}
      </ScrollView>
      <OwnerDetailView target={detailTarget} onClose={() => setDetail(null)} />
      <RecordDetailView target={record} onClose={() => setRecord(null)} />
      <RatingSheet workshop={rating} onClose={() => setRating(null)} />
      <ActivityCalendar visible={calOpen} onClose={() => setCalOpen(false)} items={calendarItems} />
    </View>
  );
};

/** A plain count above a list, as Bids has one: what waits for the owner and what the garage is doing, or how many ended. */
const TurnCount: React.FC<{ need?: number; total: number; ended?: boolean }> = ({ need = 0, total, ended }) => {
  const rest = total - need;
  const text = ended ? `අවලංගු ${total} ක්` : need > 0 ? `ඔබ තීරණය කළ යුතු ${need} ක්${rest > 0 ? ` · ගරාජය සමඟ ${rest} ක්` : ''}` : `${total} ක් ගරාජය සමඟ · ඔබට කළ යුත්තක් නැත`;
  return <Text style={styles.turnCount} accessibilityRole="header">{text}</Text>;
};

const Stat: React.FC<{ value: string; label: string; color: string }> = ({ value, label, color }) => (
  <View style={styles.stat}>
    <Text style={[styles.statValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = themedStyles(() => StyleSheet.create({
  // Transparent: the rounded sheet in App.tsx supplies the background.
  container: { flex: 1 },
  swipeWrap: { borderRadius: 26 },
  flex1: { flex: 1 },
  selfCenter: { alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  // Room under the last card for the floating OnChat button as well as the tab bar: its details link must stay tappable.
  body: { paddingHorizontal: 12, paddingTop: 0, gap: 12, paddingBottom: 150 },
  // Opaque and full width (the negative margin cancels the body padding), so the lists scroll underneath it.
  bandHead: { paddingTop: TOP_GAP, paddingHorizontal: 10, paddingBottom: 6, backgroundColor: pageHeaderBlue().from },
  bandTitleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8, paddingBottom: 14, minHeight: 44 },
  bandIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  bandTitle: { flex: 1, fontSize: 19, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
  bandNav: { marginBottom: 10 },
  chipStrip: { backgroundColor: pageBg(), paddingBottom: 8 },
  statsPinned: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 40 },
  pinnedBand: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: pageHeaderBlue().from },
  // The short OnChat icon inside the filter card, on its right side.
  pinnedChat: { position: 'absolute', right: 8, bottom: -12 },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 22,
    borderWidth: getThemeMode() === 'dark' ? 1 : 0,
    borderColor: Colors.borderColor,
    backgroundColor: Colors.bgCard,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
  },
  statValue: { fontSize: 15, fontFamily: FONTS.titleBold },
  statLabel: { fontSize: 10, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
  // The plain count above a list: the same 13px semi-bold muted line as Bids' "ලංසු N ක් ලැබී ඇත".
  turnCount: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 12, paddingTop: 4 },
  // Same heading style as the Home screen's sections.
  sectionLabel: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 10 },
  // Soft shadow instead of an outline (an outline only on dark, where a shadow would not show), like Home and Bids.
  // PickMe look: a roomy white card with big round corners, no hard outline and a soft wide shadow.
  // Home's card look: white with a light edge and a soft blue shadow.
  card: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? '#1f2c44' : '#eaf1fc', borderRadius: 26, paddingVertical: 16, paddingHorizontal: 8, gap: 12, shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.16, shadowRadius: 22, elevation: 6 },
  cardOngoing: {},
  // A coloured edge by the kind of job: bids blue, bookings green, SOS red.
  edgeBid: { borderWidth: 1, borderColor: '#d6e4fa' },
  edgeSos: { borderWidth: 1, borderColor: '#fecaca' },
  // A finished job: a little tighter, and the price in green.
  cardDone: { paddingVertical: 16, paddingHorizontal: 8, gap: 12 },
  priceDone: { color: Colors.textSoft },
  segment: { flexDirection: 'row', gap: 6, marginTop: 14 },
  segItem: { flex: 1, height: 40, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, overflow: 'visible', borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
  segItemOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e8edf8', borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#c3cde3' },
  segText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  segTextOn: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  badge: { position: 'absolute', top: -9, right: 8, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e2a5c', borderWidth: 2, borderColor: pageBg() },
  badgeGood: {},
  badgeText: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  kindChips: { gap: 10, paddingTop: 14, paddingRight: 16 },
  subBadge: { position: 'absolute', top: -9, right: 4, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e2a5c', borderWidth: 2, borderColor: pageBg() },
  subBadgeText: { fontSize: 10, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  kindChipOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e8edf8', borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#c3cde3' },
  subChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 32, borderRadius: 8, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
  kindChipText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
  kindChipTextOn: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  // Keeps the heading clear of the icons in the card's top right corner.
  // The tappable body of a swipeable card: it lays its rows out the way the card itself does.
  cardInner: { gap: 12 },
  textClear: { paddingRight: 112 },
  sosIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
  sosIconText: { fontSize: 22 },
  sosImage: { width: 46, height: 46 },
  // A finished job's heading row (beside the icon in the corner), with a full-width line under it.
  headRow: { minHeight: 52, justifyContent: 'center', paddingRight: 68 },
  divider: { height: 1, backgroundColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0' },
  // Home's blue for the headline of a card; the dark theme keeps its own text colour.
  title: { fontSize: 15, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? Colors.textSoft : '#0e2a5c', lineHeight: 22 },
  sub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2, lineHeight: 19 },
  link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  right: { alignItems: 'flex-end', gap: 5 },
  garageLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  iconRow: { position: 'absolute', top: 6, right: 8, zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Room under the icons that sit in the card's corner.
  rightIcons: { paddingTop: 56 },
  price: { fontSize: 16, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? Colors.textSoft : '#0e2a5c' },
  kindTag: { paddingHorizontal: 10, height: 24, justifyContent: 'center', borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e8edf8' },
  kindTagText: { fontSize: 11, fontWeight: '700', color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
  status: { paddingHorizontal: 10, minHeight: 24, paddingVertical: 3, justifyContent: 'center', borderRadius: 12 },
  statusOngoing: { backgroundColor: 'rgba(245, 158, 11, 0.12)' },
  statusDone: { backgroundColor: 'rgba(16, 185, 129, 0.16)', borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.35)' },
  statusText: { fontSize: 11, fontFamily: FONTS.bodySemiBold },
}));

const ratingStyles = themedStyles(() =>
  StyleSheet.create({
    on: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 18 },
    chip: { alignSelf: 'flex-start', marginTop: 3, paddingHorizontal: 8, height: 20, borderRadius: 10, justifyContent: 'center', backgroundColor: Colors.subtleFill },
    chipText: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
