import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BreakdownArt } from '../components/BreakdownArt';
import { SosSwitchCard } from '../components/home/SosSwitchCard';
import { PageBand } from '../components/PageBand';
import { SosSettingsSheet } from '../components/sos/SosSettingsSheet';
import { SosMapView, SosViewToggle, type SosView } from '../components/sos/SosMapView';
import { SosEstimateSentCard } from '../components/sos/SosEstimateSentCard';
import { SosRequestCard } from '../components/sos/SosRequestCard';
import { SosRequestDetail } from '../components/sos/SosRequestDetail';
import { VEHICLE_CHIPS } from '../components/sos/sosVehicles';
import { breakdownInfo, Colors, FONTS, softCard, softFill, themedStyles } from '@ongarage/shared';
import { pageBg } from '../utils/material';
import { useGarage } from '../context/GarageContext';
import { STAGE_LABEL } from './SOSDispatchScreen';
import type { DispatchStage, SOSRequest } from '../types';

const NAV_H = 72; // the app's bottom tab bar overlays this screen
const STAGE_KEYS = Object.keys(STAGE_LABEL) as DispatchStage[];

/**
 * SOS requests page, top to bottom: header, the SOS switch with what is being taken (distance and vehicles, changed in a
 * sheet), the running jobs, why a new one cannot be taken, then the live requests (nearest first) as a list or a map.
 * A request has no time limit; one that leaves says why for a few seconds. Data and actions come from GarageContext.
 *
 * The red button on a card opens the request detail, whose button starts the dispatch. The garage never sets a price
 * here: the call-out fee on a card comes with the request.
 *
 * The vehicle choice is the garage's own and is kept in its profile (none ticked = every vehicle).
 */
