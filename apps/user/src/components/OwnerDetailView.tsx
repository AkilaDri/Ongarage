import { agreedBidWarranty } from '../utils/bidDeal';
import { useBidPrice } from './useBidPrice';
import { INSPECTION_FEE, LkPlate, MoneyText, workshopBill } from '@ongarage/shared';
import { CategoryPhoto } from './home/CategoryPhoto';
import { FlowButton } from './FlowButton';
import { Sheet } from './Sheet';
import { garageForBid } from './GarageReviewsSheet';
import { GARAGE_COVERS } from '../constants/home';
import { useChat } from '../context/chatApi';
import { MOCK_GARAGES } from '../constants/mockData';
import { getThemeMode } from '@ongarage/shared';
import { elevation1, outline } from '../utils/material';
import { EmptyPage } from './EmptyPage';
import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  categoryInfo,
  Colors,
  directionsUrl,
  FONTS,
  GlassIcon,
  GoogleMap,
  LevelBadge,
  PhotoStrip,
  themedStyles,
  vehicleIcon,
  VoiceNotePlayer,
  zoomToFit,
  type Bid,
  type RepairJob,
  type VoiceNote,
} from '@ongarage/shared';
import { biddingEndsAt, lowestBidId } from '../context/BidsContext';
import { useBookings } from '../context/BookingsContext';
import { useVehicles } from '../context/VehiclesContext';
import { useWorkshops } from '../context/WorkshopContext';
import { WorkshopTracker } from './workshop/WorkshopTracker';
import { useUserLocation } from '../context/LocationContext';
import { sparePartLabel } from '../constants/labels';
import { CountLabel, DetailFrame, RowsToggle, SubjectCard, TimeChip, TimeRow, useDetailFade } from './DetailFrame';
import { ChatButton } from './ChatButton';
import { CompletedRecord } from './CompletedRecord';
import { TxnTag } from './TxnTag';
import { ago, countdown, formatDate, formatTime, money } from '../utils/format';
import type { DirectBooking } from '../types';
import { ProfileName } from './ProfileName';

export type OwnerDetailTarget = { kind: 'job'; job: RepairJob } | { kind: 'booking'; booking: DirectBooking };

const MAP_H = 100;
const BOOKING_STATUS: Record<DirectBooking['status'], { label: string; color: () => string }> = {
  requested: { label: 'ගරාජයේ පිළිතුර බලාපොරොත්තුවෙන්', color: () => Colors.warning },
  proposed: { label: 'ගරාජය වෙනත් වේලාවක් යෝජනා කළා', color: () => Colors.warning },
  confirmed: { label: 'තහවුරුයි', color: () => Colors.successText },
  declined: { label: 'ප්‍රතික්ෂේප විය', color: () => Colors.textMuted },
  expired: { label: 'ගරාජය පිළිතුරු දුන්නේ නැත', color: () => Colors.textMuted },
  cancelled: { label: 'ඔබ අවලංගු කළා', color: () => Colors.textMuted },
};

/**
 * Everything about one of the owner's jobs or bookings: what they sent (photos, voice
 * notes, description), who is involved and what happens next. Opens with the same
 * cross-dissolve as the garage app's job details, from a swiped card.
 */
