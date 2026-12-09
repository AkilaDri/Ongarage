import { FlowButton } from '../FlowButton';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CloseCode, Colors, FONTS, getThemeMode, inPersonLines, LATE_VIA_LABEL, PhotoStrip, themedStyles } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { formatDate, money } from '../../utils/format';
import { Sheet } from '../Sheet';

/**
 * Collecting the vehicle: the garage's handover report and bill first. Only when the owner
 * is happy do they show their code (QR + 6 digits) — that closes the job and starts the
 * warranty. Not happy → report a problem instead.
 */
export const HandoverSheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void; onProblem: () => void; onRate?: () => void }> = ({ workshop, onClose, onProblem, onRate }) => {
  const { showCloseCode, acknowledgeClosed, openBill } = useWorkshops();
  const [shown, setShown] = useState(workshop);
  const [codeShown, setCodeShown] = useState(false);

  // This sheet shows the bill: opening it is what lets the owner's code be made.
  useEffect(() => {
    if (workshop?.progress.billSharedAt && !workshop.progress.billOpenedAt) openBill(workshop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshop?.id, workshop?.progress.billSharedAt]);

  useEffect(() => {
    if (!workshop) return;
    setShown(workshop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshop]);
  useEffect(() => {
    if (!workshop) setCodeShown(false);
  }, [workshop]);

  const w = workshop ?? shown;
  const h = w?.progress.handover;
  if (!w || !h) return null;
  const closed = w.progress.stage === 'closed';
  const inPerson = inPersonLines(w.progress);
  const dismiss = () => {
    if (closed) acknowledgeClosed(w.id);
    onClose();
  };

  return (
    <Sheet
      visible={!!workshop}
      title={closed ? 'රැකියාව අවසන්' : 'වාහනය භාරගන්න'}
      subtitle={w.garageName}
      onClose={dismiss}
      footer={
        closed ? (
          <View style={styles.row}>
            <View style={styles.flex1}>
              <FlowButton label="පසුව" variant="ghost" onPress={dismiss} />
            </View>
            <View style={styles.flex2}>
              <FlowButton label="ශ්‍රේණිගත කරන්න" icon="⭐" variant="success" onPress={() => (onRate ? onRate() : dismiss())} />
            </View>
          </View>
        ) : codeShown ? undefined : (
          <View style={styles.row}>
            <View style={styles.flex1}>
              <FlowButton label="ගැටලුවක් ඇත" icon="⚠️" variant="ghost" onPress={onProblem} />
            </View>
            <View style={styles.flex2}>
              <FlowButton
                label={w.progress.billSharedAt ? 'හරි — කේතය පෙන්වන්න' : 'ගරාජය බිල්පත එවන තුරු'}
                variant="success"
                disabled={!w.progress.billSharedAt}
                onPress={() => {
                  setCodeShown(true);
                  showCloseCode(w.id);
                }}
              />
            </View>
          </View>
        )
      }
    >
      {closed ? (
        <View style={styles.done}>
          <Text style={styles.doneTitle}>🎉 ස්තූතියි! {money(h.bill.total)} ගෙවා රැකියාව අවසන්.</Text>
          {w.progress.warrantyUntil && (
            <Text style={styles.text}>
              🛡️ මාස {w.warrantyMonths} වගකීම · {formatDate(w.progress.warrantyUntil)} දක්වා. ගැටලුවක් ආවොත් “ක්‍රියාකාරකම්” හි වගකීම් ඉල්ලීමක් කරන්න.
            </Text>
          )}
        </View>
      ) : codeShown ? (
        <CloseCode code={w.progress.closeCode} title="මෙම කේතය ගරාජයට පෙන්වන්න" caption="ඔවුන් QR එක ස්කෑන් කරයි, නැත්නම් ඉලක්කම් 6 කියන්න. වාහනය පරීක්ෂා කිරීමට පෙර පෙන්වන්න එපා." />
      ) : (
        <>
          {/* What to do comes first: look at the vehicle, then give the code only when everything is right. */}
          <Text style={styles.lead}>වාහනය පරීක්ෂා කරන්න (ධාවනය කර බලන්න). සියල්ල හරි නම් පමණක් කේතය පෙන්වන්න.</Text>
          {w.progress.dispute?.status === 'rework' && <Text style={styles.note}>ඔබ වාර්තා කළ ගැටලුව නැවත හදා ඇත: “{w.progress.dispute.text}”</Text>}
          {/* Anything added at handover that the owner never approved comes first: it decides whether to show the code at all. */}
          {!!h.lateLines?.length && (
            <View style={styles.box}>
              <Text style={styles.note}>ගරාජය භාරදීමේදී එකතු කළ දේ (ඇප් එකෙන් අනුමැතිය නොගත්): මේවා ඔබ එකඟ වුණා නම් පමණක් කේතය පෙන්වන්න.</Text>
              {h.lateLines.map((l) => (
                <View key={l.id}>
                  <Row label={(l.kind === 'part' ? '🔩 ' : '🔧 ') + l.name} value={money(l.price)} />
                  <Text style={styles.note}>
                    {LATE_VIA_LABEL[l.via]}
                    {l.receipt?.length ? ' · රිසිට් පත ඇමුණුම්' : ''}
                  </Text>
                  {!!l.receipt?.length && <PhotoStrip photos={l.receipt} height={56} />}
                </View>
              ))}
            </View>
          )}
          {/* Agreed face to face: set against the agreed price, to be checked before the code is given. */}
          {inPerson.length > 0 && (
            <View style={styles.box} accessibilityLabel="Agreed at the garage">
              <Text style={styles.label}>ගරාජයේදී එකඟ වූ</Text>
              <Row label="මුලින් එකඟ වූ මිල" value={money(w.agreedPrice)} />
              {inPerson.map((l) => (
                <Row key={l.id} label={`+ ${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}${l.source === 'owner' ? ' (ඔබ මිලදී ගත්)' : ''}`} value={money(l.price)} />
              ))}
              <Text style={styles.note}>ඔබ එකඟ නොවූ දෙයක් ඇත්නම්, කේතය නොදී “ගැටලුවක් ඇත” තෝරන්න.</Text>
            </View>
          )}
          {/* The money, like the approval's receipt: the total last and largest. */}
          <View style={styles.card} accessibilityLabel="Bill">
            <Row label="වැඩ ගාස්තුව" value={money(h.bill.labour)} />
            <Row label="කොටස් (වෙනම බිල්පත)" value={money(h.bill.parts)} />
            <View style={styles.rule} />
            <Row label="ගෙවිය යුතු මුළු මුදල" value={money(h.bill.total)} strong />
          </View>
          <Text style={styles.label}>පෙර / පසු</Text>
          <PhotoStrip photos={[...(h.beforePhotos ?? []), ...(h.afterPhotos ?? [])]} height={84} />
          <View style={styles.box}>
            <Text style={styles.label}>ගරාජයේ පරීක්ෂා ලැයිස්තුව</Text>
            {h.checklist.map((c) => (
              <Text key={c.label} style={styles.text}>
                {c.done ? '✓' : '•'} {c.label}
              </Text>
            ))}
            {h.oldPartsKept && <Text style={styles.note}>♻️ ඉවත් කළ පැරණි කොටස් ඔබට බැලීමට තබා ඇත.</Text>}
            {(w.progress.recon ?? []).filter((r) => r.status === 'approved').map((r) => (
              <Text key={r.id} style={styles.note}>
                ♻️ ඔබගේ අවසරයෙන් Recon යෙදුවා: {r.partNames.join(', ')} · LKR {(r.genuinePrice - r.reconPrice).toLocaleString()} ක් අඩු විය
              </Text>
            ))}
          </View>
        </>
      )}
    </Sheet>
  );
};

const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.sumRow}>
    <Text style={strong ? styles.sumStrong : styles.text}>{label}</Text>
    <Text style={strong ? styles.total : styles.sumValue}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    flex2: { flex: 2 },
    row: { flexDirection: 'row', gap: 8 },
    lead: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, lineHeight: 22 },
    box: { padding: 14, borderRadius: 22, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f1f2', gap: 5 },
    card: { gap: 8, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 22, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.1, shadowRadius: 14, elevation: 3 },
    rule: { height: 1.5, backgroundColor: Colors.textMuted, opacity: 0.35 },
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, letterSpacing: 0.4 },
    text: { fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 19 },
    note: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.successText, lineHeight: 20 },
    sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    sumValue: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    sumStrong: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    total: { fontSize: 22, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.success },
    done: { padding: 14, borderRadius: 16, backgroundColor: 'rgba(16, 185, 129, 0.08)', borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.4)', gap: 8 },
    doneTitle: { fontSize: 13, fontFamily: FONTS.titleBold, color: Colors.textMain },
  })
);
