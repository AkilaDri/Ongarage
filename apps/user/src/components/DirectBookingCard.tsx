import { INSPECTION_FEE, GridRow, MoneyText, workshopBill } from '@ongarage/shared';
import { DoneTag, StoppedTag, PostBody, PostHead, PriceText } from './PostCard';
import { WorkTimer } from './WorkTimer';
import { WaitingDots } from './WaitingDots';
import { elevation1, outline } from '../utils/material';
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, categoryInfo, Colors, directionsUrl, FONTS, getThemeMode, themedStyles, vehicleIcon } from '@ongarage/shared';
import { useBookings } from '../context/BookingsContext';
import { useVehicles } from '../context/VehiclesContext';
import { useWorkshops } from '../context/WorkshopContext';
import { FlowButton } from './FlowButton';
import { WorkshopTracker } from './workshop/WorkshopTracker';
import { useOwnerNeed } from '../utils/jobParts';
import { awaitingCollection } from '../utils/ownerNeed';
import { RatingSheet } from './workshop/RatingSheet';
import { CategoryPhoto } from './home/CategoryPhoto';
import { VehicleBlock } from './VehicleBlock';
import { useUserLocation } from '../context/LocationContext';
import { countdown, formatDate, formatTime, money } from '../utils/format';
import type { DirectBooking } from '../types';

const ENDED = { declined: 'ප්‍රතික්ෂේප විය', expired: 'ගරාජය පිළිතුරු දුන්නේ නැත', cancelled: 'ඔබ අවලංගු කළා' } as const;

