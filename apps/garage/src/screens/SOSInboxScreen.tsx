import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BreakdownArt } from '../components/BreakdownArt';
import { PageBand } from '../components/PageBand';
import { SosFilterRow } from '../components/sos/SosFilterRow';
import { SosMapView, SosViewToggle, type SosView } from '../components/sos/SosMapView';
import { SosEstimateSentCard } from '../components/sos/SosEstimateSentCard';
import { SosRequestCard } from '../components/sos/SosRequestCard';
import { SosRequestDetail } from '../components/sos/SosRequestDetail';
import { VEHICLE_CHIPS } from '../components/sos/sosVehicles';
import { breakdownInfo, Colors, FONTS, navy, softCard, softFill, themedStyles } from '@ongarage/shared';
import { pageBg } from '../utils/material';
import { useGarage } from '../context/GarageContext';
import { STAGE_LABEL } from './SOSDispatchScreen';
import type { DispatchStage, SOSRequest } from '../types';

const NAV_H = 72; // the app's bottom tab bar overlays this screen
const STAGE_KEYS = Object.keys(STAGE_LABEL) as DispatchStage[];

/**
 * SOS requests page: a navy header (avatar + Home button + title), one filter
 * row (open / closed switch, range dropdown, vehicle dropdown), the live
 * requests and accepted jobs. Data and actions come from GarageContext.
 *
 * On opening, a pop-up lists the requests around the garage. Accepting (from
 * the pop-up or a card) opens the request detail, whose button starts the
 * existing dispatch. The garage never sets a price here; the call-out fee is
 * read-only on the detail.
 *
 * The vehicle choice is the garage's own and is kept in its profile (none ticked =
 * every vehicle). It filters the list here; the owner app does not read it yet.
 */
