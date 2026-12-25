import { EmptyPage } from './EmptyPage';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { categoryInfo, Colors, FONTS, getThemeMode, SERVICE_FLUIDS, SERVICE_KINDS, serviceReminder, themedStyles, vehicleIcon, type ServiceDetails, type Vehicle, MoneyText } from '@ongarage/shared';
import { useWorkshops } from '../context/WorkshopContext';
import { useSOSRecords } from '../context/SOSRecordsContext';
import { pendingRepairsOf, usePendingRepairs } from '../context/PendingRepairsContext';
import { formatDate, money } from '../utils/format';
import { elevation1, outline } from '../utils/material';
import { Sheet } from './Sheet';
import { ReceiptSheet } from './workshop/ReceiptSheet';
import { WarrantySheet } from './workshop/WarrantySheet';
import { useHandover } from '../context/HandoverContext';
import { ProfileName } from './ProfileName';

/** One finished service of a vehicle, as the garage closed it. */
export type ServiceRecord = {
  id: string;
  icon: string;
  title: string;
  garage: string;
  at: number;
  amount: number;
  receiptNo?: string;
  warrantyUntil?: number;
  technician?: string;
  rating?: number;
  kind: 'job' | 'sos';
  /** A routine service: what was done, the mileage and the next service (written by the garage at handover). */
  service?: ServiceDetails;
};

/** The latest routine service of a vehicle that says when the next one is due, with how close that is. */
export const nextServiceOf = (records: ServiceRecord[]) => {
  const latest = records.find((r) => r.service && (r.service.nextServiceAt || r.service.nextServiceKm));
  if (!latest?.service) return undefined;
  return { record: latest, service: latest.service, reminder: serviceReminder(latest.service, Date.now(), latest.service.mileageKm) };
};

/** Every finished service of one vehicle (garage jobs closed with the owner's code, and SOS services), newest first. */
export const useServiceRecords = (vehicle: Vehicle): ServiceRecord[] => {
  const { workshops } = useWorkshops();
  const { records } = useSOSRecords();
  return useMemo(() => {
    const jobs: ServiceRecord[] = Object.values(workshops)
      .filter((w) => w.progress.stage === 'closed' && w.vehicleId === vehicle.id)
      .map((w) => ({
        id: w.id,
        icon: w.icon ?? '🔧',
        title: w.title ?? categoryInfo(w.categoryId).name,
        garage: w.garageName,
        at: w.progress.closedAt ?? w.scheduledAt,
        amount: w.progress.handover?.bill.total ?? w.agreedPrice,
        receiptNo: w.receiptNo,
        warrantyUntil: w.progress.warrantyUntil,
        technician: w.technician,
        rating: w.review?.rating,
        kind: 'job' as const,
        service: w.progress.handover?.service,
      }));
    const sos: ServiceRecord[] = records
      .filter((r) => r.vehiclePlate === vehicle.plate && !r.cancelled)
      .map((r) => ({ id: r.id, icon: r.breakdown.icon, title: `SOS · ${r.breakdown.label}`, garage: r.responder.name, at: r.completedAt, amount: r.total, rating: r.rating, kind: 'sos' as const }));
    return [...jobs, ...sos].sort((a, b) => b.at - a.at);
  }, [workshops, records, vehicle.id, vehicle.plate]);
};

/**
 * A vehicle's service history in Profile: what was done, by which garage, when, what it cost, the receipt and the warranty.
 * Each finished job is its own record.
 */
export const ServiceRecordsSheet: React.FC<{ vehicle: Vehicle | null; onClose: () => void }> = ({ vehicle, onClose }) => {
  if (!vehicle) return null;
  return <Body vehicle={vehicle} onClose={onClose} />;
};