/** A direct booking as the owner follows it: waiting, a proposed time, confirmed, or ended. */
export const DirectBookingCard: React.FC<{ booking: DirectBooking; onBookAgain: (b: DirectBooking) => void; onOpen?: () => void }> = ({ booking: b, onBookAgain, onOpen }) => {
  const { acceptProposal, declineProposal, cancelBooking } = useBookings();
  const { findVehicle } = useVehicles();
  const { workshops } = useWorkshops();
  const needOf = useOwnerNeed();
  const user = useUserLocation();
  const [now, setNow] = useState(Date.now());
  const [rating, setRating] = useState(false);
  useEffect(() => {
    if (b.status !== 'requested') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [b.status]);

  const cat = categoryInfo(b.categoryId);
  const v = findVehicle(b.vehicleId);
  const ended = b.status === 'declined' || b.status === 'expired' || b.status === 'cancelled';
  // A confirmed job the owner cancelled with the garage reads as ended too.
  const cancelledJob = !!workshops[b.id]?.progress.cancelled;
  // Once the garage has the vehicle, the workshop steps replace the "how to get there" details.
  const started = (workshops[b.id]?.progress.stage ?? 'booked') !== 'booked';
  // A finished job shows just its card: the step-by-step tracker is for running work (the details view has it all).
  const w = workshops[b.id];
  // Stopped at the report: only the inspection fee is due, and there is no repair to rate.
  const stopped = w?.progress.stage === 'declined';
  // Once the owner has approved the report (or the bill is final), the card shows the approved total, not the estimate.
  const approvedTotal = w && (w.progress.decision || w.progress.handover) ? (w.progress.handover?.bill.total ?? workshopBill(w.agreedPrice, w.progress).total) : null;
  const priceText = stopped ? money(INSPECTION_FEE) : approvedTotal !== null ? money(approvedTotal) : b.estimate ? money(b.estimate - (b.discount ?? 0)) : b.proposal ? money(b.proposal.estimate) : '—';
  const finishedJob = (w?.progress.stage === 'declined' && !awaitingCollection(w)) || (w?.progress.stage === 'closed' && !!w.acknowledged);
  // A running job (step bar) or a finished one shows its price on a line of its own; the other states keep it on the vehicle line.
  const doneOk = finishedJob && !cancelledJob;
  const runningJob = b.status === 'confirmed' && !!b.scheduledAt && started && !finishedJob;
  const media = [b.photos.length && `📷 ${b.photos.length}`, b.voiceNotes.length && `🎙️ ${b.voiceNotes.length}`].filter(Boolean).join('  ');

  return (
    <View style={[styles.card, { borderWidth: 1, borderColor: getThemeMode() === 'dark' ? '#1f2c44' : '#f3f4f6' }, b.status === 'confirmed' && styles.confirmed, b.status === 'proposed' && styles.proposed, (ended || cancelledJob) && styles.ended, finishedJob && !cancelledJob && styles.done]}>
      {/* Laid out like a Facebook post (the same as the garage app's cards): the picture, the garage and its tag, the date, the price with three dots; the vehicle line and the subject under. */}
      <PostHead
        bleed={13}
        photo={<CategoryPhoto categoryId={b.categoryId} size={48} />}
        name={b.garage.name}
        garage={{ id: b.garage.id, name: b.garage.name }}
        meta={`${formatDate(b.scheduledAt ?? b.preferredAt)} · ${formatTime(b.scheduledAt ?? b.preferredAt)}`}
        // The owner's turn: a time the garage proposed, or something a running job asks for.
        attentionBleed={8}
        attention={!cancelledJob && (b.status === 'proposed' || (!finishedJob && !!needOf(w)))}
      />
      <PostBody bleed={8} price={priceText} swap={runningJob} vehicle={v} kind="direct" subject={`${cat.name}${b.service ? ` · ${b.service}` : ''}`} onPress={onOpen} status={w?.progress.workStartedAt && !doneOk ? <WorkTimer startedAt={w.progress.workStartedAt} endedAt={w.progress.handover?.readyAt} /> : undefined}>
        {doneOk && (
          <GridRow
            left={
              stopped ? (
                <Text style={styles.sub}>පරීක්ෂා ගාස්තුව පමණයි</Text>
              ) : workshops[b.id]?.review?.rating ? (
                <Text style={styles.rating}>
                  {'★'.repeat(Math.round(workshops[b.id]!.review!.rating))}
                  {'☆'.repeat(5 - Math.round(workshops[b.id]!.review!.rating))} {workshops[b.id]!.review!.rating.toFixed(1)}
                </Text>
              ) : w ? (
                <Pressable style={styles.rateChip} onPress={() => setRating(true)} hitSlop={6} accessibilityLabel="Rate this job">
                  <Text style={styles.rateChipText}>☆ Rate</Text>
                </Pressable>
              ) : null
            }
            right={stopped ? <StoppedTag /> : <DoneTag />}
          />
        )}
      </PostBody>
      <View style={styles.divider} />

      {b.status === 'requested' && (
        <View style={styles.rowBetween}>
          <View style={[styles.timeChip, b.respondBy - now < 3600000 && styles.timeChipRed]} accessibilityLabel="Time left for the garage to answer">
            <WaitingDots color={b.respondBy - now < 3600000 ? '#b91c1c' : '#b45309'} />
            <Text style={[styles.timeChipText, b.respondBy - now < 3600000 && styles.timeChipTextRed]} numberOfLines={1}>පිළිතුරු බලයි · {countdown(b.respondBy - now)}</Text>
          </View>
          <Pressable onPress={() => cancelBooking(b.id)} hitSlop={6}>
            <Text style={styles.cancel}>අවලංගු කරන්න</Text>
          </Pressable>
        </View>
      )}

      {b.status === 'proposed' && b.proposal && (
        <>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>
              🕘 {b.garage.name} යෝජනා කරයි: {formatDate(b.proposal.at)} · {formatTime(b.proposal.at)}
            </Text>
            <Text style={styles.sub}>
              ඔබ ඉල්ලුවේ {formatDate(b.preferredAt)} · {formatTime(b.preferredAt)} · ~{money(b.proposal.estimate)}
            </Text>
          </View>
          <View style={styles.actions}>
            <View style={styles.flex1}>
              <FlowButton label="වෙනත් ගරාජයක්" variant="ghost" onPress={() => declineProposal(b.id)} />
            </View>
            <View style={styles.flex1}>
              <FlowButton label="පිළිගන්න" variant="success" onPress={() => acceptProposal(b.id)} />
            </View>
          </View>
        </>
      )}

      {runningJob && <WorkshopTracker id={b.id} />}

      {b.status === 'confirmed' && b.scheduledAt && !started && (
        <>
          <WorkshopTracker id={b.id} />
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={[styles.state, { color: Colors.successText }]}>
              ✓ තහවුරුයි · {formatDate(b.scheduledAt)} · {formatTime(b.scheduledAt)}
            </Text>
            {approvedTotal !== null ? <MoneyText icon style={styles.price}>{money(approvedTotal)}</MoneyText> : !!b.estimate && <MoneyText icon style={styles.price}>~{money(b.estimate - (b.discount ?? 0))}</MoneyText>}
          </View>
          {!!b.discount && !!b.offer && <Text style={styles.sub}>{b.offer.icon} {b.offer.title} · −{money(b.discount)}</Text>}
          <View style={styles.divider} />
          <View style={styles.box}>
            <Text style={styles.boxTitle}>{b.doorstep ? '🚛 ගරාජය ඔබ වෙත පැමිණේ' : `🏠 ${b.garage.address}`}</Text>
            <Text style={styles.sub}>
              {b.doorstep ? 'පැමිණීමට පෙර අමතයි.' : b.garage.phone}
              {b.garageNote ? ` · “${b.garageNote}”` : ''}
            </Text>
          </View>
          {!b.doorstep && <ActionButton label="දිශාවන්" icon="🗺️" variant="primary" compact onPress={() => Linking.openURL(directionsUrl(b.garage.coords, user.coords))} />}
        </>
      )}

      {ended && (
        <View style={styles.rowBetween}>
          <Text style={[styles.state, { color: Colors.textMuted }]}>
            ✕ {ENDED[b.status as keyof typeof ENDED]}
            {b.declineReason ? ` — ${b.declineReason}` : ''}
          </Text>
          {b.status !== 'cancelled' && (
            <Pressable onPress={() => onBookAgain(b)} hitSlop={6}>
              <Text style={styles.link}>වෙනත් ගරාජයක් ›</Text>
            </Pressable>
          )}
        </View>
      )}

      {!!media && !ended && <View style={styles.divider} />}
      {!!media && !ended && <Text style={styles.sub}>{media}</Text>}
      <RatingSheet workshop={rating && w ? w : null} onClose={() => setRating(false)} />
      {/* The details link sits in the card's bottom right corner. */}
      {!!onOpen && (
        <View style={styles.detailsCorner}>
          <Pressable onPress={onOpen} hitSlop={8} accessibilityLabel="Booking details">
            <Text style={styles.link}>විස්තර ›</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    // Keeps the heading clear of the icons in the card's top right corner.
    textClear: { paddingRight: 112 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    garageLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    iconRow: { position: 'absolute', top: 6, right: 8, zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: 8 },
    // Room under the icons that sit in the card's corner.
    tagColIcons: { paddingTop: 56 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    detailsCorner: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 22 },
    // A finished job's heading row (beside the icon in the corner), with a full-width line under it.
    rating: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 18 },
    rateChip: { alignSelf: 'flex-start', marginTop: 3, paddingHorizontal: 8, height: 20, borderRadius: 10, justifyContent: 'center', backgroundColor: Colors.subtleFill },
    rateChipText: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    headRow: { minHeight: 52, justifyContent: 'center', paddingRight: 68 },
    divider: { height: 1, backgroundColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0' },
    actions: { flexDirection: 'row', gap: 8 },
    card: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? '#1f2c44' : '#f3f4f6', borderRadius: 26, padding: 16, gap: 12, shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.16, shadowRadius: 22, elevation: 6 },
    // A state that needs the owner's eye keeps a coloured outline in either theme.
    confirmed: { borderWidth: 1, borderColor: getThemeMode() === 'dark' ? '#1f2c44' : '#f3f4f6' },
    proposed: { borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.55)' },
    ended: { opacity: 0.7 },
    // A finished job: a tighter card.
    done: { padding: 16, gap: 12 },
    title: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textSoft, lineHeight: 22 },
    sub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2, lineHeight: 19 },
    hint: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    tagCol: { alignItems: 'flex-end', gap: 4 },
    tag: { paddingHorizontal: 6, height: 18, justifyContent: 'center', borderRadius: 6, backgroundColor: 'rgba(16, 185, 129, 0.12)' },
    tagText: { fontSize: 11.5, fontWeight: '700', color: Colors.successText },
    state: { flex: 1, fontSize: 12.5, fontFamily: FONTS.bodySemiBold },
    waiting: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    waitingText: { flexShrink: 1 },
    price: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textSoft },
    box: { padding: 12, borderRadius: 12, backgroundColor: Colors.subtleFill, gap: 2 },
    boxTitle: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    timeChip: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    timeChipRed: { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
    timeChipText: { flexShrink: 1, fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    timeChipTextRed: { color: '#b91c1c' },
    cancel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
  })
);
