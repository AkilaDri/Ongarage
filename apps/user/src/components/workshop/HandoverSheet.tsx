import { FlowButton } from '../FlowButton';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { approvedLines, CloseCode, Colors, FONTS, getThemeMode, inPersonLines, LATE_VIA_LABEL, PhotoStrip, themedStyles, workshopBill } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { formatDate, money } from '../../utils/format';
import { Sheet } from '../Sheet';
import { useNotice } from '../../context/NoticeContext';
import { useProfile } from '../../context/ProfileContext';
import { useVehicles } from '../../context/VehiclesContext';
import { printJobBill } from '../../utils/jobBill';

/**
 * Collecting the vehicle: the garage's handover report and bill first. Only when the owner
 * is happy do they show their code (QR + 6 digits) — that closes the job and starts the
 * warranty. Not happy → report a problem instead.
 */
export const HandoverSheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void; onProblem: () => void; onRate?: () => void }> = ({ workshop, onClose, onProblem, onRate }) => {
  const { workshops, showCloseCode, acknowledgeClosed, openBill } = useWorkshops();
  const [shown, setShown] = useState(workshop);
  const [codeShown, setCodeShown] = useState(false);
  const [checksOpen, setChecksOpen] = useState(false);
  const { notify } = useNotice();
  const { fullName } = useProfile();
  const { findVehicle } = useVehicles();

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
    if (!workshop) {
      setCodeShown(false);
      setChecksOpen(false);
    }
  }, [workshop]);

  const w = workshop ?? shown;
  const h = w?.progress.handover;
  if (!w || !h) return null;
  const closed = w.progress.stage === 'closed';
  const inPerson = inPersonLines(w.progress);
  const v = w.vehicleId ? findVehicle(w.vehicleId) : undefined;
  // What the owner said yes to, against what is asked for now.
  const approved = workshopBill(w.agreedPrice, w.progress).total;
  const difference = h.bill.total - approved;
  // What is still owed to this garage for earlier jobs: due now, kept apart from this bill so the approved figure does not change.
  const earlier = Object.values(workshops).reduce((sum, o) => sum + (o.id !== w.id && o.garageName === w.garageName && o.progress.payment?.confirm !== 'disputed' ? o.progress.payment?.balance ?? 0 : 0), 0);
  // What the owner can check on the vehicle; the rest of the garage's list is routine and folds away.
  const fitted = [...approvedLines(w.progress), ...(h.lateLines ?? [])];
  const done = new Set(h.checklist.filter((c) => c.done).map((c) => c.label));
  const routine = h.checklist.filter((c) => !fitted.some((l) => l.name === c.label));
  const print = () => printJobBill(w, fullName, v, (why) => notify({ icon: '⚠️', title: 'PDF එක විවෘත කළ නොහැකි විය', body: why, tone: 'danger' }));
  const dismiss = () => {
    if (closed) acknowledgeClosed(w.id);
    onClose();
  };

  return (
    <Sheet
      visible={!!workshop}
      title={closed ? 'රැකියාව අවසන්' : 'වාහනය භාරගන්න'}
      subtitle={[w.garageName, v ? `${v.name} ${v.plate}` : ''].filter(Boolean).join(' · ')}
      headerRight={
        w.progress.billSharedAt && !codeShown ? (
          <Pressable style={styles.pdf} onPress={print} accessibilityRole="button" accessibilityLabel="Print the bill">
            <Text style={styles.link}>PDF</Text>
          </Pressable>
        ) : undefined
      }
      noDividers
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
          // One wide main action; saying something is wrong stands under it.
          <View style={styles.footer}>
            <FlowButton
              label={w.progress.billSharedAt ? 'හරි — කේතය පෙන්වන්න' : 'ගරාජය බිල්පත එවන තුරු'}
              icon="✓"
              variant="success"
              disabled={!w.progress.billSharedAt}
              onPress={() => {
                setCodeShown(true);
                showCloseCode(w.id);
              }}
            />
            <Pressable style={styles.linkRow} onPress={onProblem} accessibilityRole="button">
              <Text style={styles.problem}>ගැටලුවක් ඇත</Text>
            </Pressable>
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
          {/* 1. The amount, already checked against what was approved. */}
          <View style={styles.amount} accessibilityLabel="Bill">
            <Text style={styles.label}>ගෙවිය යුතු මුදල</Text>
            <Text style={styles.total}>{money(h.bill.total)}</Text>
            <Text style={difference ? styles.differs : styles.note}>
              {difference ? `⚠️ ඔබ අනුමත කළ මුදලට වඩා ${money(Math.abs(difference))} ${difference > 0 ? 'වැඩියි' : 'අඩුයි'}` : '✓ ඔබ අනුමත කළ මුදලමයි'}
            </Text>
            <Text style={styles.label}>වැඩ ගාස්තු {money(h.bill.labour)} · කොටස් {money(h.bill.parts)}{h.bill.fees ? ` · SOS ගාස්තු ${money(h.bill.fees)}` : ''}</Text>
          </View>
          {earlier > 0 && (
            <View style={styles.earlier} accessibilityLabel="Earlier balance">
              <View style={styles.earlierRow}>
                <Text style={styles.earlierText}>කලින් හිඟ මුදල</Text>
                <Text style={styles.earlierText}>{money(earlier)}</Text>
              </View>
              <Text style={styles.label}>මෙම බිලට අමතරව, දැන් {w.garageName} ට ගෙවන්න.</Text>
            </View>
          )}

          {/* 2. What to look at before giving the code. */}
          <View style={styles.block}>
            <Text style={styles.heading}>කේතය දීමට පෙර බලන්න</Text>
            <View style={styles.card}>
              <View style={styles.check}>
                <Text style={styles.name}>ධාවනය කර බලන්න</Text>
              </View>
              {fitted.map((l) => (
                <View key={l.id} style={[styles.check, styles.divided]}>
                  <Text style={styles.name}>
                    {l.name}
                    {l.qty > 1 ? ` ×${l.qty}` : ''}
                  </Text>
                  {done.has(l.name) && <Text style={styles.note}>✓ කළා</Text>}
                </View>
              ))}
              {h.oldPartsKept && (
                <View style={[styles.check, styles.divided]}>
                  <Text style={styles.name}>පැරණි කොටස් බලන්න</Text>
                  <Text style={styles.label}>තබා ඇත</Text>
                </View>
              )}
            </View>
            {(w.progress.recon ?? []).filter((r) => r.status === 'approved').map((r) => (
              <Text key={r.id} style={styles.label}>
                ♻️ ඔබගේ අවසරයෙන් Recon යෙදුවා: {r.partNames.join(', ')} · {money(r.genuinePrice - r.reconPrice)} ක් අඩු විය
              </Text>
            ))}
          </View>

          {/* 3. The proof, then the garage's routine checks. */}
          <View style={styles.block}>
            {[
              { name: 'පෙර', photos: h.beforePhotos ?? w.progress.checkInPhotos ?? [] },
              { name: 'පසු', photos: h.afterPhotos ?? [] },
            ]
              .filter((g) => g.photos.length)
              .map((g) => (
                <View key={g.name} style={styles.photos}>
                  <Text style={styles.photoName}>{g.name}</Text>
                  <View style={styles.flex1}>
                    <PhotoStrip photos={g.photos} height={64} />
                  </View>
                </View>
              ))}
            {routine.length > 0 && (
              <Pressable style={styles.check} onPress={() => setChecksOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: checksOpen }} accessibilityLabel="Garage checks">
                <Text style={styles.label}>ගරාජයේ අනෙක් පරීක්ෂා ({routine.length})</Text>
                <Text style={styles.link}>{checksOpen ? '⌃' : '›'}</Text>
              </Pressable>
            )}
            {checksOpen &&
              routine.map((c) => (
                <Text key={c.label} style={styles.label}>
                  {c.done ? '✓' : '•'} {c.label}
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
    footer: { gap: 4 },
    linkRow: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    problem: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    pdf: { minHeight: 44, minWidth: 56, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    link: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    // 24 between blocks (the sheet's own 12 plus 12), 8 within them.
    earlier: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(245, 158, 11, 0.16)' : '#fef7e0' },
    earlierRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    earlierText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    amount: { gap: 4 },
    block: { gap: 8, marginTop: 12 },
    box: { padding: 16, borderRadius: 16, backgroundColor: Colors.subtleFill, gap: 4 },
    heading: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    card: { borderRadius: 16, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, paddingHorizontal: 16 },
    check: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
    divided: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
    name: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.successText },
    differs: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    total: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.success },
    photos: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    photoName: { width: 40, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    sumStrong: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    text: { fontSize: 15, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 22 },
    sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    sumValue: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    done: { padding: 16, borderRadius: 16, backgroundColor: 'rgba(16, 185, 129, 0.08)', borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.4)', gap: 8 },
    doneTitle: { fontSize: 13, fontFamily: FONTS.titleBold, color: Colors.textMain },
  })
);