const Body: React.FC<{ vehicle: Vehicle; onClose: () => void }> = ({ vehicle, onClose }) => {
  const list = useServiceRecords(vehicle);
  const { workshops } = useWorkshops();
  const [receiptOf, setReceiptOf] = useState<string | null>(null);
  const [claimOf, setClaimOf] = useState<string | null>(null);
  const { repairs } = usePendingRepairs();
  const pending = pendingRepairsOf(repairs, vehicle.id);
  const spent = list.reduce((s, r) => s + r.amount, 0);
  // The history the previous owner handed over with the vehicle: read-only, shown apart from this owner's own records.
  const inherited = useHandover().inheritedOf(vehicle.id);
  return (
    <>
    <Sheet visible title="සේවා වාර්තා" subtitle={`${vehicle.name} · ${vehicle.plate}`} noClose onClose={onClose}>
      {pending.length > 0 && (
        <View style={styles.pendingBox} accessibilityLabel="Parts this vehicle still needs">
          <Text style={styles.pendingTitle}>🕓 වාහනයට අවශ්‍ය, පසුවට දමා ඇති කොටස්</Text>
          {pending.map((p) => (
            <View key={p.id} style={styles.pendingRow}>
              <View style={styles.flex1}>
                <Text style={styles.title} numberOfLines={2}>{p.part}{p.safety ? '  ⚠️ ආරක්ෂාව' : ''}</Text>
                <Text style={styles.sub} numberOfLines={2}>{p.reason} · {formatDate(p.noticedAt)} · SOS</Text>
              </View>
              <Text style={styles.amount}>~{money(p.price)}</Text>
            </View>
          ))}
        </View>
      )}
      {list.length === 0 && !inherited ? (
        <EmptyPage inline icon="🧾" title="සේවා වාර්තා නැත" text="ගරාජයක් මගින් මෙම වාහනයේ රැකියාවක් අවසන් කළ විට (ඔබගේ කේතයෙන් වසා දැමූ පසු) එහි වාර්තාව මෙහි එකතු වේ." />
      ) : (
        <>
          <View style={styles.summary}>
            <View style={styles.sumCol}>
              <Text style={styles.sumValue}>{list.length}</Text>
              <Text style={styles.sumLabel}>සේවා</Text>
            </View>
            <View style={styles.sumDivider} />
            <View style={styles.sumCol}>
              <MoneyText icon style={styles.sumValue}>{money(spent)}</MoneyText>
              <Text style={styles.sumLabel}>මුළු වියදම</Text>
            </View>
          </View>
          {list.map((r) => (
            <Pressable key={r.id} style={({ pressed }) => [styles.record, pressed && r.kind === 'job' && { opacity: 0.85 }]} disabled={r.kind !== 'job'} onPress={() => setReceiptOf(r.id)} accessibilityRole={r.kind === 'job' ? 'button' : undefined} accessibilityLabel={`Service record ${r.title}`}>
              <View style={styles.recordTop}>
                <View style={styles.iconTile}>
                  <Text style={styles.icon}>{r.icon}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.title} numberOfLines={2}>{r.title}</Text>
                  <ProfileName garage={r.garage}  style={styles.sub} numberOfLines={1}>{r.garage}</ProfileName>
                </View>
                <View style={styles.right}>
                  <MoneyText icon iconSize={14} style={styles.amount}>{money(r.amount)}</MoneyText>
                  <Text style={styles.sub}>{formatDate(r.at)}</Text>
                </View>
              </View>
              {!!r.service && (
                <View style={styles.serviceBox}>
                  <Text style={styles.serviceKind}>🛠️ {SERVICE_KINDS.find((k) => k.id === r.service?.kind)?.label}</Text>
                  {r.service.fluids.length > 0 && <Text style={styles.serviceLine}>වෙනස් කළ තරල: {r.service.fluids.map((f) => SERVICE_FLUIDS.find((x) => x.id === f)?.label).join(' · ')}</Text>}
                  <Text style={styles.serviceLine}>📏 මීටර් කියවීම: {r.service.mileageKm.toLocaleString('en-US')} km</Text>
                  {(r.service.nextServiceKm || r.service.nextServiceAt) && (
                    <Text style={styles.serviceNext}>🔔 ඊළඟ සේවාව: {[r.service.nextServiceAt ? formatDate(r.service.nextServiceAt) : '', r.service.nextServiceKm ? `${r.service.nextServiceKm.toLocaleString('en-US')} km` : ''].filter(Boolean).join(' · ')}</Text>
                  )}
                  {!!r.service.notes && <Text style={styles.serviceLine}>📝 {r.service.notes}</Text>}
                </View>
              )}
              <View style={styles.chips}>
                {r.kind === 'sos' && <View style={styles.chip}><Text style={styles.chipText}>🚨 SOS</Text></View>}
                {!!r.receiptNo && <View style={styles.chip}><Text style={styles.chipText}>🧾 {r.receiptNo}</Text></View>}
                {!!r.warrantyUntil && <View style={styles.chip}><Text style={styles.chipText}>🛡️ වගකීම {formatDate(r.warrantyUntil)} දක්වා</Text></View>}
                {!!r.technician && <View style={styles.chip}><Text style={styles.chipText}>👷 {r.technician}</Text></View>}
                {!!r.rating && <View style={styles.chip}><Text style={styles.chipText}>★ {r.rating}</Text></View>}
              </View>
              {r.kind === 'job' && <Text style={styles.openLink}>රිසිට්පත සහ වගකීම බලන්න ›</Text>}
            </Pressable>
          ))}
        </>
      )}
      {!!inherited && (
        <>
          <Text style={styles.inheritedHead}>පෙර හිමියාගේ වාර්තා · {inherited.records.length}</Text>
          <Text style={styles.sub}>{formatDate(inherited.receivedAt)} දින ලැබුණු, වෙනස් කළ නොහැකි වාර්තා{inherited.sharedPrices ? '' : ' (මිල බෙදා ගෙන නැත)'}.</Text>
          {inherited.records.map((r) => (
            <View key={r.id} style={styles.record} accessibilityLabel={`Previous owner record ${r.title}`}>
              <View style={styles.recordTop}>
                <View style={styles.iconTile}>
                  <Text style={styles.icon}>{r.icon}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.title} numberOfLines={2}>{r.title}</Text>
                  <ProfileName garage={r.garage}  style={styles.sub} numberOfLines={1}>{r.garage}</ProfileName>
                </View>
                <View style={styles.right}>
                  {r.amount !== undefined && <MoneyText icon iconSize={14} style={styles.amount}>{money(r.amount)}</MoneyText>}
                  <Text style={styles.sub}>{formatDate(r.at)}</Text>
                </View>
              </View>
              {!!r.service && <Text style={styles.serviceLine}>📏 මීටර් කියවීම: {r.service.mileageKm.toLocaleString('en-US')} km</Text>}
              <View style={styles.chips}>
                {r.verified && <View style={styles.chip}><Text style={styles.chipText}>✓ සත්‍යාපිත</Text></View>}
                {!!r.warrantyUntil && <View style={styles.chip}><Text style={styles.chipText}>🛡️ වගකීම {formatDate(r.warrantyUntil)} දක්වා{r.warrantyUntil > Date.now() ? ' · ඔබට හිමියි' : ''}</Text></View>}
              </View>
            </View>
          ))}
        </>
      )}
    </Sheet>
    <ReceiptSheet workshop={receiptOf ? workshops[receiptOf] ?? null : null} onClose={() => setReceiptOf(null)} onClaim={() => { setClaimOf(receiptOf); setReceiptOf(null); }} />
    <WarrantySheet workshop={claimOf ? workshops[claimOf] ?? null : null} onClose={() => setClaimOf(null)} />
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    inheritedHead: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 8 },
    pendingBox: { borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(224, 162, 67, 0.12)' : '#fef7e0', padding: 14, gap: 10 },
    pendingTitle: { fontSize: 13, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#f2c46d' : '#b06000' },
    pendingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    summary: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.12)' : '#eaf1fc', paddingVertical: 12 },
    sumCol: { flex: 1, alignItems: 'center', gap: 2 },
    sumDivider: { width: 1, height: 30, backgroundColor: getThemeMode() === 'dark' ? Colors.borderColor : '#bcd3f4' },
    sumValue: { fontSize: 18, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    sumLabel: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    openLink: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    record: { backgroundColor: Colors.bgCard, borderRadius: 22, borderWidth: 1, borderColor: outline(), padding: 14, gap: 10, ...elevation1() },
    recordTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    iconTile: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    icon: { fontSize: 20 },
    title: { fontSize: 14.5, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
    right: { alignItems: 'flex-end' },
    amount: { fontSize: 14.5, fontFamily: FONTS.titleBold, color: Colors.textMain },
    serviceBox: { gap: 4, padding: 10, borderRadius: 8, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.1)' : '#f8fafd', borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#bcd3f4' },
    serviceKind: { fontSize: 13, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    serviceLine: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 18 },
    serviceNext: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { paddingHorizontal: 10, height: 26, justifyContent: 'center', borderRadius: 8, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f3f4' },
    chipText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  })
);
