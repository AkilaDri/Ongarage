import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { approvedLines, categoryInfo, Colors, dayText, FONTS, getThemeMode, sosFeeLines, themedStyles, workshopBill, MoneyText } from '@ongarage/shared';
import { useVehicles } from '../../context/VehiclesContext';
import type { OwnerWorkshop } from '../../context/WorkshopContext';
import { formatDate, formatTime, money } from '../../utils/format';
import { Sheet } from '../Sheet';
import { ApprovalProof } from '../ApprovalProof';
import { ProfileName } from '../ProfileName';

/**
 * The receipt of a job closed with the owner's code: labour and parts billed separately,
 * line by line, with the warranty it carries. (A backend would issue and store it.)
 */
export const ReceiptSheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void; /** Start a warranty claim for this job (offered while the warranty is valid and no claim is open). */ onClaim?: () => void }> = ({ workshop, onClose, onClaim }) => {
  const { findVehicle } = useVehicles();
  const [shown, setShown] = useState(workshop);
  useEffect(() => {
    if (workshop) setShown(workshop);
  }, [workshop]);

  const w = workshop ?? shown;
  if (!w) return null;
  const p = w.progress;
  const lines = approvedLines(p);
  const labourLines = lines.filter((l) => l.kind === 'labour');
  const partLines = lines.filter((l) => l.kind === 'part' && l.source !== 'owner');
  const bill = p.handover?.bill ?? workshopBill(w.agreedPrice, p);
  const v = w.vehicleId ? findVehicle(w.vehicleId) : undefined;
  const title = w.title ?? categoryInfo(w.categoryId).name;

  return (
    <Sheet visible={!!workshop} title="රිසිට්පත" subtitle={w.receiptNo ?? ''} onClose={onClose}>
      <View style={styles.paper}>
        <ProfileName garage={w.garageName}  style={styles.garage}>{w.garageName}</ProfileName>
        <Text style={styles.sub}>
          {title}
          {v ? ` · ${v.name} ${v.plate}` : ''}
        </Text>
        {!!p.closedAt && (
          <Text style={styles.sub}>
            {formatDate(p.closedAt)} · {formatTime(p.closedAt)}
            {w.technician ? ` · 🧑‍🔧 ${w.technician}` : ''}
          </Text>
        )}
        <View style={styles.rule} />

        <Text style={styles.section}>වැඩ ගාස්තුව</Text>
        {!!w.offer?.amount && <Row label="මුල් මිල" value={money(w.agreedPrice + w.offer.amount)} />}
        {!!w.offer?.amount && <Row label={`${w.offer.icon} ${w.offer.title}`} value={`−${money(w.offer.amount)}`} />}
        {!p.sosFees && <Row label="එකඟ වූ මිල" value={money(w.agreedPrice)} />}
        {labourLines.map((l) => (
          <Row key={l.id} label={l.name} value={money(l.price)} />
        ))}
        <Row label="වැඩ උප එකතුව" value={money(bill.labour)} strong />

        <Text style={styles.section}>කොටස් (වෙනම බිල්පත)</Text>
        {partLines.length ? (
          partLines.map((l) => <Row key={l.id} label={`${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''} · ${l.partType}`} value={money(l.price)} />)
        ) : (
          <Text style={styles.sub}>කොටස් නැත</Text>
        )}
        <Row label="කොටස් උප එකතුව" value={money(bill.parts)} strong />
        {!!p.sosFees && <Text style={styles.section}>SOS ගාස්තු</Text>}
        {sosFeeLines(p).map((l) => <Row key={l.name} label={l.name} value={money(l.amount)} />)}
        <View style={styles.rule} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{p.payment && p.payment.balance > 0 ? 'මුළු බිල' : 'ගෙවූ මුළු මුදල'}</Text>
          <MoneyText icon style={styles.total}>{money(bill.total)}</MoneyText>
        </View>
        {!!p.payment && p.payment.balance > 0 && (
          <>
            <Row label="ගෙවූ මුදල" value={money(p.payment.received)} />
            {/* What is still owed and by when, set apart: the date is the garage's agreed one. */}
            <View style={styles.owed} accessibilityLabel="Balance owed">
              <Text style={styles.owedLabel}>{`ඉතිරි · ${dayText(p.payment.promisedAt ?? p.payment.recordedAt)} දක්වා`}</Text>
              <Text style={styles.owedValue}>{money(p.payment.balance)}</Text>
            </View>
          </>
        )}
        <ApprovalProof workshop={w} />
        <View style={styles.rule} />
        <Text style={styles.ok}>✓ ඔබගේ කේතයෙන් තහවුරු කළා — OnGarage වාර්තාවේ සටහන් විය</Text>
        {!!p.warrantyUntil && (
          <Text style={styles.sub}>
            🛡️ මාස {w.warrantyMonths} වගකීම · {formatDate(p.warrantyUntil)} දක්වා{p.warrantyUntil < Date.now() ? ' (අවසන්)' : ''}
          </Text>
        )}
        {!!onClaim && !!p.warrantyUntil && p.warrantyUntil >= Date.now() && p.warrantyClaim?.status !== 'open' && (
          <Pressable style={styles.claimLink} onPress={onClaim} accessibilityRole="button" accessibilityLabel="Start a warranty claim">
            <Text style={styles.claimText}>ගැටලුව නැවත ආවා ›</Text>
          </Pressable>
        )}
        {(p.recon ?? []).some((r) => r.status === 'approved') && <Text style={styles.sub}>♻️ ඔබගේ අවසරයෙන් Recon කොටස් යෙදුවා.</Text>}
      </View>
    </Sheet>
  );
};

const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text>
    <Text style={[styles.rowValue, strong && styles.strong]}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    paper: { padding: 18, borderRadius: 22, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 6 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.1, shadowRadius: 14, elevation: 3, gap: 5 },
    garage: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    rule: { height: 1, backgroundColor: Colors.borderColor, marginVertical: 6 },
    section: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginTop: 4 },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
    rowLabel: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    rowValue: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    strong: { fontFamily: FONTS.bodyBold, color: Colors.textMain },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    owed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    owedLabel: { flex: 1, fontSize: 14, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    owedValue: { fontSize: 16, fontFamily: FONTS.titleBold, color: '#b45309' },
    total: { fontSize: 22, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.success },
    claimLink: { minHeight: 44, justifyContent: 'center' },
    claimText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    ok: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.successText },
  })
);