export const OwnerDetailView: React.FC<{
  target: OwnerDetailTarget | null;
  onClose: () => void;
  /** Posted jobs: accept a bid (the screen asks for confirmation). */
  onAcceptBid?: (job: RepairJob, bid: Bid) => void;
  /** Posted jobs with no bids: edit and post again. */
  onRepublish?: (job: RepairJob) => void;
}> = ({ target, onClose, onAcceptBid, onRepublish }) => {
  const { findVehicle } = useVehicles();
  const { workshops } = useWorkshops();
  const user = useUserLocation();
  const priceOf = useBidPrice();
  const { acceptProposal, declineProposal, cancelBooking } = useBookings();
  const chat = useChat();
  const [shown, setShown] = useState<OwnerDetailTarget | null>(target);
  const [now, setNow] = useState(Date.now());

  // Fade in / out only when a different job or booking opens or it closes, not whenever the parent
  // passes a new (equal) target object; live changes just refresh what is shown.
  const targetKey = target ? `${target.kind}:${target.kind === 'job' ? target.job.id : target.booking.id}` : null;
  useEffect(() => {
    if (target) setShown(target);
  }, [target]);

  const { mounted, fade } = useDetailFade(targetKey);

  const [showOthers, setShowOthers] = useState(false);
  const [cancelAsk, setCancelAsk] = useState(false);
  const [rowsView, setRowsView] = useState(false);
  // Each time the view opens, the other bids start folded.
  useEffect(() => {
    if (!mounted) setShowOthers(false);
  }, [mounted]);
  useEffect(() => {
    if (!mounted) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [mounted]);

  if (!mounted || !shown) return null;


  const job = shown.kind === 'job' ? shown.job : null;
  const booking = shown.kind === 'booking' ? shown.booking : null;
  const categoryId = job?.categoryId ?? booking!.categoryId;
  const cat = categoryInfo(categoryId);
  const vehicle = findVehicle(job?.vehicleId ?? booking!.vehicleId);
  const photos = (job ? job.photos : booking!.photos) ?? [];
  const voices: VoiceNote[] = (job ? job.voiceNotes : booking!.voiceNotes) ?? [];
  const description = job?.description ?? booking!.description;

  const close = (then?: () => void) => () => {
    onClose();
    then?.();
  };

  // ---------- Posted job ----------
  // What is to be decided comes first: how long is left, then the bids drawn as on the Bids tab. The map and what the owner sent are reference, so they follow.
  const jobBody = (j: RepairJob) => {
    const sorted = [...j.bids].sort((a, b) => priceOf(a) - priceOf(b));
    const lowest = lowestBidId(j.bids, priceOf);
    const accepted = j.bids.find((b) => b.id === j.acceptedBidId);
    const open = !j.acceptedBidId && now < biddingEndsAt(j);
    const others = accepted ? sorted.filter((b) => b.id !== accepted.id) : [];
    const shownBids = accepted ? [accepted, ...(showOthers ? others : [])] : sorted;
    const left = biddingEndsAt(j) - now;
    return (
      <>
        {!j.acceptedBidId && (
          <TimeRow right={j.bids.length > 1 ? <RowsToggle on={rowsView} onPress={() => setRowsView((v) => !v)} what="bids" /> : undefined}>
            <TimeChip label="Time left for bids" urgent={!open || left < 3600000} text={open ? `⏱️ ${countdown(left)} ඉතිරියි` : '⏱️ ලංසු කාලය අවසන්'} />
          </TimeRow>
        )}
        {j.bids.length === 0 ? (
          <EmptyPage inline icon="📥" title="තවම ලංසු නැත" text="ළඟම ගරාජවලට ඔබගේ රැකියාව පෙනේ; ලංසු ලැබුණු විට මෙහි පෙන්වයි." />
        ) : (
          <>
            <CountLabel text={accepted ? 'ඔබ තෝරා ගත් ලංසුව' : `ලංසු ${j.bids.length} ක් ලැබී ඇත · තෝරන්න`} />
            {shownBids.map((b) => {
              const isAccepted = b.id === j.acceptedBidId;
              const isLowest = b.id === lowest;
              const garage = garageForBid(b);
              // Rows: one line each (name, rating and distance, the price as the accept button), as on the Bids page.
              if (rowsView && !j.acceptedBidId) {
                return (
                  <View key={b.id} style={[styles.bidRow, isLowest && styles.bidRowLowest]} accessibilityLabel={`${b.garageName} bid`}>
                    <View style={styles.flex1}>
                      <ProfileName garage={garageForBid(b)}  style={styles.bidRowName} numberOfLines={2}>{b.garageName}</ProfileName>
                      <Text style={styles.bidRowSub} numberOfLines={1}>★ {b.rating.toFixed(1)} ({b.reviews}) · {b.distanceKm} km{isLowest && j.bids.length > 1 ? ' · 💰 අඩුම' : ''}</Text>
                    </View>
                    {onAcceptBid && (
                      <Pressable style={[styles.bidRowPrice, isLowest && styles.bidRowPriceLowest]} onPress={close(() => onAcceptBid(j, b))} accessibilityRole="button" accessibilityLabel={`Accept the bid of ${b.garageName} for ${money(priceOf(b, j))}`}>
                        <Text style={styles.bidRowPriceText}>{money(priceOf(b, j))}</Text>
                      </Pressable>
                    )}
                  </View>
                );
              }
              return (
                <View key={b.id} style={[styles.bidCard, (isAccepted || (!j.acceptedBidId && isLowest)) && styles.bidCardBest, !!accepted && !isAccepted && styles.dim]}>
                  <View style={styles.bidHead}>
                    <Image source={GARAGE_COVERS[garage.id]} style={styles.avatar} accessibilityLabel={`${b.garageName} photo`} />
                    <View style={styles.flex1}>
                      <ProfileName garage={garageForBid(b)}  style={styles.bidName}>{b.garageName}</ProfileName>
                      <Text style={styles.bidRating}>
                        <Text style={styles.stars}>{'★'.repeat(Math.round(b.rating))}{'☆'.repeat(5 - Math.round(b.rating))}</Text> {b.rating.toFixed(1)} ({b.reviews})
                      </Text>
                    </View>
                    {!!b.level && <LevelBadge level={b.level} compact />}
                  </View>
                  <View style={styles.priceLine}>
                    <MoneyText icon style={styles.bidPrice}>{money(priceOf(b, j))}</MoneyText>
                    {!j.acceptedBidId && isLowest && j.bids.length > 1 && (
                      <View style={styles.lowTag}><Text style={styles.lowTagText}>අඩුම මිල</Text></View>
                    )}
                  </View>
                  {!!b.travelFee && <Text style={styles.meta}>ගමන් ගාස්තුව {money(b.travelFee)} ඇතුළුව (රැකියාව {money(priceOf(b, j) - b.travelFee)})</Text>}
                  <Text style={styles.facts}>🛡️ මාස {agreedBidWarranty(j, b)} වගකීම · ⏱️ පැය {b.estHours}</Text>
                  <Text style={styles.meta}>📍 {b.distanceKm} km · {ago(now - b.submittedAt)}</Text>
                  {!j.acceptedBidId && onAcceptBid && (
                    <FlowButton label="මෙම ලංසුව පිළිගන්න" icon="✓" variant={isLowest ? 'success' : 'primary'} onPress={close(() => onAcceptBid(j, b))} />
                  )}
                </View>
              );
            })}
            {others.length > 0 && (
              <Pressable style={styles.moreLink} onPress={() => setShowOthers((v) => !v)} accessibilityRole="button" accessibilityLabel="Other bids">
                <Text style={styles.moreLinkText}>{showOthers ? 'අනෙකුත් ලංසු සඟවන්න' : `අනෙකුත් ලංසු (${others.length}) ›`}</Text>
              </Pressable>
            )}
            {!accepted && (
              <GoogleMap
                style={[styles.mapRound, { height: MAP_H }]}
                center={user.coords}
                zoom={zoomToFit(Math.max(...j.bids.map((b) => b.distanceKm)) * 2.4, user.coords.latitude, MAP_H)}
                renderOverlay={(project) => (
                  <>
                    {j.bids.map((b) => {
                      const p = project(b.coords);
                      return p ? (
                        <View key={b.id} style={[styles.pinAnchor, { left: p.x, top: p.y }]} pointerEvents="none">
                          <View style={[styles.pricePin, b.id === lowest && styles.pricePinBest]}>
                            <Text style={styles.pricePinText}>{money(priceOf(b))}</Text>
                          </View>
                        </View>
                      ) : null;
                    })}
                  </>
                )}
              />
            )}
          </>
        )}
      </>
    );
  };

  /** What the owner sent with a posted job, in one card; empty parts are left out. */
  const sentCard = (j: RepairJob) => (
    <>
      <Text style={styles.heading}>ඔබ එවූ අනෙකුත් විස්තර</Text>
      <View style={styles.bidCard}>
        {photos.length > 0 && <PhotoStrip photos={photos} height={96} />}
        {voices.map((n, i) => <VoiceNotePlayer key={n.id} note={n} index={i} />)}
        {photos.length === 0 && voices.length === 0 && <Text style={styles.meta}>ඡායාරූප හෝ හඬ සටහන් එවා නැත</Text>}
        <View style={styles.rowLine} />
        <Rows>
          <Fact icon="🔩" label="අමතර කොටස්" value={sparePartLabel(j.sparePart)} />
          <Fact icon="🚛" label="සේවා ස්ථානය" value={j.doorstep ? 'නිවසටම පැමිණීම' : 'ගරාජයට ගෙන යයි'} />
          <Fact icon="📍" label="ස්ථානය" value={j.address} />
        </Rows>
      </View>
    </>
  );

  // ---------- Direct booking ----------
  // The same pieces as a posted job: the time first, the garage as a bid card, the proposed time, then the map.
  const bookingBody = (b: DirectBooking) => {
    const st = BOOKING_STATUS[b.status];
    const when = b.scheduledAt ?? b.proposal?.at ?? b.preferredAt;
    const whenLabel = b.scheduledAt ? 'වෙන් කළ වේලාව' : b.proposal ? 'යෝජිත වේලාව' : 'ඉල්ලූ වේලාව';
    // A job the owner stopped at the report is not confirmed any more: the card says so, with the date.
    const w = workshops[b.id];
    const stoppedAt = w?.progress.stage === 'declined' ? w.progress.closedAt : undefined;
    const estimate = b.estimate || b.proposal ? (b.estimate ?? b.proposal?.estimate)! - (b.discount ?? 0) : null;
    // The headline price is the same as the card's: the inspection fee once stopped, the approved total once the report is approved.
    const approved = w && (w.progress.decision || w.progress.handover) ? (w.progress.handover?.bill.total ?? workshopBill(w.agreedPrice, w.progress).total) : null;
    const headline = stoppedAt !== undefined ? INSPECTION_FEE : approved ?? estimate;
    const cover = GARAGE_COVERS[b.garage.id];
    const left = b.respondBy - now;
    return (
      <>
        {stoppedAt !== undefined ? (
          <Text style={styles.stoppedNote}>ඔබ නැවැත්වූවා · {formatDate(stoppedAt)}</Text>
        ) : b.status === 'requested' ? (
          <TimeRow>
            <TimeChip label="Garage answer time" urgent={left < 3600000} text={`⏱️ ${countdown(left)} ඉතිරියි`} />
          </TimeRow>
        ) : (
          <TimeRow>
            <TimeChip label="Booking status" settled={b.status === 'confirmed'} text={st.label} />
          </TimeRow>
        )}

        {b.proposal && b.status === 'proposed' && (
          <View style={[styles.bidCard, styles.bidCardWarn]}>
            <Text style={styles.bidName}>🕘 {b.garage.name} යෝජනා කරයි</Text>
            <Text style={styles.facts}>{formatDate(b.proposal.at)} · {formatTime(b.proposal.at)}</Text>
            <Text style={styles.meta}>ඔබ ඉල්ලුවේ {formatDate(b.preferredAt)} · {formatTime(b.preferredAt)}{b.proposal.note ? ` — ${b.proposal.note}` : ''}</Text>
          </View>
        )}

        <View style={styles.bidCard}>
          <View style={styles.bidHead}>
            {cover ? (
              <Image source={cover} style={styles.avatar} accessibilityLabel={`${b.garage.name} photo`} />
            ) : (
              <GlassIcon emoji="🛠️" small />
            )}
            <View style={styles.flex1}>
              <ProfileName garage={b.garage}  style={styles.bidName}>{b.garage.name}</ProfileName>
              <Text style={styles.bidRating}>
                <Text style={styles.stars}>{'★'.repeat(Math.round(b.garage.rating))}{'☆'.repeat(5 - Math.round(b.garage.rating))}</Text> {b.garage.rating.toFixed(1)} ({b.garage.reviews})
              </Text>
            </View>
          </View>
          {headline !== null && (
            <View style={styles.priceLine}>
              <MoneyText icon style={styles.bidPrice}>{money(headline)}</MoneyText>
              {stoppedAt !== undefined && <Text style={styles.meta}>පරීක්ෂා ගාස්තුව පමණයි</Text>}
            </View>
          )}
          {stoppedAt === undefined && (
            <>
              <Text style={styles.facts}>🗓️ {whenLabel} · {formatDate(when)} · {formatTime(when)}</Text>
              <Text style={styles.facts}>{b.doorstep ? '🚛 ගරාජය ඔබ වෙත පැමිණේ' : '🏠 ඔබ වාහනය ගරාජයට ගෙන යයි'}</Text>
            </>
          )}
          <Text style={styles.meta}>📍 {b.garage.address}</Text>
          <Text style={styles.meta}>📞 {b.status === 'confirmed' ? b.garage.phone : 'තහවුරු වූ පසු'}</Text>
          {b.status === 'requested' && <Text style={styles.meta}>{st.label} — පැය 2ක් ඇතුළත පිළිතුරු නොදුන්නොත් වෙනත් ගරාජයක් තෝරා ගත හැක.</Text>}
        </View>
        <GoogleMap
          style={[styles.mapRound, { height: MAP_H }]}
          center={b.garage.coords}
          zoom={14}
          renderOverlay={(project) => {
            const g = project(b.garage.coords);
            return g ? (
              <View style={[styles.pinAnchor, { left: g.x, top: g.y }]} pointerEvents="none">
                <View style={styles.garagePin}>
                  <Text style={styles.pinEmoji}>🛠️</Text>
                </View>
              </View>
            ) : null;
          }}
        />
      </>
    );
  };

  const actions = () => {
    if (job) {
      if (job.acceptedBidId) {
        const bid = job.bids.find((x) => x.id === job.acceptedBidId);
        return bid ? (
          <View style={styles.actions}>
            <View style={styles.flex1}>
              <ActionButton label="කතා කරන්න" icon="💬" variant="ghost" compact onPress={() => chat.open({ id: job.id, title: bid.garageName, subtitle: categoryInfo(job.categoryId).name, phone: MOCK_GARAGES.find((g) => g.name === bid.garageName)?.phone, vehicle: findVehicle(job.vehicleId) })} />
            </View>
            <View style={styles.flex1}>
              <ActionButton label="දිශාවන්" icon="🗺️" variant="primary" compact onPress={() => Linking.openURL(directionsUrl(bid.coords, user.coords))} />
            </View>
          </View>
        ) : null;
      }
      if (job.bids.length === 0 && onRepublish) return <ActionButton label="සංස්කරණය කර නැවත පළ කරන්න" icon="📝" variant="primary" onPress={close(() => onRepublish(job))} />;
      return null;
    }
    const b = booking!;
    if (b.status === 'proposed')
      return (
        <View style={styles.actions}>
          <View style={styles.flex1}>
            <ActionButton label="වෙනත් ගරාජයක්" variant="ghost" compact onPress={() => declineProposal(b.id)} />
          </View>
          <View style={styles.flex1}>
            <ActionButton label="පිළිගන්න" icon="✓" variant="success" compact onPress={() => acceptProposal(b.id)} />
          </View>
        </View>
      );
    if (b.status === 'requested') return <ActionButton label="ඉල්ලීම අවලංගු කරන්න" variant="ghost" onPress={() => setCancelAsk(true)} />;
    if (b.status === 'confirmed')
      return (
        <View style={styles.actions}>
          <View style={styles.flex1}>
            <ActionButton label="කතා කරන්න" icon="💬" variant="ghost" compact onPress={() => chat.open({ id: b.id, title: b.garage.name, subtitle: categoryInfo(b.categoryId).name, phone: b.garage.phone, vehicle: findVehicle(b.vehicleId) })} />
          </View>
          <View style={styles.flex1}>
            <ActionButton label="අමතන්න" icon="📞" variant="ghost" compact onPress={() => Linking.openURL(`tel:${b.garage.phone.replace(/\s/g, '')}`)} />
          </View>
          {!b.doorstep && (
            <View style={styles.flex1}>
              <ActionButton label="දිශාවන්" icon="🗺️" variant="primary" compact onPress={() => Linking.openURL(directionsUrl(b.garage.coords, user.coords))} />
            </View>
          )}
        </View>
      );
    return null;
  };
  const footer = actions();

  return (
    <>
    <DetailFrame
      fade={fade}
      title={job ? 'රැකියා විස්තර' : 'වෙන්කිරීම් විස්තර'}
      onClose={onClose}
      footer={footer}
    >
            {job ? (
              <>
                {/* The job as the Activity tab draws it: picture and service, then a soft box with the problem and the vehicle. */}
                <SubjectCard
                  photo={<CategoryPhoto categoryId={job.categoryId} size={44} />}
                  name={cat.name}
                  meta={`${ago(now - job.submittedAt)} පළ කළා`}
                  trailing={(() => {
                    const bid = job.bids.find((x) => x.id === job.acceptedBidId);
                    return bid ? <ChatButton size={36} target={{ id: job.id, title: bid.garageName, subtitle: cat.name, phone: MOCK_GARAGES.find((g) => g.name === bid.garageName)?.phone, vehicle }} /> : null;
                  })()}
                  text={description}
                  vehicle={{ plate: vehicle.registrationNo || vehicle.plate, name: vehicle.name }}
                  tag={<TxnTag kind="JOB" source={job.id} />}
                />
                {/* Once a garage is working on it, what is happening now comes before the bids. */}

              {workshops[shown.kind === 'job' ? shown.job.id : shown.booking.id] && (
                <>
                  <Text style={styles.section}>වැඩපළ ප්‍රගතිය</Text>
                  <View style={styles.card}>
                    <WorkshopTracker id={shown.kind === 'job' ? shown.job.id : shown.booking.id} detailed />
                  </View>
                </>
              )}

              <CompletedRecord id={shown.kind === 'job' ? shown.job.id : shown.booking.id} />
                {jobBody(job)}
                {sentCard(job)}
              </>
            ) : (
              <>
              {/* The booking as a posted job is drawn: picture and service, then the soft box with the request and the vehicle. */}
              <SubjectCard
                photo={<CategoryPhoto categoryId={booking!.categoryId} size={44} />}
                name={`${cat.name}${booking!.service ? ` · ${booking!.service}` : ''}`}
                meta={`${ago(now - booking!.requestedAt)} ඉල්ලුවා`}
                trailing={<ChatButton size={36} target={{ id: booking!.id, title: booking!.garage.name, subtitle: cat.name, phone: booking!.garage.phone, vehicle }} />}
                text={description}
                vehicle={{ plate: vehicle.registrationNo || vehicle.plate, name: vehicle.name }}
                tag={<TxnTag kind="BKG" source={booking!.id} />}
              />

              {bookingBody(booking!)}


              {workshops[shown.kind === 'job' ? shown.job.id : shown.booking.id] && (
                <>
                  <Text style={styles.section}>වැඩපළ ප්‍රගතිය</Text>
                  <View style={styles.card}>
                    <WorkshopTracker id={shown.kind === 'job' ? shown.job.id : shown.booking.id} detailed />
                  </View>
                </>
              )}

              <CompletedRecord id={shown.kind === 'job' ? shown.job.id : shown.booking.id} />

              <Text style={styles.heading}>ඔබ එවූ අනෙකුත් විස්තර</Text>
              <View style={styles.bidCard}>
                {photos.length > 0 && <PhotoStrip photos={photos} height={96} />}
                {voices.map((n, i) => <VoiceNotePlayer key={n.id} note={n} index={i} />)}
                {photos.length === 0 && voices.length === 0 && <Text style={styles.meta}>ඡායාරූප හෝ හඬ සටහන් එවා නැත</Text>}
              </View>
              </>
            )}
    </DetailFrame>
    <Sheet
      visible={cancelAsk}
      title="ඉල්ලීම අවලංගු කරන්නද?"
      subtitle="ගරාජයට දැනුම් දෙයි. මේ සඳහා ගාස්තුවක් නැත. ඔබට වෙනත් ගරාජයකට නැවත ඉල්ලිය හැක."
      onClose={() => setCancelAsk(false)}
      footer={
        <View style={styles.actions}>
          <View style={styles.flex1}>
            <FlowButton label="නැහැ, තබා ගන්න" variant="ghost" onPress={() => setCancelAsk(false)} />
          </View>
          <View style={styles.flex1}>
            <FlowButton
              label="ඔව්, අවලංගු කරන්න"
              variant="danger"
              onPress={() => {
                setCancelAsk(false);
                if (booking) cancelBooking(booking.id);
              }}
            />
          </View>
        </View>
      }
    >
      <View />
    </Sheet>
    </>
  );
};


/** The rows of a card with a thin line between each of them. */
const Rows: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    {React.Children.toArray(children)
      .filter(Boolean)
      .map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <View style={styles.rowLine} />}
          {c}
        </React.Fragment>
      ))}
  </>
);

