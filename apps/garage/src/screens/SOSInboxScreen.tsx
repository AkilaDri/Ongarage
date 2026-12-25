import React, { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BreakdownArt } from '../components/BreakdownArt';
import { PageBand } from '../components/PageBand';
import { SosHeaderSwitch, SosHeaderTitle, SosViewButton } from '../components/sos/SosHeader';
import { SosSettingsSheet } from '../components/sos/SosSettingsSheet';
import { SosMapView, type SosView } from '../components/sos/SosMapView';
import { SosEstimateSentCard } from '../components/sos/SosEstimateSentCard';
import { SosRequestCard } from '../components/sos/SosRequestCard';
import { SosRequestDetail } from '../components/sos/SosRequestDetail';
import { sosVehiclesOf, VEHICLE_CHIPS, vehicleGroup } from '../components/sos/sosVehicles';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { breakdownInfo, Colors, FONTS, softCard, softFill, themedStyles } from '@ongarage/shared';
import { pageBg } from '../utils/material';
import { useGarage } from '../context/GarageContext';
import { STAGE_LABEL } from './SOSDispatchScreen';
import type { DispatchStage, SOSRequest } from '../types';

const UNDO_MS = 6000;
const STAGE_KEYS = Object.keys(STAGE_LABEL) as DispatchStage[];

/**
 * SOS requests page. The header is one row: the title with the number waiting, one line with what is being taken (changed
 * in a sheet) and the SOS switch; list / map is a floating button. Below the header the running jobs, why a new one cannot be taken, then the live requests (nearest first).
 * A request has no time limit; one that leaves says why for a few seconds. Data and actions come from GarageContext.
 *
 * The red button on a card opens the request detail, whose button starts the dispatch. The garage never sets a price
 * here: the call-out fee on a card comes with the request.
 *
 * The vehicle choice is the garage's own and is kept in its profile (none ticked = every vehicle).
 */
