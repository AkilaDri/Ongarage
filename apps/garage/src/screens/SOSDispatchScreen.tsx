import { BreakdownArt } from '../components/BreakdownArt';
import { VehicleIcon3D } from '@ongarage/shared';
import { VehicleLine } from '@ongarage/shared';
import { elevation1, outline, pageBg } from '../utils/material';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Keyboard, Platform, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Line } from 'react-native-svg';
import {
  ActionButton,
  pickPhotos,
  SOS_CONDITION_SIDES,
  sosTowBlock,
  sosTowOnBill,
  breakdownInfo,
  Colors,
  directionsUrl,
  etaMinutes,
  FONTS,
  GlassIcon,
  glassStyle,
  GoogleMap,
  Icon,
  navy,
  Pulse,
  themedStyles,
  vehicleIcon,
  zoomToFit,
  type BreakdownId,
  type LatLng,
  softEdge,
  softShadow,
  softFill,
  checkCloseCode,
  getThemeMode,
  sosPriceTotal,
  SOS_STEP_NAMES,
  VoiceNotePlayer,
  PhotoStrip,
  type SosPrice,
} from '@ongarage/shared';
import { useChat } from '../context/ChatContext';
import { isCommitted, useGarage } from '../context/GarageContext';
import { VANS } from '../constants/mockData';
import { SosFloatingChat } from '../components/sos/SosFloatingChat';
import { OwnerSaid } from '../components/sos/OwnerSaid';
import { SosAssignStep } from '../components/sos/SosAssignStep';
import { PaymentNote } from '../components/PaymentNote';
import { emptyPrice, priceBlock, SosPriceForm, type PartRetry } from '../components/sos/SosPriceForm';
import { money } from '../utils/format';
import { SosCamera } from '../components/sos/SosCamera';
import { ConditionPhotos, emptyMove, SosMoveForm, TowCosts, towOf, type MoveDraft } from '../components/sos/SosMove';
import type { DispatchStage } from '../types';

export const STAGE_LABEL: Record<DispatchStage, string> = {
  review: 'ඉල්ලීම සමාලෝචනය',
  quote: 'මිල ගණන් යැවීම',
  awaitingCustomer: 'පාරිභෝගිකයාගේ තේරීම',
  assign: 'කණ්ඩායම පැවරීම',
  techAccept: 'තාක්ෂණිකයාගේ පිළිගැනීම',
  enroute: 'ගමනේ',
  arrived: 'පැමිණියා',
  repairing: 'පරීක්ෂාව සහ අලුත්වැඩියාව',
  awaitingConfirm: 'පාරිභෝගික තහවුරු කිරීම',
  qr: 'කේතය',
  done: 'සම්පූර්ණයි',
};

// The SOS path: accept -> assign (a short crew pick) -> enroute -> arrived -> repairing -> qr -> done.
// The price (form, then awaitingCustomer) is part of the arrived step; it is not a numbered step.
export const SOS_STAGES: DispatchStage[] = ['assign', 'enroute', 'arrived', 'repairing', 'qr', 'done'];
// The moments the owner also sees take their names from the shared list.
const SOS_STAGE_LABEL: Partial<Record<DispatchStage, string>> = {
  assign: 'කණ්ඩායම පැවරීම',
  enroute: SOS_STEP_NAMES.enroute,
  arrived: SOS_STEP_NAMES.inspect,
  quote: SOS_STEP_NAMES.inspect,
  awaitingCustomer: SOS_STEP_NAMES.price,
  repairing: SOS_STEP_NAMES.repair,
  qr: SOS_STEP_NAMES.code,
  done: SOS_STEP_NAMES.rating,
};
/** A one-person garage has nobody to assign, so its path starts on the way. */
export const sosSteps = (solo: boolean): DispatchStage[] => (solo ? SOS_STAGES.filter((s) => s !== 'assign') : SOS_STAGES);

/** Position on the SOS path. Before accept (review) it sits on the first step; every other stage maps to the step it belongs to. */
export const sosStepIndex = (stage: DispatchStage, solo = false): number => {
  // The technician accepts on the way out; the price is agreed at the site; the owner confirms after the repair.
  const at: DispatchStage = stage === 'techAccept' ? 'enroute' : stage === 'quote' || stage === 'awaitingCustomer' ? 'arrived' : stage === 'awaitingConfirm' ? 'repairing' : stage;
  return Math.max(0, sosSteps(solo).indexOf(at));
};

/** The short name of the step a job is on. */
export const sosStepLabel = (stage: DispatchStage) => SOS_STAGE_LABEL[stage] ?? STAGE_LABEL[stage];


const DRIVE_MS = 18000;
// Why the job cannot be done, once the vehicle has been checked.
const CANNOT_REASONS = ['මෙවලම් නැත', 'මේ වර්ගයේ වාහන නොකරමි', 'විශේෂඥයෙක් අවශ්‍යයි', 'වෙනත්'];
const DROP_REASONS = ['වාහනය කැඩුණා', 'හදිසි වැඩක්', 'පාර වසා ඇත', 'වෙනත්'];
// Further than this from the pin, "I have arrived" is checked once.
const FAR_KM = 0.2;