const Fact: React.FC<{ icon: string; label: string; value: string }> = ({ icon, label, value }) => (
  <View style={styles.fact}>
    <Text style={styles.factIcon}>{icon}</Text>
    <Text style={styles.factLabel}>{label}</Text>
    <Text style={styles.factValue}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    // The call icon stays level with the top of the title, not the middle of the row.
    rowChat: { alignSelf: 'flex-start', paddingTop: 2 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    actions: { flexDirection: 'row', gap: 8 },
    bigTitle: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    title: { fontSize: 13, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1, lineHeight: 17 },
    section: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 8 },
    card: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), borderRadius: 12, padding: 16, gap: 10, ...elevation1() },
    dim: { opacity: 0.55 },
    price: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.success },
    rowLine: { height: 1, backgroundColor: outline() },
    // The Bids tab's pieces, for a posted job.
    bidCard: { gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 26, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    bidCardBest: { borderColor: 'rgba(16, 185, 129, 0.55)' },
    bidCardWarn: { borderColor: 'rgba(245, 158, 11, 0.55)' },
    bidHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.subtleFill },
    bidName: { fontSize: 15, lineHeight: 19, fontFamily: FONTS.titleBold, color: Colors.textMain },
    bidRating: { fontSize: 12, lineHeight: 16, fontFamily: FONTS.bodyMedium, color: Colors.textMain, marginTop: 1 },
    stars: { color: '#f5a623', letterSpacing: 1 },
    priceLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bidPrice: { fontSize: 22, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.success },
    lowTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: 'rgba(16, 185, 129, 0.14)' },
    lowTagText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: '#15803d' },
    facts: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    meta: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    bidRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
    bidRowLowest: { borderColor: Colors.success },
    bidRowName: { fontSize: 14.5, lineHeight: 19, fontFamily: FONTS.titleBold, color: Colors.textMain },
    bidRowSub: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
    bidRowPrice: { minWidth: 104, height: 40, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: '#0e2a5c' },
    bidRowPriceLowest: { backgroundColor: '#188038' },
    bidRowPriceText: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.titleBold, color: '#ffffff' },
    moreLink: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
    moreLinkText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    mapRound: { borderRadius: 22, overflow: 'hidden' },
    stoppedNote: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    heading: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginTop: 12, marginBottom: 2 },
    fact: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    factIcon: { fontSize: 14, width: 20, textAlign: 'center' },
    factLabel: { fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted, width: 92 },
    factValue: { flex: 1, fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    pinAnchor: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-50%' }] },
    pricePin: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: Colors.primary, borderWidth: 2, borderColor: '#fff' },
    pricePinBest: { backgroundColor: Colors.success },
    pricePinText: { fontSize: 10.5, fontWeight: '800', color: '#fff' },
    garagePin: { width: 32, height: 32, borderRadius: 10, backgroundColor: Colors.success, borderWidth: 2, borderColor: '#fff', justifyContent: 'center', alignItems: 'center' },
    pinEmoji: { fontSize: 15 },
  })
);