export const SOSInboxScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { profile, sosOn, setSosOn, setCoverage, setSosVehicles, requests, goneRequests, undoDecline, activeJobs, sosBlocked, declineRequest, openDispatch, resumeDispatch } = useGarage();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState<SosView>('list');
  // The vehicles this garage takes are kept in its profile (none ticked = every vehicle), and stays while the app is open (the profile is not saved to the phone yet).
  const vehicleIds = sosVehiclesOf(profile);
  const setVehicleIds = setSosVehicles;
  const [detail, setDetail] = useState<SOSRequest | null>(null);
  // The map alone, over the header and the cards above it.
  const [full, setFull] = useState(false);
  const mapFull = full && sosOn && view === 'map';
  useEffect(() => {
    if (!mapFull || Platform.OS === 'web') return;
    // Android back closes the full map first.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setFull(false);
      return true;
    });
    return () => sub.remove();
  }, [mapFull]);

  // The last tap on the switch, offered back for a few seconds.
  const [last, setLast] = useState<{ to: boolean; undo: () => void } | null>(null);
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), UNDO_MS);
    return () => clearTimeout(t);
  }, [last]);
  const toggleSos = () => setLast({ to: !sosOn, undo: setSosOn(!sosOn) });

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

  // The list and the map show the same requests: inside the garage's range, then the vehicle filter, nearest first.
  const listed = inRange.filter((r) => !vehicleIds.length || vehicleIds.includes(vehicleGroup(r.vehicle.type))).sort((a, b) => a.distanceKm - b.distanceKm);
  const vehicleHidden = vehicleIds.length > 0 && inRange.length > 0;
  const hidden = inRange.length - listed.length;
  const waiting = activeJobs.filter((j) => j.stage === 'awaitingCustomer');
  const accepted = activeJobs.filter((j) => j.stage !== 'awaitingCustomer');

  // What sits above the requests, only when there is something to say.
  const hasTop = accepted.length > 0 || waiting.length > 0 || (sosOn && !!sosBlocked);
  const top = (
    <>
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

    </>
  );

  const undoBar = !!last && last.to === sosOn && (
    <View style={styles.toast}>
      <Text style={styles.toastText}>{sosOn ? 'SOS ගනී' : 'SOS නවතා ඇත'}</Text>
      <Pressable style={styles.undo} onPress={() => { last.undo(); setLast(null); }} accessibilityRole="button" accessibilityLabel="Undo the SOS change">
        <Text style={styles.toastUndo}>ආපසු</Text>
      </Pressable>
    </View>
  );
  const bottom = insets.bottom + 16;

  return (
    <View style={styles.page}>
      {!mapFull && (
        <PageBand
          tight
          title="SOS ඉල්ලීම්"
          titleContent={<SosHeaderTitle on={sosOn} count={listed.length} coverageKm={profile.coverageKm} vehicles={vehicleIds.length ? `${vehicleIds.length}/${VEHICLE_CHIPS.length}` : ''} onPress={() => setSettingsOpen(true)} />}
          right={<SosHeaderSwitch on={sosOn} onToggle={toggleSos} />}
        />
      )}

      {sosOn && view === 'map' ? (
        // With nothing above it the map runs up under the header's curve.
        <View style={[styles.flex1, !mapFull && !hasTop && styles.mapUnder]}>
          {!mapFull && hasTop && <View style={[styles.mapTop, styles.underCurve]}>{top}</View>}
          <SosMapView
            requests={listed}
            now={now}
            center={profile.coords}
            coverageKm={profile.coverageKm}
            vehicleHidden={vehicleHidden}
            full={full}
            onFull={setFull}
            onOpen={setDetail}
            onClearVehicles={() => setVehicleIds([])}
            onList={() => setView('list')}
            footer={undoBar}
          />
        </View>
      ) : (
        <ScrollView style={[styles.flex1, styles.underCurve]} contentContainerStyle={[styles.content, { paddingBottom: bottom + 64 }]} showsVerticalScrollIndicator={false}>
          {top}
          {!sosOn ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>ඉල්ලීම් නොලැබේ</Text>
              <Text style={styles.emptyText}>SOS සක්‍රිය කළ විට නව ඉල්ලීම් මෙහි පෙන්වයි.</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Turn SOS on" onPress={toggleSos} style={({ pressed }) => [styles.turnOn, pressed && styles.pressed]}>
                <Text style={styles.turnOnText}>SOS සක්‍රිය කරන්න</Text>
              </Pressable>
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
              {hidden > 0 && <Text style={styles.emptyText}>{`වාහන පෙරහනින් ඉල්ලීම් ${hidden}ක් සැඟවී ඇත`}</Text>}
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
      {!(sosOn && view === 'map') && (
        <View style={[styles.dock, { bottom }]} pointerEvents="box-none">
          {!!undoBar && <View style={styles.dockBar}>{undoBar}</View>}
          {sosOn && <SosViewButton to="map" onPress={() => setView('map')} />}
        </View>
      )}

      <SosSettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        coverageKm={profile.coverageKm}
        onRange={setCoverage}
        vehicleIds={vehicleIds}
        onVehicles={setVehicleIds}
        count={sosOn ? listed.length : null}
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
      content: { paddingHorizontal: 16, gap: 12 },
      mapTop: { paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
      pressed: { opacity: 0.85 },
      // The first card sits 12 below the header's curve, not under all of its 20.
      underCurve: { marginTop: -8 },
      mapUnder: { marginTop: -20, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden' },
      turnOn: { minHeight: 48, marginTop: 8, paddingHorizontal: 24, borderRadius: 24, justifyContent: 'center', backgroundColor: '#16a34a' },
      turnOnText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      dock: { position: 'absolute', left: 16, right: 16, alignItems: 'flex-end', gap: 8 },
      dockBar: { alignSelf: 'stretch' },
      toast: { minHeight: 48, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#111827' },
      toastText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff' },
      toastUndo: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fbbf24' },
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