export const SOSInboxScreen: React.FC = () => {
  const { profile, sosOn, setCoverage, setSosVehicles, requests, goneRequests, undoDecline, activeJobs, sosBlocked, declineRequest, openDispatch, resumeDispatch } = useGarage();
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  // The list and the map show the same requests: inside the garage's range, then the vehicle filter, nearest first.
  const listed = inRange.filter((r) => !kinds.length || kinds.includes(r.vehicle.type)).sort((a, b) => a.distanceKm - b.distanceKm);
  const vehicleHidden = vehicleIds.length > 0 && inRange.length > 0;
  const selectOnMap = (r: SOSRequest) => {
    setSelectedId(r.id);
    setDetail(r);
  };

  const waiting = activeJobs.filter((j) => j.stage === 'awaitingCustomer');
  const accepted = activeJobs.filter((j) => j.stage !== 'awaitingCustomer');
  const vehicleText = VEHICLE_CHIPS.filter((c) => vehicleIds.includes(c.id)).map((c) => c.label).join(', ') || 'සියලු වාහන';

  // Everything above the requests, the same for the list and the full-screen map.
  const top = (
    <>
      <SosSwitchCard settings={{ text: `${profile.coverageKm} km ඇතුළත · ${vehicleText}`, onPress: () => setSettingsOpen(true) }} />

      {accepted.map((job) => {
        const idx = Math.max(0, STAGE_KEYS.indexOf(job.stage));
        const label = breakdownInfo(job.request.breakdownId).label;
        return (
          <View key={job.id} style={styles.acceptedCard}>
            <View style={styles.acceptedStack}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Resume accepted SOS job ${label}`}
              onPress={() => resumeDispatch(job.id)}
              style={({ pressed }) => [styles.acceptedTop, pressed && styles.pressed]}
            >
              <BreakdownArt id={job.request.breakdownId} size={40} />
              <View style={styles.flex1}>
                <Text style={styles.acceptedTitle} numberOfLines={1}>{`${label} · ${job.request.vehicle.name}`}</Text>
                <Text style={styles.acceptedSub} numberOfLines={2}>{`${STAGE_LABEL[job.stage]} · ${job.request.customer.name}`}</Text>
              </View>
              <View style={styles.resumePill}>
                <Text style={styles.resumeText}>ඉදිරියට ›</Text>
              </View>
            </Pressable>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${((idx + 1) / STAGE_KEYS.length) * 100}%` }]} />
            </View>
            </View>
          </View>
        );
      })}
      <SosEstimateSentCard jobs={waiting} onOpen={resumeDispatch} />

      {sosOn && !!sosBlocked && (
        <View style={styles.warn}>
          <View style={styles.warnStack}>
            <Text style={styles.warnTitle}>{sosBlocked}</Text>
            <Text style={styles.warnText}>නිදහස් වූ පසු නව ඉල්ලීමක් භාර ගත හැක.</Text>
          </View>
        </View>
      )}

      {sosOn && (
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>{`ඉල්ලීම් ${listed.length}`}</Text>
          <SosViewToggle value={view} onChange={setView} />
        </View>
      )}
    </>
  );

  return (
    <View style={styles.page}>
      <PageBand title="SOS ඉල්ලීම්" />

      {sosOn && view === 'map' ? (
        // Full-screen map: the cards above stay, and the list is hidden.
        <View style={styles.flex1}>
          <View style={styles.mapTop}>{top}</View>
          <SosMapView
            requests={listed}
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
          {top}
          {!sosOn ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>ඉල්ලීම් නොපෙන්වයි</Text>
              <Text style={styles.emptyText}>ඉල්ලීම් ලබා ගන්න ඉහත SOS ස්විචය සක්‍රිය කරන්න.</Text>
            </View>
          ) : (
            <>
              {listed.length === 0 && goneRequests.length === 0 && (
                <View style={styles.empty}>
                  <Text style={styles.emptyTitle}>{inRange.length ? 'මේ වර්ගයේ ඉල්ලීම් නැත' : 'තවම ඉල්ලීම් නැත'}</Text>
                  <Text style={styles.emptyText}>නව ඉල්ලීමක් ආ විට මෙහි පෙන්වයි. දුර වැඩි කිරීමෙන් තවත් ඉල්ලීම් ලැබිය හැක.</Text>
                </View>
              )}
              {listed.map((r) => (
                <SosRequestCard key={r.id} request={r} now={now} blocked={!!sosBlocked} onAccept={() => setDetail(r)} onDecline={() => declineRequest(r.id)} />
              ))}
              {goneRequests.map(({ request: r, reason }) => (
                <View key={r.id} style={styles.gone}>
                  <Text style={styles.goneText} numberOfLines={1}>
                    {`${breakdownInfo(r.breakdownId).label} · ${reason === 'declined' ? 'ප්‍රතික්ෂේප කළා' : reason === 'taken' ? 'වෙනත් ගරාජයක් භාර ගත්තා' : 'පාරිභෝගිකයා අවලංගු කළා'}`}
                  </Text>
                  {reason === 'declined' && (
                    <Pressable style={styles.undo} onPress={() => undoDecline(r.id)} accessibilityRole="button" accessibilityLabel="Undo the SOS decline">
                      <Text style={styles.undoText}>ආපසු</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </>
          )}
        </ScrollView>
      )}

      <SosSettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        coverageKm={profile.coverageKm}
        onRange={setCoverage}
        vehicleIds={vehicleIds}
        onToggleVehicle={toggleVehicle}
      />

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

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1 },
      page: { flex: 1, backgroundColor: pageBg() },
      content: { paddingHorizontal: 16, paddingBottom: NAV_H + 16, gap: 12 },
      mapTop: { paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
      pressed: { opacity: 0.85 },
      sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
      sectionTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      warn: { borderRadius: 16, padding: 16, backgroundColor: '#fff3dc' },
      warnStack: { gap: 4 },
      warnTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#8a4b00' },
      warnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#8a4b00' },
      empty: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16, gap: 4 },
      emptyTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain, textAlign: 'center' },
      emptyText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
      gone: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16, borderRadius: 16, backgroundColor: softFill() },
      goneText: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      undo: { minHeight: 44, justifyContent: 'center', paddingLeft: 12 },
      undoText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.primary },
      acceptedCard: { ...softCard(), borderRadius: 22, padding: 16 },
      acceptedStack: { gap: 12 },
      acceptedTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
      acceptedTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      acceptedSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.successText },
      resumePill: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.success },
      resumeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
      track: { height: 8, borderRadius: 4, backgroundColor: Colors.subtleBorder, overflow: 'hidden' },
      fill: { height: 8, borderRadius: 4, backgroundColor: Colors.success },
    }),
  { exactType: true }
);