export const SOSInboxScreen: React.FC = () => {
  const { profile, updateProfile, isOpen, setOpen, setCoverage, setSosVehicles, requests, activeJobs, sosBlocked, declineRequest, openDispatch, resumeDispatch } = useGarage();
  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState<SosView>('list');
  // The vehicles this garage takes are kept in its profile (none ticked = every vehicle), and stays while the app is open (the profile is not saved to the phone yet).
  const vehicleIds = profile.sosVehicleIds ?? [];
  const setVehicleIds = setSosVehicles;
  const [detail, setDetail] = useState<SOSRequest | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(t);
    };
  }, []);

  // Requests in the garage's area (the chosen range). The pop-up that lists them lives on Home now.
  const inRange = requests.filter((r) => r.distanceKm <= profile.coverageKm);
  const acceptDetail = (id: string) => {
    setDetail(null);
    openDispatch(id);
  };
  const declineDetail = (id: string) => {
    setDetail(null);
    declineRequest(id);
  };

  const kinds = VEHICLE_CHIPS.filter((c) => vehicleIds.includes(c.id)).map((c) => c.kind);
  const toggleVehicle = (id: string) => setVehicleIds(vehicleIds.includes(id) ? vehicleIds.filter((x) => x !== id) : [...vehicleIds, id]);
  // The list and the map show the same requests: inside the garage's range, then the vehicle filter, in list order.
  const listed = inRange.filter((r) => !kinds.length || kinds.includes(r.vehicle.type));
  const mapRequests = listed;
  const vehicleHidden = vehicleIds.length > 0 && inRange.length > 0;
  const selectOnMap = (r: SOSRequest) => {
    setSelectedId(r.id);
    setDetail(r);
  };

  const waiting = activeJobs.filter((j) => j.stage === 'awaitingCustomer');
  const accepted = activeJobs.filter((j) => j.stage !== 'awaitingCustomer');

  const fee = profile.calloutFee ?? 500;
  const setFee = (v: number) => updateProfile({ calloutFee: v });
  // The filter row and the list / map switch, shown above the list or above the full-screen map.
  const controls = (
    <>
      <SosFilterRow
        leading={<SosViewToggle value={view} onChange={setView} />}
        coverageKm={profile.coverageKm}
        onRange={setCoverage}
        vehicleIds={vehicleIds}
        onToggleVehicle={toggleVehicle}
      />
      {/* The call-out fee the garage charges for coming out (steps of 100, never below 0). */}
      <View style={styles.feeRow}>
        <Text style={styles.feeText}>{`ඇමතුම් ගාස්තුව රු. ${fee}`}</Text>
        <View style={styles.feeBtns}>
          <Pressable style={styles.feeBtn} onPress={() => setFee(Math.max(0, fee - 100))} accessibilityRole="button" accessibilityLabel="Decrease call-out fee"><Text style={styles.feeBtnText}>−</Text></Pressable>
          <Pressable style={styles.feeBtn} onPress={() => setFee(fee + 100)} accessibilityRole="button" accessibilityLabel="Increase call-out fee"><Text style={styles.feeBtnText}>+</Text></Pressable>
        </View>
      </View>
    </>
  );

  return (
    <View style={styles.page}>
      <View>
        <PageBand
          title="SOS ඉල්ලීම්"
          right={
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="SOS switch"
              accessibilityState={{ checked: isOpen }}
              onPress={() => setOpen(!isOpen)}
              style={({ pressed }) => [styles.headSwitch, pressed && { opacity: 0.85 }]}
            >
              <View style={[styles.headTrack, isOpen && styles.headTrackOn]}>
                <View style={[styles.headThumb, isOpen && styles.headThumbOn]} />
              </View>
              <Text style={styles.headState}>{isOpen ? 'විවෘතයි' : 'වසා ඇත'}</Text>
            </Pressable>
          }
        />
        {/* The mock-up's red dot: requests are waiting. */}
        {requests.length > 0 && <View style={styles.waitDot} />}
      </View>

      {view === 'map' ? (
        // Full-screen map: the filter row and the list / map switch stay above it, and the list is hidden.
        <View style={styles.mapPage}>
          <View style={styles.mapTop}>{controls}</View>
          <SosMapView
            requests={mapRequests}
            now={now}
            center={profile.coords}
            coverageKm={profile.coverageKm}
            selectedId={selectedId}
            vehicleHidden={vehicleHidden}
            onSelect={selectOnMap}
            onClearVehicles={() => setVehicleIds([])}
          />
        </View>
      ) : (
      <ScrollView style={styles.flex1} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {controls}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>දැන් ඇති ඉල්ලීම්</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{listed.length}</Text>
          </View>
        </View>
        {listed.length === 0 && (
          <Text style={styles.empty}>
            {requests.length === 0
              ? isOpen
                ? 'නව SOS ඉල්ලීම් බලාපොරොත්තුවෙන්...'
                : 'සබැඳි වූ පසු SOS ඉල්ලීම් මෙහි පෙන්වනු ඇත.'
              : 'මේ වර්ගයේ ඉල්ලීම් නැත.'}
          </Text>
        )}
        {listed.map((r) => (
          <SosRequestCard
            key={r.id}
            request={r}
            now={now}
            blocked={!!sosBlocked}
            blockedReason={sosBlocked}
            onAccept={() => setDetail(r)}
            onDecline={() => declineRequest(r.id)}
          />
        ))}

        {accepted.map((job) => {
          const idx = Math.max(0, STAGE_KEYS.indexOf(job.stage));
          const label = breakdownInfo(job.request.breakdownId).label;
          return (
            <View key={job.id} style={styles.acceptedCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Resume accepted SOS job ${label}`}
                onPress={() => resumeDispatch(job.id)}
                style={({ pressed }) => [styles.acceptedTop, pressed && styles.pressed]}
              >
                <BreakdownArt id={job.request.breakdownId} size={44} />
                <View style={styles.flex1}>
                  <Text style={styles.acceptedTitle} numberOfLines={1}>
                    පිළිගත් SOS · {label} · {job.request.customer.name}
                  </Text>
                  <Text style={styles.acceptedSub} numberOfLines={1}>
                    {STAGE_LABEL[job.stage]}
                  </Text>
                </View>
                <View style={styles.resumePill}>
                  <Text style={styles.resumeText}>ඉදිරියට ›</Text>
                </View>
              </Pressable>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${((idx + 1) / STAGE_KEYS.length) * 100}%` }]} />
              </View>
            </View>
          );
        })}

        <SosEstimateSentCard jobs={waiting} onOpen={resumeDispatch} />
      </ScrollView>
      )}

      <SosRequestDetail
        visible={detail !== null}
        request={detail}
        now={now}
        blocked={!!sosBlocked}
        blockedReason={sosBlocked}
        onAccept={acceptDetail}
        onDecline={declineDetail}
        onClose={() => setDetail(null)}
      />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    page: { flex: 1, backgroundColor: pageBg() },
    header: {
      backgroundColor: navy(),
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 20,
      borderBottomLeftRadius: 26,
      borderBottomRightRadius: 26,
    },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headTitle: { flex: 1, fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: '#ffffff' },
    headSwitch: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
    headTrack: { width: 44, height: 26, borderRadius: 13, padding: 3, justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.3)' },
    headTrackOn: { backgroundColor: Colors.success },
    headThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff', alignSelf: 'flex-start' },
    headThumbOn: { alignSelf: 'flex-end' },
    headState: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    feeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingLeft: 16, paddingRight: 4, borderRadius: 22, backgroundColor: softFill() },
    feeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    feeBtns: { flexDirection: 'row', gap: 4 },
    feeBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    feeBtnText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: navy() },
    waitDot: { position: 'absolute', top: 8, left: 48, width: 12, height: 12, borderRadius: 6, backgroundColor: '#d92d20', borderWidth: 2, borderColor: navy() },
    content: { padding: 16, gap: 12, paddingBottom: NAV_H + 16 },
    mapPage: { flex: 1 },
    mapTop: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, gap: 12 },
    pressed: { opacity: 0.85 },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    sectionTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    countPill: { minWidth: 28, height: 28, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: '#fce8e6' },
    countPillText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.errorText },
    empty: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', paddingVertical: 16 },
    acceptedCard: { ...softCard(), borderRadius: 22, padding: 16, gap: 12 },
    acceptedTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    acceptedTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    acceptedSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.successText },
    resumePill: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.success },
    resumeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
    track: { height: 8, borderRadius: 4, backgroundColor: Colors.subtleBorder, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: Colors.success },
  })
);