export const SOSDispatchScreen: React.FC = () => {
  const { bookings, dispatch, activeJobs, crew, profile, team, hasTeam, reviews, setStage, sendSosEstimate, withdrawSosPrice, assignCrew, assignOwnSelf, setRepair, completeRepair, cannotDoJob, sendSosMove, withdrawSosMove, startMovePhotos, setMovePhoto, sendMovePhotos, backToRepair, confirmQrScan, closeDispatch, setSosJobId, acknowledgeOwnerCancel, dropAccepted, leaveDispatch, approveRepairPrice, takeOverDispatch, sosDraft, keepSosDraft } = useGarage();
  const { open: openChat, unread } = useChat();
  // The floating chat stays half off the edge while there is more of the step below it, as on Home.
  const [chatTucked, setChatTucked] = useState(false);
  const scrollAt = useRef({ y: 0, view: 0, content: 0 });
  const checkTuck = () => {
    const { y, view, content } = scrollAt.current;
    setChatTucked(view > 0 && content - view - y > 24);
  };
  // The navy band runs up behind the status bar; its content sits below the top inset.
  const insets = useSafeAreaInsets();
  const request = dispatch?.request;
  const info = breakdownInfo(request?.breakdownId ?? 'mechanical');
  const baseEta = etaMinutes(request?.distanceKm ?? 1);

  const [mechanicId, setMechanicId] = useState<string | null>(null);
  const [vanId, setVanId] = useState<string | null>(null);
  // The price form, open over the arrived or repair step; null when closed.
  // What was typed on this step comes back after the screen, or the app, was closed.
  const [kept] = useState(() => {
    const d = dispatch && sosDraft(dispatch.id);
    return d && d.stage === dispatch.stage ? d : undefined;
  });
  const [draft, setDraft] = useState<SosPrice | null>(kept?.price ?? null);
  const [retry, setRetry] = useState<PartRetry>();
  // "Take it to my garage": the way being chosen, before the owner is asked.
  const [moving, setMoving] = useState<MoveDraft | null>(kept?.moving ?? null);
  // The side the in-app camera is taking, while it is open.
  const [shooting, setShooting] = useState<number | null>(null);
  const [trip, setTrip] = useState(0);
  // "I have arrived" pressed while the pin is still far: asked once.
  const [askFar, setAskFar] = useState(false);
  // "I cannot come": the reason sheet, and what was received when the owner cancelled on the way.
  const [dropping, setDropping] = useState<string | null>(null);
  // "I cannot do this", after checking the vehicle: the chosen reason ('' = sheet open, none chosen).
  const [cannot, setCannot] = useState<string | null>(null);
  const [got, setGot] = useState<string | null>(null);
  // The owner's code typed by hand (null while the scan screen shows).
  const [code, setCode] = useState<string | null>(null);
  const [wrongCode, setWrongCode] = useState(false);
  const popAnim = useRef(new Animated.Value(0)).current;

  const stage = dispatch?.stage ?? 'review';
  // Height of the top layer (map or band), measured so the map zooms to fit what is visible.
  const [topH, setTopH] = useState(320);
  // Each step opens at the top of the sheet.
  const sheetScroll = useRef<ScrollView>(null);
  useEffect(() => {
    sheetScroll.current?.scrollTo({ y: 0, animated: false });
  }, [stage, !!draft, moving?.open, !moving, dispatch?.move?.state]);
  // Choosing another shop opens at the shop list, at the foot of the price form.
  useEffect(() => {
    if (!retry || !draft) return;
    const t = setTimeout(() => sheetScroll.current?.scrollToEnd({ animated: true }), 250);
    return () => clearTimeout(t);
  }, [retry, !!draft]);
  // A draft belongs to one step of one job (the first run is the screen opening, which keeps it).
  const draftStep = useRef(`${dispatch?.id}:${stage}`);
  useEffect(() => {
    const step = `${dispatch?.id}:${stage}`;
    if (draftStep.current === step) return;
    draftStep.current = step;
    setDraft(null);
    setMoving(null);
    setShooting(null);
    setAskFar(false);
    setCannot(null);
    setCode(null);
    setWrongCode(false);
  }, [stage, dispatch?.id]);

  useEffect(() => {
    if (dispatch?.id) keepSosDraft(dispatch.id, { stage, price: draft, moving });
  }, [dispatch?.id, stage, draft, moving, keepSosDraft]);

  const steps = sosSteps(!hasTeam);
  const stageIndex = sosStepIndex(stage, !hasTeam);

  // Trip progress comes from when the van left, so it survives closing this screen.
  const enrouteAt = dispatch?.enrouteAt;
  const appMode = dispatch?.techMode === 'app';
  useEffect(() => {
    if (stage !== 'enroute' || !enrouteAt) return;
    const tick = () => {
      const p = Math.min(1, (Date.now() - enrouteAt) / DRIVE_MS);
      setTrip(Math.round(p * 50) / 50);
    };
    tick();
    const t = setInterval(tick, 300);
    return () => clearInterval(t);
  }, [stage, enrouteAt]);

  useEffect(() => {
    if (stage !== 'arrived' && stage !== 'done') return;
    popAnim.setValue(0);
    Animated.spring(popAnim, { toValue: 1, friction: 5, tension: 50, useNativeDriver: true }).start();
  }, [stage, popAnim]);

  const vanCoords: LatLng | null = useMemo(() => {
    if (!request) return null;
    const a = profile.coords;
    const b = request.location.coords;
    return { latitude: a.latitude + (b.latitude - a.latitude) * trip, longitude: a.longitude + (b.longitude - a.longitude) * trip };
  }, [request, profile.coords, trip]);

  if (!dispatch || !request) return null;

  const mechanic = team.find((m) => m.id === (dispatch.mechanicId ?? mechanicId));
  const van = VANS_LOOKUP(dispatch.vanId ?? vanId);
  // The repair estimate sent to the customer (0 until the estimate is sent).
  const quotePrice = dispatch.quote?.price ?? 0;
  // The call-out fee is the technician's travel compensation (OnGarage approved),
  // paid even when the inspection finds no repair is needed.
  const repair = dispatch.repair ?? { amount: quotePrice, needed: quotePrice > 0 };
  const total = request.calloutFee + (repair.needed ? repair.amount : 0);
  const changing = dispatch.priceChange?.status === 'pending';
  // The part the approved price counts on: the work cannot be finished while it is on the way or the shop has said no.
  const part = dispatch.price?.part;
  const partState = part?.source === 'mart' ? dispatch.partState : undefined;
  const canComplete = !changing && partState !== 'coming' && partState !== 'unavailable';
  const remainingKm = request.distanceKm * (1 - trip);
  const doneReview = reviews.find((r) => r.id === `r-${request.id}`);
  // Done: close for good. Committed: minimise, the job stays active. Otherwise
  // (review/quote) the request goes back to the inbox untouched.
  const committed = isCommitted(dispatch);
  const leave = leaveDispatch;
  // Crew status for this job: free, on another SOS job, or not at work today.
  const otherJobs = activeJobs.filter((j) => j.id !== dispatch.id);
  const memberStatus = (id: string) =>
    otherJobs.some((j) => j.mechanicId === id) ? 'busy' : !crew.presentIds.includes(id) ? 'absent' : crew.breakIds.includes(id) ? 'break' : 'free';
  const vanBusy = (id: string) => otherJobs.some((j) => j.vanId === id);
  // The assign step lists only what is free now; the own bike or car never counts as busy.
  const freeMechanics = team.filter((m) => memberStatus(m.id) === 'free');
  const freeVans = [...VANS, OWN_VEHICLE].filter((v) => v.id === OWN_VEHICLE.id || !vanBusy(v.id));

  const renderMap = (height: number) => {
    const mid = {
      latitude: (profile.coords.latitude + request.location.coords.latitude) / 2,
      longitude: (profile.coords.longitude + request.location.coords.longitude) / 2,
    };
    return (
      <GoogleMap
        style={styles.mapFull}
        center={mid}
        zoom={zoomToFit(request.distanceKm, mid.latitude, height)}
        fallbackColor="#ef4444"
        renderOverlay={(project) => {
          const g = project(profile.coords);
          const c = project(request.location.coords);
          const vp = stage === 'enroute' && vanCoords ? project(vanCoords) : null;
          return (
            <>
              {g && c && (
                <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
                  <Line x1={(vp ?? g).x} y1={(vp ?? g).y} x2={c.x} y2={c.y} stroke={Colors.success} strokeWidth={3} strokeDasharray="8 6" />
                </Svg>
              )}
              {g && (
                <View style={[styles.pinAnchor, { left: g.x, top: g.y }]} pointerEvents="none">
                  <View style={styles.garagePin}>
                    <Text style={styles.pinEmoji}>🛠️</Text>
                  </View>
                </View>
              )}
              {c && (
                <View style={[styles.pinAnchor, { left: c.x, top: c.y }]} pointerEvents="none">
                  <View style={styles.customerPin}>
                    <VehicleIcon3D type={request.vehicle.type} size={26} />
                  </View>
                </View>
              )}
              {vp && (
                <View style={[styles.pinAnchor, { left: vp.x, top: vp.y }]} pointerEvents="none">
                  <View style={styles.vanPin}>
                    <Text style={styles.pinEmoji}>🚐</Text>
                  </View>
                </View>
              )}
            </>
          );
        }}
      />
    );
  };

  const requestCard = (
    <View style={styles.card}>
      <View style={styles.row}>
        <BreakdownArt id={request?.breakdownId ?? 'mechanical'} size={56} />
        <View style={styles.flex1}>
          <Text style={styles.cardTitle}>{info.label}</Text>
          <VehicleLine vehicle={request.vehicle} textStyle={styles.sub} />
        </View>
        <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${request.customer.phone}`)}>
          <Text style={styles.callText}>📞</Text>
        </Pressable>
      </View>
      {!!request.note && <Text style={styles.note}>“{request.note}”</Text>}
      <View style={styles.divider} />
      <Detail icon="👤" text={request.customer.name} />
      <Detail icon="📍" text={`${request.location.address} · ${request.distanceKm} km`} />
      <Detail icon="🚐" text={`ඔබට ලැබෙන පැමිණීමේ ගාස්තුව (OnGarage අනුමත): ${money(request.calloutFee)}`} />
      <Text style={styles.feeNote}>ගමන් වියදම වෙනුවෙන් — අලුත්වැඩියාවක් අවශ්‍ය නොවුණත් ලැබේ.</Text>
    </View>
  );

  // The owner goes himself (solo garage, or his own row in the assign step): the card shows the garage name.
  const ownerJob = dispatch.mechanicId === OWNER_ID;
  const crewCard = (mechanic || ownerJob) && (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarEmoji}>👨‍🔧</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.cardTitle}>{ownerJob ? profile.name : mechanic!.name}</Text>
          <Text style={styles.sub}>{ownerJob ? 'ඔබ විසින්ම යයි' : van ? `${van.name} · ${van.plate}` : mechanic!.role}</Text>
        </View>
      </View>
    </View>
  );

  // While the technician app drives the job, this screen follows it live.
  const LIVE_STAGES: DispatchStage[] = ['techAccept', 'enroute', 'arrived', 'awaitingCustomer', 'repairing', 'awaitingConfirm', 'qr'];
  const following = appMode && LIVE_STAGES.includes(stage);
  const approval = dispatch.priceApproval;
  // What the owner's cancellation left to collect (nothing before anyone set off).
  const feeDue = dispatch.ownerCancelled?.fee ?? 0;
  const liveBanner = following && mechanic && (
    <View style={[styles.card, styles.liveCard]}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarEmoji}>📱</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.cardTitle}>{mechanic.name} · සජීවීව</Text>
          <Text style={styles.sub}>තාක්ෂණික යෙදුමෙන් පියවර යාවත්කාලීන වේ — ඔබට බලා සිටීමට පමණි.</Text>
        </View>
        <Pressable style={styles.liveCall} onPress={() => Linking.openURL(`tel:${mechanic.phone}`)} accessibilityLabel="Call technician">
          <Text style={styles.liveCallText}>📞</Text>
        </Pressable>
      </View>
      <Pressable onPress={takeOverDispatch} hitSlop={6}>
        <Text style={styles.takeOver}>යෙදුම භාවිතා කළ නොහැකිද? අතින් පාලනය කරන්න ›</Text>
      </Pressable>
    </View>
  );
  const approvalCard = approval && approval.status === 'pending' && (
    <View style={[styles.card, styles.approvalCard]}>
      <Text style={styles.cardTitle}>💬 මිල අනුමැතිය අවශ්‍යයි</Text>
      <Text style={styles.sub}>
        {mechanic?.name ?? 'තාක්ෂණිකයා'} අලුත් මිල {money(approval.amount)} ලෙස ඉල්ලයි — අනුමත මිල {money(quotePrice)}. ඔබ අනුමත කළ පසු පාරිභෝගිකයාගේ අනුමැතියට යැවේ.
      </Text>
    </View>
  );

  const body = () => dispatch.ownerCancelled ? (
    <>
      <View style={[styles.card, styles.hero]}>
        <Text style={styles.heroTitle}>පාරිභෝගිකයා ඉල්ලීම අවලංගු කළා</Text>
        {feeDue ? (
          <>
            <Text style={styles.sub}>පැමිණීමේ ගාස්තුව</Text>
            <Text style={styles.feeBig}>{money(feeDue)}</Text>
            <Text style={styles.heroText}>{`${request.customer.name} ගෙවිය යුතුයි. කාර්මිකයා නැවත නිදහස්.`}</Text>
          </>
        ) : (
          <Text style={styles.heroText}>කිසිවෙක් පිටත් වී නොමැති නිසා ගාස්තුවක් නැත.</Text>
        )}
      </View>
      {!following && !!feeDue && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>ලැබුණු මුදල</Text>
          <TextInput style={styles.gotInput} value={got ?? String(request.calloutFee)} onChangeText={(v) => setGot(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={6} accessibilityLabel="Amount received" />
          <Text style={styles.sub}>ලැබුණු ගණන වෙනස් නම් මෙහි ලියන්න. ලැබුණු මුදල පමණක් ආදායමට එකතු වේ.</Text>
        </View>
      )}
      {/* The request card promises the call-out fee, so it is left out when none is due. */}
      {!!feeDue && requestCard}
    </>
  ) : (
    <>
      {liveBanner}
      {approvalCard}
      {stageBody()}
    </>
  );

  const stageBody = () => {
    switch (stage) {
      case 'review':
        return (
          <>
            {requestCard}
            <Text style={styles.hint}>ආසන්න ගමන් කාලය: මිනි. ~{baseEta}</Text>
          </>
        );
      case 'awaitingCustomer':
        if (dispatch.estimateDeclined) {
          return (
            <>
              <Hero anim={popAnim} icon="🙅" title="පාරිභෝගිකයා මිල අනුමත කළේ නැහැ" text={`අලුත්වැඩියාව නොකෙරේ. ${request.customer.name} පැමිණීමේ ගාස්තුව ${money(request.calloutFee)} පමණක් ගෙවයි.`} />
              {requestCard}
            </>
          );
        }
        return (
          <>
            <View style={styles.priceHero}>
              <Text style={styles.priceBig}>{money(quotePrice)}</Text>
              <Text style={styles.heroText}>{request.customer.name}ගේ අනුමැතිය බලාපොරොත්තුවෙන්</Text>
            </View>
            {!!dispatch.price && <PriceLines price={dispatch.price} />}
            <Text style={styles.hint}>තවම වැඩ ආරම්භ නොකරන්න.</Text>
          </>
        );
      case 'assign':
        return (
          <SosAssignStep
            mechanics={[OWNER_ROW, ...freeMechanics]}
            vans={freeVans}
            mechanicId={mechanicId}
            vanId={vanId}
            onMechanic={setMechanicId}
            onVan={setVanId}
          />
        );
      case 'techAccept':
        return (
          <>
            <Waiting icon="📱" title={`${mechanic?.name ?? 'තාක්ෂණිකයා'} වෙත යැව්වා`} text="තාක්ෂණික යෙදුමෙන් රැකියාව පිළිගත් විගස ගමන ආරම්භ වේ." />
            {requestCard}
          </>
        );
      case 'enroute':
        return (
          <>
            <View style={styles.card}>
              <View style={styles.etaRow}>
                <View style={styles.etaItem}>
                  <Text style={styles.etaValue}>{remainingKm.toFixed(2)} km</Text>
                  <Text style={styles.sub}>ඉතිරි දුර</Text>
                </View>
                <View style={styles.etaDivider} />
                <View style={styles.etaItem}>
                  <Text style={styles.etaValue}>මිනි. {Math.max(1, Math.round((dispatch.quote?.etaMin ?? baseEta) * (1 - trip)))}</Text>
                  <Text style={styles.sub}>පැමිණීමට</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <ActionButton label="අමතන්න" icon="📞" variant="ghost" compact onPress={() => Linking.openURL(`tel:${request.customer.phone}`)} />
                <ActionButton
                  label="Google Maps"
                  icon="🗺️"
                  variant="primary"
                  compact
                  onPress={() => Linking.openURL(directionsUrl(request.location.coords, profile.coords))}
                />
              </View>
              <Text style={styles.hint}>ඔබගේ සජීවී ස්ථානය පාරිභෝගිකයා සමඟ බෙදා ගැනේ.</Text>
            </View>
            {crewCard}
          </>
        );
      case 'arrived':
        if (dispatch.move) return moveStatus(dispatch.move);
        if (moving) return <SosMoveForm draft={moving} callout={request.calloutFee} garage={profile.name} km={request.distanceKm} onChange={setMoving} onBack={() => setMoving(null)} />;
        if (draft) return <SosPriceForm draft={draft} breakdownId={request.breakdownId} coords={request.location.coords} retry={retry} onChange={setDraft} onBack={() => setDraft(null)} />;
        return (
          <>
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Text style={styles.cardTitle}>{info.label}</Text>
                  <Text style={styles.sub}>{request.vehicle.name} · {request.vehicle.plate}</Text>
                </View>
                <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${request.customer.phone}`)} accessibilityLabel="Call customer">
                  <Text style={styles.callText}>📞</Text>
                </Pressable>
              </View>
            </View>
            {!following && (
              <>
                <Text style={styles.cardTitle}>ඔබට කළ හැක්කේ කුමක්ද?</Text>
                <Choice icon="🔧" title="මෙතැනම හදන්න" sub="මිලක් යවන්න" label="Fix it here" onPress={() => setDraft(emptyPrice())} />
                <Choice icon="🏭" title="ගරාජයට ගෙන යන්න" sub="ධාවනය හෝ ටෝ කර" label="Take it to my garage" onPress={() => setMoving(emptyMove())} />
                <Choice icon="✋" title="මට මෙය කළ නොහැක" sub="පැමිණීමේ ගාස්තුව පමණි" label="I cannot do this" onPress={() => setCannot('')} />
              </>
            )}
            <OwnerSaid request={request} title="පාරිභෝගිකයා කීවේ" />
            <View style={styles.card}>
              <BillRow label="පැමිණීමේ ගාස්තුව" value={money(request.calloutFee)} />
            </View>
            <Text style={styles.hint}>හිමිකරු අනුමත කරන තුරු වැඩ ආරම්භ නොකරන්න.</Text>
          </>
        );
      case 'repairing': {
        if (draft) return <SosPriceForm draft={draft} breakdownId={request.breakdownId} coords={request.location.coords} retry={retry} onChange={setDraft} onBack={() => setDraft(null)} />;
        const change = dispatch.priceChange;
        return (
          <View style={styles.stack}>
            <View pointerEvents={following ? 'none' : 'auto'} style={styles.stack}>
              <View style={styles.card}>
                <Text style={styles.approved}>✓ හිමිකරු අනුමත කළා</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>අනුමත අලුත්වැඩියා මිල</Text>
                  <Text style={styles.cardTitle}>{money(repair.amount)}</Text>
                </View>
                {change?.status === 'pending' ? (
                  <>
                    <Text style={styles.sub}>අලුත් මිල {money(sosPriceTotal(change.price))} අනුමැතිය බලාපොරොත්තුවෙන්. අනුමත වන තුරු අලුත් වැඩ ආරම්භ නොකරන්න.</Text>
                    {!following && (
                      <Pressable style={styles.linkRow} onPress={withdrawSosPrice} accessibilityRole="button" accessibilityLabel="Withdraw the new price">
                        <Text style={styles.takeOver}>අලුත් මිල ආපසු ගන්න</Text>
                      </Pressable>
                    )}
                  </>
                ) : (
                  <>
                    {change?.status === 'rejected' && <Text style={styles.sub}>අලුත් මිල {money(sosPriceTotal(change.price))} අනුමත කළේ නැහැ. අනුමත වැඩ පමණක් කරන්න.</Text>}
                    {!following && (
                      <Pressable
                        style={styles.linkRow}
                        onPress={() => { setRetry(undefined); setDraft({ ...emptyPrice(), ...(dispatch.price ? { lines: dispatch.price.lines.map((l) => ({ ...l })), part: dispatch.price.part } : {}) }); }}
                        accessibilityRole="button"
                        accessibilityLabel="Change the price"
                      >
                        <Text style={styles.takeOver}>මිල වෙනස් කරන්න ›</Text>
                      </Pressable>
                    )}
                  </>
                )}
              </View>
              {!!part && (
                <View style={[styles.card, partState === 'unavailable' && styles.partWarn]} accessibilityLabel="Part">
                  <Text style={styles.cardTitle}>
                    {part.source === 'customer' ? '🙋 පාරිභෝගිකයා කොටස ගනී' : partState === 'coming' ? `🛵 කොටස එනවා · මිනි. ${part.etaMin}` : partState === 'unavailable' ? `⚠️ ${part.shopName} හට දිය නොහැක` : '✓ කොටස සූදානම්'}
                  </Text>
                  <Text style={styles.sub}>{part.name}{part.shopName ? ` · ${part.shopName}` : ''}</Text>
                  {partState === 'unavailable' && !changing && !following && (
                    <Pressable style={styles.linkRow} onPress={() => { const failed = dispatch.price!.part; setRetry(failed && { name: failed.name, shop: failed.shopName }); setDraft({ ...dispatch.price!, id: `sp-${Date.now()}`, part: undefined }); }} accessibilityRole="button" accessibilityLabel="Choose another part">
                      <Text style={styles.takeOver}>වෙනත් වෙළඳසැලක් තෝරන්න ›</Text>
                    </Pressable>
                  )}
                  {partState === 'unavailable' && !changing && !following && (
                    <Pressable style={styles.linkRow} onPress={() => cannotDoJob('කොටස ලබාගත නොහැක')} accessibilityRole="button" accessibilityLabel="Stop, the part cannot be found">
                      <Text style={styles.takeOver}>වැඩේ නතර කරන්න (පැමිණීමේ ගාස්තුව පමණි)</Text>
                    </Pressable>
                  )}
                </View>
              )}
              {!ownerJob && crewCard}
            </View>
          </View>
        );
      }
      case 'awaitingConfirm':
        return <Waiting icon="🔍" title="පාරිභෝගිකයා වාහනය පරීක්ෂා කරමින්" text="අලුත්වැඩියාව අවසන් බව පාරිභෝගිකයා තහවුරු කළ පසු QR ස්කෑන් කිරීම ආරම්භ වේ." />;
      case 'qr':
        if (dispatch.move && code === null)
          return (
            <>
              <View style={styles.hero}>
                <Text style={styles.heroText}>දැන් ගෙවන මුදල</Text>
                <Text style={styles.codeTotal}>{money(0)}</Text>
                <Text style={styles.heroText}>{`${request.customer.name.split(' ')[0]}ගේ QR කේතය ස්කෑන් කරන්න.`}</Text>
              </View>
              <View style={styles.card}>
                <Text style={styles.label}>අවසන් බිලට එකතු වේ</Text>
                <BillRow label="පැමිණීමේ ගාස්තුව" value={money(request.calloutFee)} />
                {!!sosTowOnBill(dispatch.move.tow) && <BillRow label="අපේ ටෝ ගාස්තුව" value={money(sosTowOnBill(dispatch.move.tow))} />}
              </View>
            </>
          );
        if (code !== null && !following)
          return (
            <>
              <Text style={styles.heroTitle}>හිමිකරුගේ කේතය</Text>
              <Text style={styles.heroText}>ඔවුන්ගේ තිරයේ ඇති ඉලක්කම් 6 අසන්න.</Text>
              <View style={styles.codeRow}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={styles.codeBox}>
                    <Text style={styles.codeDigit}>{code[i] ?? ''}</Text>
                  </View>
                ))}
                {/* One real field over the six boxes takes the typing. */}
                <TextInput
                  style={styles.codeInput}
                  value={code}
                  onChangeText={(t) => {
                    const digits = t.replace(/\D/g, '').slice(0, 6);
                    setCode(digits);
                    // The keyboard would cover the button that is needed next.
                    if (digits.length === 6) Keyboard.dismiss();
                    setWrongCode(false);
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  caretHidden
                  accessibilityLabel="Owner close code"
                />
              </View>
              {wrongCode && <Text style={styles.codeError}>කේතය නොගැළපේ. හිමිකරුගේ තිරයේ ඇති ඉලක්කම් නැවත අසන්න.</Text>}
              <Text style={styles.hint}>{money(dispatch.move ? 0 : total)}</Text>
              <Text style={styles.hint}>(අනුකරණය: නිවැරදි කේතය {dispatch.closeCode})</Text>
            </>
          );
        return (
          <>
            <View style={styles.hero}>
              <Text style={styles.codeTotal}>{money(total)}</Text>
              <Text style={styles.heroText}>{following ? 'තාක්ෂණිකයා හිමිකරුගේ කේතය ස්කෑන් කරයි.' : `${dispatch.cannotDo ? '' : 'වාහනය පෙන්වා, '}${request.customer.name.split(' ')[0]}ගේ QR කේතය ස්කෑන් කරන්න.`}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.label}>බිල්පත</Text>
              <BillRow label="පැමිණීමේ ගාස්තුව (OnGarage අනුමත)" value={money(request.calloutFee)} />
              <BillRow label="අලුත්වැඩියා ගාස්තුව" value={repair.needed ? money(repair.amount) : dispatch.cannotDo ? 'කළ නොහැකි විය' : dispatch.estimateDeclined ? 'අනුමත නොකළා' : 'අවශ්‍ය නොවීය'} />
              <View style={styles.divider} />
              <BillRow label="මුළු මුදල" value={money(total)} strong />
              <Text style={styles.feeNote}>මෙම සම්පූර්ණ මුදලම ඔබට (තාක්ෂණ ශිල්පියාට) ලැබේ.</Text>
            </View>
            {!following && repair.needed && (
              <Pressable style={styles.backLink} onPress={backToRepair} accessibilityRole="button" accessibilityLabel="Back to repair">
                <Text style={styles.takeOver}>‹ අලුත්වැඩියාවට ආපසු</Text>
              </Pressable>
            )}
          </>
        );
      case 'done': {
        if (dispatch.move)
          return (
            <>
              <Hero anim={popAnim} icon="✓" success title="වාහනය භාර ගත්තා" text="ගරාජ රැකියාවක් සූදානම්. වාහනය ගරාජයට ආ විට එහි සටහන් කරන්න. නැවත ඡායාරූප හෝ කේතයක් අවශ්‍ය නැත." />
              <View style={styles.card}>
                <Text style={styles.label}>SOS එකෙන් බිලට</Text>
                <BillRow label="පැමිණීමේ ගාස්තුව" value={money(request.calloutFee)} />
                {!!sosTowOnBill(dispatch.move.tow) && <BillRow label="අපේ ටෝ ගාස්තුව" value={money(sosTowOnBill(dispatch.move.tow))} />}
              </View>
            </>
          );
        // The payment record, or the question again if its sheet was closed.
        const done = bookings.find((b) => b.id === `b-${request.id}`);
        const payment = done && <PaymentNote booking={done} />;
        // The owner rates after the QR scan; the stars and tags show once they arrive.
        if (!doneReview)
          return (
            <>
              {payment}
              <Waiting icon="⭐" title="පාරිභෝගිකයා ශ්‍රේණිගත කරමින්" text="පාරිභෝගිකයා ශ්‍රේණිගත කළ පසු ඔබගේ ශ්‍රේණිගත කිරීම මෙහි පෙන්වේ." />
            </>
          );
        return (
          <>
            <Hero anim={popAnim} icon="✓" success title="ස්තූතියි!" text={`SOS බිල ${money(total)} (පැමිණීමේ ගාස්තුව ${money(request.calloutFee)}${repair.needed ? ` + අලුත්වැඩියාව ${money(repair.amount)}` : ''}).`} />
            {payment}
            <View style={[styles.card, styles.centerCard]}>
              <Text style={styles.label}>{doneReview.customer} ගේ ශ්‍රේණිගත කිරීම</Text>
              <Text style={styles.stars}>{'★'.repeat(doneReview.rating)}{'☆'.repeat(5 - doneReview.rating)}</Text>
              {!!doneReview.tags?.length && (
                <View style={styles.chips}>
                  {doneReview.tags.map((t) => (
                    <View key={t} style={[styles.choice, styles.choiceActive]}>
                      <Text style={[styles.choiceText, styles.choiceTextActive]}>{t}</Text>
                    </View>
                  ))}
                </View>
              )}
              <Text style={styles.note}>“{doneReview.text}”</Text>
            </View>
          </>
        );
      }
    }
  };

  const sendBar = (price: SosPrice) => {
    // A change to the same amount would ask the owner to approve nothing new.
    const block = priceBlock(price, stage === 'repairing' ? sosPriceTotal(dispatch.price) : undefined);
    const lines = price.lines.filter((l) => l.price > 0).map((l) => ({ ...l, label: l.label.trim() || 'අමතර අයිතමය' }));
    const toSend = { ...price, lines };
    return (
      <View style={styles.stack}>
        {!!block && <Text style={styles.reasonLine}>{block}</Text>}
        <ActionButton
          label={`${money(sosPriceTotal(toSend))} යවන්න`}
          variant="primary"
          disabled={!!block}
          onPress={() => {
            sendSosEstimate(toSend);
            setDraft(null);
          }}
        />
      </View>
    );
  };

  /** Where the move stands after the owner was asked. */
  const moveStatus = (move: NonNullable<typeof dispatch.move>) => {
    const first = request.customer.name.split(' ')[0];
    const calls = (
      <View style={styles.actions}>
        {!!move.tow.contactPhone && <ActionButton label={`${move.tow.contactName} අමතන්න`} icon="📞" variant="ghost" compact onPress={() => Linking.openURL(`tel:${move.tow.contactPhone!.replace(/\s/g, '')}`)} />}
        <ActionButton label={`${first} අමතන්න`} icon="📞" variant="ghost" compact onPress={() => Linking.openURL(`tel:${request.customer.phone}`)} />
      </View>
    );
    if (move.state === 'photos')
      return (
        <ConditionPhotos
          photos={move.photos}
          // The web keeps its file chooser (and the browser tests rely on it); a phone uses the camera inside the app.
          onAdd={(side) => (Platform.OS === 'web' ? void pickPhotos(1).then((p) => p[0] && setMovePhoto(side, p[0])) : setShooting(side))}
          renderPhoto={(uri) => <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" resizeMethod="resize" />}
        />
      );
    const [icon, title, text] =
      move.state === 'asked'
        ? ['⏳', `${first}ගේ අනුමැතිය බලාපොරොත්තුවෙන්`, 'ඔවුන් එකඟ වන තුරු වාහනය නොගෙන යන්න.']
        : move.state === 'paying'
          ? ['💰', `${first} ${move.tow.contactName} වෙත ගෙවමින්`, 'ගෙවූ බව දැන්වූ පසු ඡායාරූප ගන්න.']
          : move.tow.move === 'contactTow'
            ? ['✓', `${first} ගෙවූ බව දන්වා ඇත`, `${move.tow.contactName} · ${money(move.tow.fee)}`]
            : ['🚚', 'OnGarage ටෝ රථයක් බලාපොරොත්තුවෙන්', `${first} තමන්ගේ App එකෙන් ටෝ රථයක් ගනී.`];
    return (
      <>
        <Waiting icon={icon} title={title} text={text} />
        <TowCosts tow={move.tow} callout={request.calloutFee} paid={move.tow.move === 'contactTow' && move.state === 'waiting'} />
        {calls}
      </>
    );
  };

  const moveBar = () => {
    const move = dispatch.move;
    if (move) {
      if (move.state === 'asked')
        return (
          <Pressable style={({ pressed }) => [styles.withdraw, pressed && { opacity: 0.7 }]} onPress={withdrawSosMove} accessibilityRole="button" accessibilityLabel="Withdraw the request">
            <Text style={styles.withdrawText}>ඉල්ලීම ආපසු ගන්න</Text>
          </Pressable>
        );
      if (move.state === 'waiting') return <ActionButton label="ඡායාරූප ගන්න" icon="📷" variant="primary" onPress={startMovePhotos} />;
      if (move.state !== 'photos') return null;
      const left = SOS_CONDITION_SIDES.filter((_, i) => !move.photos[i]).length;
      return <ActionButton label={left ? `ඡායාරූප ${left}ක් ඉතිරියි` : 'ඡායාරූප යවන්න'} variant="primary" disabled={!!left} onPress={sendMovePhotos} />;
    }
    const m = moving!;
    if (!m.open) return <ActionButton label="ඊළඟ" variant="primary" disabled={!m.move} onPress={() => setMoving({ ...m, open: true })} />;
    const tow = towOf(m);
    const block = sosTowBlock(tow);
    const first = request.customer.name.split(' ')[0];
    return (
      <View style={styles.stack}>
        {!!block && <Text style={styles.reasonLine}>{block}</Text>}
        <ActionButton
          label={m.move === 'drive' ? `${first}ගෙන් අසන්න` : m.move === 'onGarage' ? `${first}ට දන්වන්න` : `${first}ට යවන්න`}
          variant="primary"
          disabled={!!block}
          onPress={() => {
            sendSosMove(tow);
            setMoving(null);
          }}
        />
      </View>
    );
  };

  const cannotCome = (
    <Pressable style={styles.cannot} onPress={() => setDropping('')} accessibilityRole="button" accessibilityLabel="I cannot come">
      <Text style={styles.cannotText}>මට එන්න බැහැ</Text>
    </Pressable>
  );
  const bottom = () => {
    if (dispatch.ownerCancelled)
      return following || !feeDue ? (
        <ActionButton label="ඉන්බොක්ස් වෙත" variant="primary" onPress={() => acknowledgeOwnerCancel()} />
      ) : (
        <View style={styles.actions}>
          <ActionButton label="තවම නැහැ" variant="ghost" compact onPress={() => acknowledgeOwnerCancel(0)} />
          <ActionButton label="ලැබුණා" icon="✓" variant="success" compact onPress={() => acknowledgeOwnerCancel(Number(got ?? request.calloutFee))} />
        </View>
      );
    if (approval?.status === 'pending') {
      return (
        <View style={styles.actions}>
          <ActionButton label="අනුමත මිලම" variant="ghost" compact onPress={() => approveRepairPrice(false)} />
          <ActionButton label={`${money(approval.amount)} අනුමත කරන්න`} icon="✓" variant="success" compact onPress={() => approveRepairPrice(true)} />
        </View>
      );
    }
    if (following) return null;
    switch (stage) {
      case 'review':
        return (
          <View style={styles.actions}>
            <ActionButton
              label="ප්‍රතික්ෂේප"
              variant="ghost"
              compact
              onPress={() => {
                closeDispatch();
              }}
            />
            {/* No technicians on the team: the owner takes the job himself, so the assign step is skipped. */}
            <ActionButton label="පිළිගන්න" icon="✓" variant="sos" compact onPress={() => (hasTeam ? setStage('assign') : assignOwnSelf())} />
          </View>
        );
      case 'awaitingCustomer':
        if (dispatch.estimateDeclined) return <ActionButton label="පැමිණීමේ ගාස්තුවෙන් රැකියාව අවසන් කරන්න" icon="✓" variant="success" onPress={completeRepair} />;
        // Its own button: the shared compact one cuts the lower vowel signs off these words.
        return (
          <Pressable style={({ pressed }) => [styles.withdraw, pressed && { opacity: 0.7 }]} onPress={withdrawSosPrice} accessibilityRole="button" accessibilityLabel="Withdraw the price">
            <Text style={styles.withdrawText}>මිල ආපසු ගන්න</Text>
          </Pressable>
        );
      case 'assign':
        return (
          <View style={styles.stack}>
            <ActionButton label="පවරන්න" icon="🚐" variant="success" disabled={!mechanicId || !vanId} onPress={() => assignCrew(mechanicId!, vanId!)} />
            {cannotCome}
          </View>
        );
      case 'arrived':
        if (dispatch.move || moving) return moveBar();
        if (draft) return sendBar(draft);
        // The three choices are in the sheet; this is the rarer case where nothing is wrong.
        return (
          <Pressable
            style={styles.cannot}
            onPress={() => {
              setRepair(0, false);
              completeRepair();
            }}
            accessibilityRole="button"
            accessibilityLabel="No repair needed"
          >
            <Text style={styles.cannotText}>අලුත්වැඩියාවක් අවශ්‍ය නැත</Text>
          </Pressable>
        );
      case 'repairing':
        if (draft) return sendBar(draft);
        return (
          <View style={styles.stack}>
            {!canComplete && <Text style={styles.reasonLine}>{changing ? 'අලුත් මිලට පිළිතුරක් ලැබුණු පසු අවසන් කළ හැක.' : partState === 'coming' ? 'කොටස ලැබුණු පසු අවසන් කළ හැක.' : 'කොටස සඳහා වෙනත් ක්‍රමයක් තෝරන්න.'}</Text>}
            <ActionButton label="වැඩේ ඉවරයි" icon="✓" variant="success" disabled={!canComplete} onPress={completeRepair} />
          </View>
        );
      case 'enroute':
        return (
          <View style={styles.stack}>
            <ActionButton label="මම පැමිණියා" icon="📍" variant="primary" onPress={() => (remainingKm > FAR_KM ? setAskFar(true) : setStage('arrived'))} />
            {!following && cannotCome}
          </View>
        );
      case 'qr':
        if (code !== null)
          return (
            <View style={styles.actions}>
              <ActionButton label="‹ ආපසු" variant="ghost" compact onPress={() => setCode(null)} />
              <ActionButton
                label={dispatch.move ? 'වාහනය භාර ගන්න' : 'රැකියාව අවසන් කරන්න'}
                variant="primary"
                compact
                disabled={code.length !== 6}
                onPress={() => (checkCloseCode(dispatch.closeCode ?? '', code) ? confirmQrScan() : setWrongCode(true))}
              />
            </View>
          );
        return (
          <View style={styles.actions}>
            <ActionButton
              label="කේතය ටයිප් කරන්න"
              variant="ghost"
              compact
              onPress={() => {
                setCode('');
                setWrongCode(false);
              }}
            />
            <ActionButton label="QR ස්කෑන්" icon="📷" variant="primary" compact onPress={confirmQrScan} />
          </View>
        );
      case 'done':
        if (dispatch.move)
          return (
            <View style={styles.actions}>
              <ActionButton label="පසුව" variant="ghost" compact onPress={closeDispatch} />
              <ActionButton
                label="රැකියාව බලන්න"
                variant="primary"
                compact
                onPress={() => {
                  setSosJobId(`b-${request.id}`);
                  closeDispatch();
                }}
              />
            </View>
          );
        return (
          <ActionButton
            label="ඉන්බොක්ස් වෙත"
            variant="primary"
            onPress={() => {
              closeDispatch();
            }}
          />
        );
      default:
        return null;
    }
  };

  const bottomBar = bottom();
  const showMap = stage === 'review' || stage === 'enroute';

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="light" />
      {/* Like the owner SOS flow: the map (or, on steps without one, a navy band) fills the top, behind the status bar; the controls float over it. */}
      <View style={[styles.topArea, showMap ? styles.topAreaMap : [styles.topAreaBand, { height: 130 + insets.top, backgroundColor: navy() }]]} onLayout={(e) => setTopH(Math.round(e.nativeEvent.layout.height))}>
        {showMap && renderMap(topH)}
        {/* The phone's clock and battery are white: a navy strip keeps them readable over the light map. */}
        {showMap && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: navy() }} />}
        <View style={[styles.topBar, { top: 12 + insets.top }]}>
          <Pressable style={styles.roundBtn} onPress={leave} accessibilityLabel="Minimize">
            <Icon name="chevron-down" size={18} strokeWidth={2.5} color={Colors.textMain} />
          </Pressable>
          <View style={styles.stepPill}>
            <View style={styles.stepPillIcon}>
              <Text style={styles.headerIconText}>🚨</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.stepPillTitle} numberOfLines={1}>
                SOS · {request.customer.name.split(' ')[0]}
              </Text>
              <View style={styles.stepSubRow}>
                {!dispatch.ownerCancelled && (
                  <View style={styles.stepChip}>
                    <Text style={styles.stepChipText}>{stageIndex + 1}/{steps.length}</Text>
                  </View>
                )}
                <Text style={styles.stepPillSub} numberOfLines={1}>{dispatch.ownerCancelled ? 'අවලංගු කළා' : dispatch.priceChange?.status === 'pending' ? SOS_STEP_NAMES.price : dispatch.move && stage === 'arrived' ? (dispatch.move.state === 'photos' ? 'ගෙන යාමට පෙර' : 'ගරාජයට') : dispatch.move && stage === 'done' ? 'භාර ගැනීම' : moving ? 'ගරාජයට' : sosStepLabel(stage)}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.stepper}>
          {!dispatch.ownerCancelled && steps.map((s, i) => (
            <View key={s} style={[styles.stepSeg, i < stageIndex && styles.stepSegDone, i === stageIndex && styles.stepSegActive]} />
          ))}
        </View>
        <View style={styles.flex1}>
          <ScrollView
            ref={sheetScroll}
            style={styles.flex1}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollAt.current.y = e.nativeEvent.contentOffset.y;
              checkTuck();
            }}
            onLayout={(e) => {
              scrollAt.current.view = e.nativeEvent.layout.height;
              checkTuck();
            }}
            onContentSizeChange={(_, h) => {
              scrollAt.current.content = h;
              checkTuck();
            }}
          >
            {body()}
          </ScrollView>
          {/* Once the job is accepted the owner can be answered in writing: OnChat, where Home has it. */}
          {activeJobs.some((j) => j.id === dispatch.id) && (
            <SosFloatingChat
              tucked={chatTucked}
              unread={unread(dispatch.id)}
              label={`Chat with ${request.customer.name}`}
              onPress={() => openChat({ id: dispatch.id, title: request.customer.name, subtitle: `SOS · ${breakdownInfo(request.breakdownId).label} · ${request.vehicle.plate}`, phone: request.customer.phone, vehicle: request.vehicle })}
            />
          )}
        </View>
        {bottomBar && <View style={styles.bottomBar}>{bottomBar}</View>}
      </View>

      {dropping !== null && (stage === 'enroute' || stage === 'assign') && !dispatch.ownerCancelled && (
        <View style={styles.scrim}>
          <Pressable style={styles.flex1} onPress={() => setDropping(null)} accessibilityLabel="Close" />
          <View style={[styles.askSheet, { paddingBottom: 16 + insets.bottom }]}>
            <Text style={styles.cardTitle}>එන්න බැරි ඇයි?</Text>
            <View style={styles.chips}>
              {DROP_REASONS.map((r) => (
                <Pressable key={r} style={[styles.reason, dropping === r && styles.reasonOn]} onPress={() => setDropping(r)} accessibilityRole="button" accessibilityLabel={`Reason ${r}`} accessibilityState={{ selected: dropping === r }}>
                  <Text style={[styles.reasonText, dropping === r && styles.reasonTextOn]}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.dropNote}>හිමිකරුට ගාස්තුවක් නැත. ඔබටද පැමිණීමේ ගාස්තුව නොලැබේ. මෙය ඔබේ වාර්තාවේ සටහන් වේ.</Text>
            <View style={styles.actions}>
              <ActionButton label="ආපසු" variant="ghost" compact onPress={() => setDropping(null)} />
              {/* Re-made when it turns on: on Android the red fill is not painted on a button that started greyed out. */}
              <ActionButton key={dropping ? 'on' : 'off'} label="එන්න බැරි බව යවන්න" variant="sos" compact disabled={!dropping} onPress={() => dropAccepted(dropping)} />
            </View>
          </View>
        </View>
      )}

      {cannot !== null && stage === 'arrived' && (
        <View style={styles.scrim}>
          <Pressable style={styles.flex1} onPress={() => setCannot(null)} accessibilityLabel="Close" />
          <View style={[styles.askSheet, { paddingBottom: 16 + insets.bottom }]}>
            <Text style={styles.cardTitle}>ඇයි කළ නොහැක්කේ?</Text>
            <View style={styles.chips}>
              {CANNOT_REASONS.map((r) => (
                <Pressable key={r} style={[styles.reason, cannot === r && styles.reasonOn]} onPress={() => setCannot(r)} accessibilityRole="button" accessibilityLabel={`Reason ${r}`} accessibilityState={{ selected: cannot === r }}>
                  <Text style={[styles.reasonText, cannot === r && styles.reasonTextOn]}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.dropNote}>{request.customer.name} ගෙවන්නේ පැමිණීමේ ගාස්තුව {money(request.calloutFee)} පමණි. ඔවුන්ට වෙනත් ගරාජයක් තෝරාගත හැක.</Text>
            <View style={styles.actions}>
              <ActionButton label="ආපසු" variant="ghost" compact onPress={() => setCannot(null)} />
              <ActionButton key={cannot ? 'on' : 'off'} label="යවන්න" variant="sos" compact disabled={!cannot} onPress={() => cannotDoJob(cannot)} />
            </View>
          </View>
        </View>
      )}

      {/* Gone at once if the owner cancels while the question is up. */}
      {askFar && stage === 'enroute' && !dispatch.ownerCancelled && (
        <View style={styles.scrim}>
          <Pressable style={styles.flex1} onPress={() => setAskFar(false)} accessibilityLabel="Close" />
          <View style={[styles.askSheet, { paddingBottom: 16 + insets.bottom }]}>
            <Text style={styles.heroTitle}>තව {remainingKm.toFixed(1)} km ඇත</Text>
            <Text style={styles.heroText}>ඔබ දැනටමත් වාහනය ළඟද? හිමිකරුට “පැමිණියා” කියා දැනුම් දේ.</Text>
            <View style={styles.actions}>
              <ActionButton label="තවම නැහැ" variant="ghost" compact onPress={() => setAskFar(false)} />
              <ActionButton label="ඔව්, පැමිණියා" variant="primary" compact onPress={() => setStage('arrived')} />
            </View>
          </View>
        </View>
      )}
      {shooting !== null && dispatch.move?.state === 'photos' && (
        <SosCamera
          side={shooting}
          onClose={() => setShooting(null)}
          onShot={(uri) => {
            setMovePhoto(shooting, uri);
            // On to the next side still without a photo.
            const next = SOS_CONDITION_SIDES.findIndex((_, i) => i !== shooting && !dispatch.move!.photos[i]);
            setShooting(next < 0 ? null : next);
          }}
        />
      )}
    </SafeAreaView>
  );
};

// ---------- Small pieces ----------

/** The sent price, line by line, with what was said about the fault. */
const PriceLines: React.FC<{ price: SosPrice }> = ({ price }) => (
  <View style={styles.card}>
    {!!price.note && <Text style={styles.detailText}>{price.note}</Text>}
    {!!price.voice && <VoiceNotePlayer note={price.voice} index={0} compact />}
    {!!price.photos?.length && <PhotoStrip photos={price.photos} height={72} />}
    {price.lines.map((l, i) => (
      <BillRow key={i} label={l.label} value={money(l.price)} />
    ))}
    {!!price.part && (
      <BillRow label={`${price.part.name}${price.part.shopName ? ` · ${price.part.shopName}` : ''}`} value={price.part.source === 'customer' ? 'පාරිභෝගිකයා ගනී' : money(price.part.price)} />
    )}
  </View>
);

// A mechanic can also go on their own bike/vehicle, so a busy van never blocks a second job.
const OWN_VEHICLE = { id: 'own', name: 'යතුරුපැදිය / පුද්ගලික වාහනය', plate: 'කාර්මිකයාගේම වාහනය' };
// The owner as a person in the assign step (his own row, first in the list).
const OWNER_ID = 'owner';
const OWNER_ROW = { id: OWNER_ID, name: 'ඔබ (ගරාජ හිමිකරු)', role: 'ගරාජ හිමිකරු', phone: '', hasApp: false };
const VANS_LOOKUP = (id?: string | null) => [...VANS, OWN_VEHICLE].find((v) => v.id === id);

/** One of the three ways forward after checking the vehicle; without `onPress` it is not available yet. */
const Choice: React.FC<{ icon: string; title: string; sub: string; label: string; onPress?: () => void }> = ({ icon, title, sub, label, onPress }) => (
  <Pressable style={({ pressed }) => [styles.way, !onPress && styles.wayOff, pressed && { opacity: 0.7 }]} onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !onPress }}>
    <View style={styles.wayIcon}>
      <Text style={styles.wayEmoji}>{icon}</Text>
    </View>
    <View style={styles.flex1}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.sub}>{sub}</Text>
    </View>
    {!!onPress && <Text style={styles.cardTitle}>›</Text>}
  </Pressable>
);

