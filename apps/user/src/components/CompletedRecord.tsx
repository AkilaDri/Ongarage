import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { approvedLines, getThemeMode, Colors, FONTS, themedStyles, formatDateYear, guaranteeOffered, paymentDue, PhotoStrip, warrantyReplyDue } from '@ongarage/shared';
import { FlowButton } from './FlowButton';
import { PaymentStatus } from './workshop/PaymentStatus';
import { CustomerRatingView } from './workshop/CustomerRatingView';
import { RatingSheet } from './workshop/RatingSheet';
import { ReceiptSheet } from './workshop/ReceiptSheet';
import { WarrantySheet } from './workshop/WarrantySheet';
import { GuaranteeSheet } from './workshop/GuaranteeSheet';
import { outline } from '../utils/material';
import { useWorkshops } from '../context/WorkshopContext';
import { JobTimelineSheet } from './JobTimelineSheet';
import { countdown, formatDate, formatTime, money } from '../utils/format';

/**
 * The record of a finished job, each fact once and in the order the owner looks for it: the bill and what is owed, the warranty and what can be
 * claimed, the service record, the reviews, and last (closed until tapped) the history of how the job went.
 */
export const CompletedRecord: React.FC<{ id: string }> = ({ id }) => {
  const { workshops, acknowledgeClosed } = useWorkshops();
  const [timeline, setTimeline] = React.useState(false);
  const [history, setHistory] = React.useState(false);
  const [sheet, setSheet] = React.useState<'rate' | 'receipt' | 'warranty' | 'guarantee' | null>(null);
  const w = workshops[id];
  if (!w || w.progress.stage !== 'closed') return null;
  const p = w.progress;
  const bill = p.handover?.bill;
  const lines = [...approvedLines(p), ...(p.handover?.lateLines ?? [])];
  const agreedLines = p.diagnosis ? p.diagnosis.lines.filter((l) => !p.decision || p.decision.approvedLineIds.includes(l.id)).length : 0;
  const extras = p.extras ?? [];
  const checklist = (p.handover?.checklist ?? []).filter((c) => c.done);
  const service = p.handover?.service;
  const pay = p.payment;
  const due = paymentDue(pay);
  // A payment that needs the owner now comes before asking for a rating.
  const payNow = !!pay && pay.balance > 0 && (pay.confirm === 'pending' || due === 'today' || due === 'overdue');
  const claim = p.warrantyClaim;
  const gc = p.guaranteeClaim;
  const inWarranty = !!p.warrantyUntil && p.warrantyUntil > Date.now();
  const close = () => setSheet(null);
  const stamp = (t?: number) => (t ? `${formatDate(t)} · ${formatTime(t)}` : '');
  const claimText = !claim
    ? ''
    : claim.status === 'accepted'
      ? '✅ ගරාජය පිළිගත්තා — නොමිලේ හදයි.'
      : claim.status === 'open'
        ? warrantyReplyDue(claim) > Date.now()
          ? `⏳ ගරාජයට යවා ඇත · පැය 24 ඇතුළත පිළිතුරු දෙයි (${countdown(warrantyReplyDue(claim) - Date.now())} ඉතිරියි)`
          : '⏳ ගරාජය පැය 24 ඇතුළත පිළිතුරු දුන්නේ නැත.'
        : claim.status === 'rejected'
          ? '✕ ගරාජය ප්‍රතික්ෂේප කළා.'
          : '⚖️ OnGarage සලකා බලයි.';

  const steps = [
    { icon: '📅', label: 'වෙන් කළා', at: w.scheduledAt },
    { icon: '🚗', label: 'වාහනය භාර ගත්තා', at: p.receivedAt },
    { icon: '🔍', label: `විනිශ්චය වාර්තාව${p.diagnosis ? ` · අයිතම ${p.diagnosis.lines.length}` : ''}`, at: p.diagnosis?.sentAt },
    { icon: '✅', label: `ඔබ අනුමත කළා${p.decision ? ` · අයිතම ${agreedLines}` : ''}`, at: p.decision?.decidedAt },
    ...extras.map((x, i) => ({ icon: '➕', label: `අමතර වැඩ ${i + 1}: ${x.reason}`, at: x.sentAt })),
    { icon: '🔧', label: 'අලුත්වැඩියා අවසන්, භාර දීමට සූදානම්', at: p.handover?.readyAt },
    { icon: '🔑', label: 'ඔබගේ කේතයෙන් වසා දැමුවා', at: p.closedAt },
  ].filter((s) => !!s.at);

  return (
    <>
      {!!bill && (
        <>
          <Text style={styles.section}>බිල සහ ගෙවීම</Text>
          <View style={styles.card}>
            <Row label="එකඟ වූ වැඩ ගාස්තුව" value={money(w.agreedPrice)} />
            {lines.map((l) => (
              <Row key={l.id} label={`${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`} value={money(l.price)} />
            ))}
            <View style={styles.line} />
            <Row label="මුළු බිල" value={money(bill.total)} strong />
            {!!pay && <PaymentStatus workshop={w} />}
            {!!pay?.installments?.length && <Text style={styles.sub}>ඉතිරි ගෙවීම්: {pay.installments.map((x) => `${money(x.amount)} (${formatDate(x.at)})`).join(' · ')}</Text>}
            <View style={styles.line} />
            <Pressable style={styles.linkRow} onPress={() => setSheet('receipt')} accessibilityRole="button" accessibilityLabel="Open receipt">
              <Text style={styles.link}>🧾 රිසිට්පත{w.receiptNo ? ` ${w.receiptNo}` : ''}</Text>
              <Text style={styles.link}>›</Text>
            </Pressable>
          </View>
        </>
      )}

      <Text style={styles.section}>වගකීම</Text>
      <View style={styles.card}>
        <Text style={[styles.stepLabel, { color: inWarranty ? Colors.successText : Colors.textMuted }]}>
          🛡️ මාස {w.warrantyMonths}
          {p.warrantyUntil ? (inWarranty ? ` · ${formatDateYear(p.warrantyUntil)} දක්වා` : ' · අවසන්') : ''}
        </Text>
        {p.protected && (
          <View accessibilityLabel="Protected job">
            <Text style={styles.sub}>ආරක්ෂිත රැකියාවක් · OnGarage Guarantee</Text>
          </View>
        )}
        {claim ? <Text style={styles.sub}>{claimText}</Text> : inWarranty && <FlowButton label="ගැටලුව නැවත ආවා" variant="ghost" a11y="Warranty claim" onPress={() => setSheet('warranty')} />}
        {guaranteeOffered(p, Date.now()) && <FlowButton label="OnGarage Guarantee ඉල්ලන්න" variant="ghost" a11y="Guarantee claim" onPress={() => setSheet('guarantee')} />}
        {!!gc && (
          <Text style={styles.sub}>
            Guarantee ඉල්ලීම ({money(gc.amount)}): {GC_TEXT[gc.status]}
            {gc.garageResponse ? `\n↳ ${w.garageName}: ${gc.garageResponse}` : ''}
            {gc.split ? `\nOnGarage ${money(gc.split.guaranteePays)} · ගරාජය ${money(gc.split.garagePays)}` : ''}
          </Text>
        )}
        {!!p.handover && (
          <>
            <View style={styles.line} />
            <Text style={styles.stepLabel}>භාර දීමේදී පරීක්ෂා කළ දේ</Text>
            {checklist.map((c) => (
              <Text key={c.label} style={styles.sub}>✓ {c.label}</Text>
            ))}
            <Row label="ගැලවූ පරණ කොටස්" value={p.handover.oldPartsKept ? 'ඔබට ලබා දුන්නා' : 'තබා නැත'} />
          </>
        )}
      </View>

      {!!service && (
        <>
          <Text style={styles.section}>සේවා වාර්තාව</Text>
          <View style={styles.card}>
            <Row label="සේවා වර්ගය" value={{ full: 'සම්පූර්ණ සේවාව', oil: 'ඔයිල් මාරු කිරීම', fluids: 'ද්‍රව මාරු කිරීම' }[service.kind]} />
            <Row label="ඔඩෝමීටරය" value={`${service.mileageKm.toLocaleString('en-US')} km`} />
            {(!!service.nextServiceKm || !!service.nextServiceAt) && (
              <Row label="ඊළඟ සේවාව" value={[service.nextServiceKm ? `${service.nextServiceKm.toLocaleString('en-US')} km` : '', service.nextServiceAt ? formatDate(service.nextServiceAt) : ''].filter(Boolean).join(' · ')} />
            )}
            {!!service.notes && <Text style={styles.sub}>{service.notes}</Text>}
          </View>
        </>
      )}

      <Text style={styles.section}>සමාලෝචන</Text>
      <View style={styles.card}>
        {w.review ? (
          <>
            <Text style={styles.stepLabel}>
              ඔබ දුන්නේ <Text style={{ color: Colors.warning }}>{'★'.repeat(Math.round(w.review.rating))}{'☆'.repeat(5 - Math.round(w.review.rating))}</Text>
            </Text>
            {!!w.review.text && <Text style={styles.sub}>“{w.review.text}”</Text>}
            {!!w.review.technician && (
              <Text style={styles.sub}>👷 {w.review.technician.name} · {'★'.repeat(Math.round(w.review.technician.rating))}</Text>
            )}
            {!!w.review.reply && <Text style={styles.sub}>↳ {w.garageName}: {w.review.reply.text}</Text>}
          </>
        ) : payNow ? (
          <Text style={styles.sub}>ගෙවීම අවසන් කළ පසු ශ්‍රේණිගත කළ හැක.</Text>
        ) : (
          <FlowButton label="ශ්‍රේණිගත කරන්න" icon="⭐" variant="primary" a11y="Rate this job" onPress={() => setSheet('rate')} />
        )}
        {!!p.customerRating && (
          <>
            <View style={styles.line} />
            <CustomerRatingView workshop={w} />
          </>
        )}
      </View>

      <View style={styles.card}>
        <Pressable style={styles.linkRow} onPress={() => setHistory((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: history }} accessibilityLabel="Job history">
          <Text style={styles.stepLabel}>වැඩේ ඉතිහාසය</Text>
          <Text style={styles.link}>{history ? '▲' : '▼'}</Text>
        </Pressable>
        {history && (
          <>
            <View style={styles.line} />
            {!!w.technician && <Row label="කාර්මිකයා" value={w.technician} />}
            {!!w.subService && <Row label="සේවාව" value={w.subService} />}
            <Row label="සේවා ස්ථානය" value={w.doorstep ? 'නිවසටම පැමිණීම' : 'ගරාජයේදී'} />
            <View style={styles.line} />
            <View>
              {steps.map((s, i) => (
                <View key={i} style={styles.step}>
                  <View style={styles.rail}>
                    <Text style={styles.stepIcon}>{s.icon}</Text>
                    {i < steps.length - 1 && <View style={styles.railLine} />}
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.stepLabel}>{s.label}</Text>
                    <Text style={styles.sub}>{stamp(s.at)}</Text>
                  </View>
                </View>
              ))}
            </View>
            {!!p.checkInPhotos?.length && (
              <>
                <Text style={styles.stepLabel}>ලැබුණු විට තත්ත්වය</Text>
                <PhotoStrip photos={p.checkInPhotos} height={64} />
              </>
            )}
            <Pressable style={styles.linkRow} onPress={() => setTimeline(true)} accessibilityLabel="Open full job timeline">
              <Text style={styles.link}>සම්පූර්ණ කාල රේඛාව සහ කාර්මික වාර්තාව ›</Text>
            </Pressable>
          </>
        )}
      </View>

      <JobTimelineSheet id={timeline ? id : null} onClose={() => setTimeline(false)} />
      <RatingSheet
        workshop={sheet === 'rate' ? w : null}
        onClose={() => {
          close();
          acknowledgeClosed(id);
        }}
      />
      <ReceiptSheet workshop={sheet === 'receipt' ? w : null} onClose={close} onClaim={() => setSheet('warranty')} />
      <WarrantySheet workshop={sheet === 'warranty' ? w : null} onClose={close} />
      <GuaranteeSheet workshop={sheet === 'guarantee' ? w : null} onClose={close} />
    </>
  );
};

const GC_TEXT = { submitted: '⏳ ගරාජයේ පිළිතුර බලාපොරොත්තුවෙන්', garageResponded: '⚖️ OnGarage කණ්ඩායම සලකා බලමින්', approved: '✅ අනුමතයි', rejected: '✕ ප්‍රතික්ෂේප විය' } as const;

const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.rowBetween}>
    <Text style={[styles.sub, strong && styles.strong]}>{label}</Text>
    <Text style={[styles.sub, styles.value, strong && styles.strong]}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    section: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginTop: 12, marginBottom: 2 },
    card: { gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 26, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    line: { height: 1, backgroundColor: outline() },
    sub: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20, flexShrink: 1 },
    strong: { fontFamily: FONTS.bodyBold, color: Colors.textMain },
    step: { flexDirection: 'row', gap: 12 },
    rail: { alignItems: 'center', width: 24 },
    stepIcon: { fontSize: 15 },
    railLine: { flex: 1, width: 2, marginTop: 2, borderRadius: 1, backgroundColor: outline() },
    linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 32 },
    link: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.primary },
    value: { textAlign: 'right', color: Colors.textMain },
    stepLabel: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