const Detail: React.FC<{ icon: string; text: string }> = ({ icon, text }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailIcon}>{icon}</Text>
    <Text style={styles.detailText}>{text}</Text>
  </View>
);

const BillRow: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.rowBetween}>
    <Text style={[strong ? styles.cardTitle : styles.detailText, { flex: 1, marginRight: 8 }]}>{label}</Text>
    <Text style={strong ? [styles.cardTitle, { color: Colors.success }] : styles.detailText}>{value}</Text>
  </View>
);

const Waiting: React.FC<{ icon: string; title: string; text: string }> = ({ icon, title, text }) => (
  <View style={styles.hero}>
    <View style={styles.radarWrap}>
      <Pulse style={styles.radarRing} maxScale={1.6} />
      <View style={styles.radarCore}>
        <Text style={styles.radarEmoji}>{icon}</Text>
      </View>
    </View>
    <Text style={styles.heroTitle}>{title}</Text>
    <Text style={styles.heroText}>{text}</Text>
  </View>
);

const Hero: React.FC<{ anim: Animated.Value; icon: string; title: string; text: string; success?: boolean }> = ({ anim, icon, title, text, success }) => (
  <View style={styles.hero}>
    <Animated.View style={[styles.heroCircle, success ? styles.heroSuccess : styles.heroGlass, { opacity: anim, transform: [{ scale: anim }] }]}>
      <Text style={styles.heroIcon}>{icon}</Text>
    </Animated.View>
    <Text style={styles.heroTitle}>{title}</Text>
    <Text style={styles.heroText}>{text}</Text>
  </View>
);

// A stronger shadow for controls floating over the map.
const FLOAT_SHADOW = { shadowColor: '#0f172a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.16, shadowRadius: 14, elevation: 5 } as const;

const styles = themedStyles(() =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: pageBg() },
    flex1: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      overflow: 'hidden',
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(239, 68, 68, 0.3)',
    },
    headerIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: 'rgba(255, 255, 255, 0.15)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.3)', justifyContent: 'center', alignItems: 'center' },
    headerIconText: { fontSize: 18 },
    headerTitle: { fontSize: 15, fontFamily: FONTS.titleBold, color: '#fff' },
    headerSubtitle: { fontSize: 10.5, fontFamily: FONTS.bodyMedium, color: '#fca5a5' },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    stepper: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4 },
    stepSeg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Colors.subtleBorder },
    stepSegDone: { backgroundColor: 'rgba(239, 68, 68, 0.6)' },
    stepSegActive: { backgroundColor: '#ef4444' },
    body: { paddingHorizontal: 6, paddingTop: 6, gap: 12, paddingBottom: 48 },
    stack: { gap: 12 },
    liveCard: { borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#d2e3fc', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb' },
    liveCall: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(16, 185, 129, 0.14)', justifyContent: 'center', alignItems: 'center' },
    liveCallText: { fontSize: 16 },
    takeOver: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    approvalCard: { borderColor: 'rgba(245, 158, 11, 0.55)', backgroundColor: getThemeMode() === 'dark' ? 'rgba(245, 158, 11, 0.08)' : '#fef7e0' },
    mapFull: { ...StyleSheet.absoluteFill },
    topArea: { overflow: 'hidden', backgroundColor: Colors.mapBg },
    topAreaMap: { height: '42%' },
    topAreaBand: { height: 130 },
    topBar: { position: 'absolute', top: 12, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
    roundBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.bgCard, justifyContent: 'center', alignItems: 'center', ...FLOAT_SHADOW },
    stepPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingLeft: 6, paddingRight: 16, borderRadius: 26, backgroundColor: Colors.bgCard, ...FLOAT_SHADOW },
    stepPillIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: getThemeMode() === 'dark' ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2', justifyContent: 'center', alignItems: 'center' },
    stepPillTitle: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    stepPillSub: { flexShrink: 1, fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: '#dc2626' },
    stepSubRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    stepChip: { paddingHorizontal: 6, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: '#fee2e2' },
    stepChipText: { fontSize: 11, lineHeight: 16, fontFamily: FONTS.bodyBold, color: '#dc2626' },
    // The step lives in a rounded sheet that overlaps the map.
    sheet: { flex: 1, marginTop: -24, backgroundColor: pageBg(), borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', shadowColor: '#3c4043', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.14, shadowRadius: 8, elevation: 8 },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.subtleBorder, marginTop: 10 },
    pinAnchor: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-50%' }] },
    garagePin: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.success, borderWidth: 3, borderColor: '#fff', justifyContent: 'center', alignItems: 'center', shadowColor: '#059669', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
    customerPin: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ef4444', borderWidth: 3, borderColor: '#fff', justifyContent: 'center', alignItems: 'center', shadowColor: '#dc2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
    vanPin: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, borderWidth: 3, borderColor: '#fff', justifyContent: 'center', alignItems: 'center', shadowColor: '#0284c7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
    pinEmoji: { fontSize: 15 },
    card: { backgroundColor: Colors.bgCard, borderRadius: 12, borderWidth: 1, borderColor: outline(), ...elevation1(), padding: 16, gap: 12 },
    centerCard: { alignItems: 'center' },
    selected: { borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#d2e3fc', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb' },
    disabledCard: { opacity: 0.5 },
    cardTitle: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    label: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sectionLabel: { fontSize: 14, fontFamily: FONTS.bodyBold, color: Colors.primary, letterSpacing: 0.2, marginTop: 4 },
    hint: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    note: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, fontStyle: 'italic', textAlign: 'center', lineHeight: 19 },
    divider: { height: 1, backgroundColor: Colors.borderColor },
    detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    detailIcon: { fontSize: 14, width: 20, textAlign: 'center' },
    detailText: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain, flexShrink: 1 },
    callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center' },
    callText: { fontSize: 17 },
    avatar: { width: 44, height: 44, borderRadius: 22, ...glassStyle(), justifyContent: 'center', alignItems: 'center' },
    avatarEmoji: { fontSize: 21 },
    status: { fontSize: 10.5, fontFamily: FONTS.bodySemiBold },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    currency: { fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.textMuted },
    priceInput: { flex: 1, fontSize: 28, fontWeight: '800', color: Colors.textMain, paddingVertical: 2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: { paddingHorizontal: 14, height: 32, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
    choiceActive: { borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#d2e3fc', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb' },
    choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    choiceTextActive: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4', fontFamily: FONTS.bodyBold },
    etaRow: { flexDirection: 'row', alignItems: 'center' },
    etaItem: { flex: 1, alignItems: 'center' },
    etaValue: { fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.textMain },
    etaDivider: { width: 1, height: 34, backgroundColor: Colors.borderColor },
    actions: { flexDirection: 'row', gap: 10 },
    withdraw: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 26, borderWidth: 1, borderColor: Colors.primary, backgroundColor: softFill(), justifyContent: 'center', alignItems: 'center' },
    withdrawText: { fontSize: 13, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.primary },
    reasonLine: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    progressTrack: { height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 3, backgroundColor: Colors.success },
    task: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
    check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1, borderColor: 'transparent', backgroundColor: softFill(), justifyContent: 'center', alignItems: 'center' },
    checkOn: { backgroundColor: Colors.success, borderColor: Colors.success },
    checkMark: { fontSize: 13, fontWeight: '900', color: '#fff' },
    taskText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyMedium, color: Colors.textMain },
    taskDone: { color: Colors.textMuted, textDecorationLine: 'line-through' },
    taskSkipped: { opacity: 0.6 },
    skipTag: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: Colors.subtleFill },
    feeNote: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.successText, lineHeight: 19 },
    codeRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 12 },
    codeBox: { width: 44, height: 52, borderRadius: 12, backgroundColor: softFill(), justifyContent: 'center', alignItems: 'center' },
    codeDigit: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    codeInput: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0 },
    codeError: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.error, textAlign: 'center' },
    codeTotal: { fontSize: 32, lineHeight: 40, fontFamily: FONTS.titleBold, color: Colors.textMain },
    backLink: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
    partWarn: { borderColor: Colors.warning },
    way: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, minHeight: 80, borderRadius: 22, backgroundColor: Colors.bgCard, ...elevation1() },
    wayOff: { opacity: 0.5, elevation: 0, shadowOpacity: 0 },
    wayIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    wayEmoji: { fontSize: 24, lineHeight: 32 },
    cannot: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    cannotText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    gotInput: { minHeight: 48, borderRadius: 12, paddingHorizontal: 12, backgroundColor: softFill(), fontSize: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    reason: { minHeight: 44, justifyContent: 'center', borderRadius: 999, paddingHorizontal: 16, backgroundColor: softFill() },
    reasonOn: { backgroundColor: Colors.primary },
    reasonText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    reasonTextOn: { color: '#ffffff' },
    dropNote: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.warning },
    scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: Colors.overlay },
    askSheet: { padding: 16, paddingTop: 20, gap: 12, backgroundColor: Colors.bgCard, borderTopLeftRadius: 26, borderTopRightRadius: 26 },
    hero: { alignItems: 'center', gap: 6, paddingVertical: 16 },
    feeBig: { fontSize: 32, lineHeight: 45, fontFamily: FONTS.titleBold, color: Colors.textMain },
    priceHero: { alignItems: 'center', paddingVertical: 16 },
    priceBig: { fontSize: 32, lineHeight: 44, fontFamily: FONTS.titleBold, color: Colors.textMain },
    approved: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.successText },
    linkRow: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
    heroCircle: { width: 84, height: 84, borderRadius: 42, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
    heroSuccess: { backgroundColor: Colors.success, shadowColor: Colors.success, shadowOpacity: 0.6, shadowRadius: 24, elevation: 8 },
    heroGlass: { ...glassStyle() },
    heroIcon: { fontSize: 36, color: '#fff', fontWeight: '900' },
    heroTitle: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
    heroText: { fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', lineHeight: 21 },
    radarWrap: { width: 84, height: 84, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
    radarRing: { position: 'absolute', width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: 'rgba(239, 68, 68, 0.6)' },
    radarCore: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#ef4444', justifyContent: 'center', alignItems: 'center' },
    radarEmoji: { fontSize: 28 },
    stars: { fontSize: 30, color: Colors.warning, letterSpacing: 4 },
    bottomBar: { padding: 16, paddingTop: 12, gap: 8, backgroundColor: Colors.bgCard, borderTopWidth: 1, borderTopColor: outline() },
  })
);
