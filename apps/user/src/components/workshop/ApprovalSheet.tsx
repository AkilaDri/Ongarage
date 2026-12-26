import { FlowButton } from '../FlowButton';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { buildEstimate, Colors, estimateNumber, estimateTotals, FONTS, stopFee, sosFeesTotal, labourRateText, PhotoStrip, printBill, awaitsPrice, linePriceText, themedStyles, VoiceNotePlayer, workshopBill, type DiagnosisLine } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { formatTime, money } from '../../utils/format';
import { Sheet } from '../Sheet';
import { useProfile } from '../../context/ProfileContext';
import { useVehicles } from '../../context/VehiclesContext';
import { useNotice } from '../../context/NoticeContext';
import { useMart } from '../../context/MartContext';
import { BasketSheet } from '../mart/BasketSheet';

/**
 * The garage's diagnosis: the owner ticks the lines they agree to (all, some or none).
 * Only ticked parts are ordered and only ticked lines are billed. Stopping here costs
 * the inspection fee only. With `extraId`, the same for extra work found mid-repair
 * (saying no to all of it just means the garage finishes the agreed work).
 */
export const ApprovalSheet: React.FC<{
  workshop: OwnerWorkshop | null;
  extraId?: string;
  onClose: () => void;
  /** The answer was already given: change it (the chat's edit chip on the owner's answer line). */
  change?: boolean;
}> = ({ workshop, extraId, onClose, change }) => {
  const { approveDiagnosis, decideExtra, declineDiagnosis, changeDiagnosisDecision, changeExtraDecision } = useWorkshops();
  const [shown, setShown] = useState(workshop);
  const [picked, setPicked] = useState<string[]>([]);
  const [confirmStop, setConfirmStop] = useState(false);
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const { notify } = useNotice();
  const { enquiries, offersFor } = useMart();
  // The parts whose prices are being asked in OnMart, before the owner decides.
  const [asking, setAsking] = useState<DiagnosisLine[] | null>(null);
  // The part whose shop prices are listed.
  const [pricesOf, setPricesOf] = useState<string | null>(null);
  const { fullName } = useProfile();
  const { findVehicle } = useVehicles();

  useEffect(() => {
    if (!workshop) return;
    setShown(workshop);
    const x = extraId ? workshop.progress.extras?.find((e) => e.id === extraId) : undefined;
    const given = x ? x.decision?.approvedLineIds : workshop.progress.decision?.approvedLineIds;
    // Nothing arrives ticked: a default reads as a recommendation, and one tap must not raise the agreed price.
    setPicked(change && given ? given : []);
    setConfirmStop(false);
    setVehicleOpen(false);
    setAsking(null);
    setPricesOf(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshop?.id]);

  const w = workshop ?? shown;
  const x = extraId ? w?.progress.extras?.find((e) => e.id === extraId) : undefined;
  const d = x ? { findings: x.reason, photos: x.photos, voiceNotes: x.voiceNotes, lines: x.lines, finishBy: 0 } : w?.progress.diagnosis;
  if (!w || !d) return null;
  // Extra work builds on what is already approved; a diagnosis on the agreed price.
  // (When changing an answer, the bill without this answer is the base.)
  const baseProgress = change && x ? { ...w.progress, extras: w.progress.extras?.map((e) => (e.id === x.id ? { ...e, decision: undefined } : e)) } : w.progress;
  const approvedBefore = x ? workshopBill(w.agreedPrice, baseProgress) : undefined;
  const base = approvedBefore ? approvedBefore.total : w.agreedPrice;
  const baseParts = approvedBefore?.parts ?? 0;
  // On a job from an SOS the agreed price is the SOS fees: said on their own, not as labour.
  const fees = sosFeesTotal(w.progress);
  // What the owner pays now: the base and the ticked lines. Parts they buy themselves (in OnMart) are paid to the shop.
  const paying = estimateTotals(base, d.lines.filter((l) => picked.includes(l.id)), baseParts);
  // Parts the owner buys for the ticked jobs: paid to the shop, so said beside the total.
  const shopParts = d.lines.filter((l) => picked.includes(l.id) && l.source === 'owner');
  // The whole estimate, for the group headings.
  const all = estimateTotals(base, d.lines, baseParts);
  const number = x ? `${estimateNumber(w.id, w.progress.diagnosis?.estimateNo)}-${(w.progress.extras?.indexOf(x) ?? 0) + 1}` : estimateNumber(w.id, w.progress.diagnosis?.estimateNo);
  const v = w.vehicleId ? findVehicle(w.vehicleId) : undefined;
  const mileage = w.progress.diagnosis?.mileageKm;
  const vehicleText = v ? [[v.make, v.model, v.makeYear].filter(Boolean).join(' ') || v.name, v.plate].join(' · ') : '';
  const vehicleMore = [v?.chassisNo && `චැසි ${v.chassisNo}`, mileage && `km ${mileage.toLocaleString()}`].filter(Boolean).join(' · ');
  const baseLabel = x ? 'දැනටමත් අනුමත කළ වැඩ' : 'එකඟ වූ ගාස්තුව';
  const shortVehicle = v ? `${v.name} ${v.plate}` : '';
  // A short list reads as one; a long one is easier under labour and parts headings.
  const grouped = d.lines.length > 5;
  // One choice per job: lines that can't be done without each other are ticked together.
  const choices = [...new Set(d.lines.map((l) => l.linkId ?? l.id))].map((key) => d.lines.filter((l) => (l.linkId ?? l.id) === key));
  const openIds = choices.filter((c) => !c.some(awaitsPrice)).flatMap((c) => c.map((l) => l.id));
  const share = () =>
    printBill(buildEstimate({ number, issuedAt: x?.sentAt ?? w.progress.diagnosis?.sentAt ?? Date.now(), garage: { name: w.garageName }, customer: { name: fullName }, vehicle: [vehicleText, vehicleMore].filter(Boolean).join(' · '), title: d.findings, base, baseLabel, baseParts, fees, lines: d.lines }), (why) => notify({ icon: '⚠️', title: 'PDF එක විවෘත කළ නොහැකි විය', body: why, tone: 'danger' }));
  const toggle = (ids: string[]) => setPicked((p) => (p.includes(ids[0]) ? p.filter((x) => !ids.includes(x)) : [...p, ...ids]));

  /** The shops' prices for a part asked before deciding, cheapest first; null when it was not asked. */
  const asked = (l: DiagnosisLine) => {
    const e = enquiries.find((m) => m.enquiry.jobRef?.bookingId === w.id && m.enquiry.jobRef.lineId === l.id && m.enquiry.status !== 'cancelled' && m.enquiry.status !== 'expired');
    return e ? offersFor(e.enquiry.id).filter((o) => o.available).sort((a, b) => a.total - b.total) : null;
  };
  const detail = (l: DiagnosisLine) => {
    const source = l.source === 'order' ? 'ඔබ අනුමත කළ පසු ඇණවුම් කරයි' : l.source === 'owner' ? 'ඔබ OnMart හි මිලදී ගන්න' : '';
    return (l.kind === 'part' ? ['කොටස', l.partType, source] : ['වැඩ ගාස්තු', labourRateText(l)]).filter(Boolean).join(' · ');
  };

  const choice = (c: DiagnosisLine[], i: number) => {
    const ids = c.map((l) => l.id);
    const on = picked.includes(ids[0]);
    const blocked = c.some(awaitsPrice);
    const linked = c.length > 1;
    const name = (l: DiagnosisLine) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`;
    const owned = c.filter((l) => l.source === 'owner');
    // What a part the owner buys will cost: the cheapest price the shops sent, else what the garage could say.
    const shopPrice = (l: DiagnosisLine) => {
      const offers = asked(l);
      return offers?.length ? `${money(offers[0].total)} සිට` : l.priceKind === 'unknown' ? 'නොදනී' : linePriceText(l);
    };
    return (
      <View key={ids[0]} style={i > 0 && styles.divided}>
        <Pressable style={styles.line} disabled={blocked} onPress={() => toggle(ids)} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: blocked }} aria-checked={on} accessibilityLabel={`Approve line ${c[0].linkName ?? c[0].name}`}>
          <View style={[styles.check, on && styles.checkOn]}>{on && <Text style={styles.checkMark}>✓</Text>}</View>
          <View style={styles.flex1}>
            <View style={styles.lineTop}>
              <Text style={[styles.lineName, styles.flex1]}>{linked ? c[0].linkName ?? name(c[0]) : name(c[0])}</Text>
              {!linked && <Text style={[styles.price, (blocked || c[0].source === 'owner') && styles.priceShop]}>{linePriceText(c[0])}</Text>}
            </View>
            {linked ? (
              // One short row for each: what it is and who is paid, then the figure.
              [...c].sort((a, b) => Number(a.source === 'owner') - Number(b.source === 'owner')).map((l) => (
                <View key={l.id} style={styles.subline}>
                  <Text style={[styles.sub, styles.flex1]}>
                    {name(l)} · {l.source === 'owner' ? 'කඩයට' : 'ගරාජයට'}
                  </Text>
                  <Text style={styles.subPrice}>{l.source === 'owner' ? shopPrice(l) : linePriceText(l)}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.sub}>{detail(c[0])}</Text>
            )}
            {blocked && <Text style={styles.sub}>ගරාජය මිල එවන තුරු අනුමත කළ නොහැක.</Text>}
            {on && linked && !!owned.length && <Text style={[styles.sub, styles.rule]}>කොටස නොලැබුණොත් නොමිලේ අවලංගු කළ හැක.</Text>}
          </View>
        </Pressable>
        {owned.map((l) => {
          const offers = asked(l);
          if (!offers) {
            return (
              <Pressable key={l.id} style={styles.ask2} onPress={() => setAsking([l])} accessibilityRole="button" accessibilityLabel="Ask OnMart for the price">
                <Text style={styles.allText}>OnMart හි මිල අසන්න ›</Text>
              </Pressable>
            );
          }
          if (!offers.length) return <Text key={l.id} style={[styles.sub, styles.waiting]}>මිල අසා ඇත · පිළිතුරු එනතුරු</Text>;
          return (
            <View key={l.id}>
              <Pressable style={styles.ask2} onPress={() => setPricesOf((o) => (o === l.id ? null : l.id))} accessibilityRole="button" accessibilityState={{ expanded: pricesOf === l.id }} accessibilityLabel="Show shop prices">
                <Text style={styles.allText}>මිල {offers.length}ක් බලන්න {pricesOf === l.id ? '⌃' : '›'}</Text>
              </Pressable>
              {pricesOf === l.id &&
                offers.map((o) => (
                  <View key={o.id} style={styles.offer}>
                    <Text style={[styles.sub, styles.flex1]}>{o.shop.name} · {o.partType}</Text>
                    <Text style={styles.subPrice}>{money(o.total)}</Text>
                  </View>
                ))}
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <>
    <BasketSheet workshopId={asking ? w.id : null} lines={asking ?? undefined} onClose={() => setAsking(null)} />
    <Sheet
      visible={!!workshop && !asking}
      title={`${x ? 'අමතර වැඩ ඇස්තමේන්තුව' : 'ඇස්තමේන්තුව'}${change ? ' · වෙනස් කිරීම' : ''}`}
      subtitle={[w.garageName, shortVehicle].filter(Boolean).join(' · ')}
      headerRight={
        <Pressable style={styles.pdf} onPress={share} accessibilityRole="button" accessibilityLabel="Print the estimate">
          <Text style={styles.allText}>PDF</Text>
        </Pressable>
      }
      onClose={onClose}
      noDividers
      footer={
        confirmStop ? (
          <View style={styles.footer}>
            <Text style={styles.warn}>රැකියාව නවත්වන්නද? {w.progress.sosFees ? 'SOS ගාස්තු' : 'පරීක්ෂා ගාස්තුව'} {money(stopFee(w.progress))} පමණක් ගෙවා වාහනය ආපසු ගන්න.</Text>
            <View style={styles.row}>
              <View style={styles.flex1}>
                <FlowButton label="නැත" variant="ghost" onPress={() => setConfirmStop(false)} />
              </View>
              <View style={styles.flex1}>
                <FlowButton
                  label="ඔව්, නවත්වන්න"
                  variant="danger"
                  onPress={() => {
                    declineDiagnosis(w.id);
                    onClose();
                  }}
                />
              </View>
            </View>
          </View>
        ) : (
          // The one live total, with its breakdown above it, right over the button that agrees to it.
          <View style={styles.footer}>
            <View style={styles.totals} accessibilityLabel="Estimate total">
              <Text style={styles.sub}>වැඩ ගාස්තු {money(paying.labour - fees)} · කොටස් {money(paying.parts)}{fees ? ` · SOS ගාස්තු ${money(fees)}` : ''}</Text>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>ඔබ ගෙවන මුදල</Text>
                <Text style={styles.hero}>{money(paying.total)}</Text>
              </View>
              {!!shopParts.length && <Text style={styles.sub}>{shopParts.map((l) => l.name).join(', ')} මිල වෙනම, වෙළඳසැලට</Text>}
            </View>
            <FlowButton
              label={change ? 'වෙනස්කම් සුරකින්න' : picked.length ? 'අනුමත කරන්න' : x ? 'අමතර නැතිව දිගටම' : 'එකඟ වූ වැඩ පමණක් අනුමත කරන්න'}
              icon="✓"
              variant="success"
              onPress={() => {
                if (change) {
                  if (x) changeExtraDecision(w.id, x.id, picked);
                  else changeDiagnosisDecision(w.id, picked);
                } else if (x) decideExtra(w.id, x.id, picked);
                else approveDiagnosis(w.id, picked);
                onClose();
              }}
            />
          </View>
        )
      }
    >
      {/* 1. Start here: what the garage found, with its picture beside it. */}
      <View style={styles.evidence}>
        {d.photos?.length === 1 && (
          <View style={styles.photo}>
            <PhotoStrip photos={d.photos} height={88} />
            <View style={styles.expand} pointerEvents="none">
              <Text style={styles.expandMark}>⤢</Text>
            </View>
          </View>
        )}
        <View style={styles.flex1}>
          <Text style={styles.label}>ගරාජය සොයාගත් දේ</Text>
          <Text style={styles.findings}>{d.findings}</Text>
        </View>
      </View>
      {(d.photos?.length ?? 0) > 1 && <PhotoStrip photos={d.photos!} height={88} />}
      {d.voiceNotes?.map((n, i) => <VoiceNotePlayer key={n.id} note={n} index={i} />)}

      {/* 2. The choice: the only box on the page. What is already agreed is one quiet line under it. */}
      <View style={styles.choose}>
        <View style={styles.chooseHead}>
          <Text style={styles.heading}>තෝරන ඒවා පමණක් අය කෙරේ</Text>
          {openIds.length > 0 && choices.length > 1 && (
            <Pressable style={styles.all} onPress={() => setPicked(picked.length === openIds.length ? [] : openIds)} accessibilityRole="button" accessibilityLabel="Select every line">
              <Text style={styles.allText}>{picked.length === openIds.length ? 'ඉවත් කරන්න' : 'සියල්ල'}</Text>
            </Pressable>
          )}
        </View>
        {/* A long list is easier under labour and parts headings; a linked job sits with the parts. */}
        {choices.length > 5 ? (
          [
            { title: 'කොටස්', list: choices.filter((c) => c.some((l) => l.kind === 'part')) },
            { title: 'වැඩ ගාස්තු', list: choices.filter((c) => !c.some((l) => l.kind === 'part')) },
          ]
            .filter((g) => g.list.length)
            .map((g) => (
              <View key={g.title}>
                <Text style={styles.group}>{g.title}</Text>
                <View style={styles.card}>{g.list.map(choice)}</View>
              </View>
            ))
        ) : (
          <View style={styles.card}>{[...choices].sort((a, b) => Number(b.some((l) => l.kind === 'part')) - Number(a.some((l) => l.kind === 'part'))).map(choice)}</View>
        )}
        <View style={styles.agreed} accessibilityLabel="Already agreed">
          <Text style={[styles.sub, styles.flex1]}>{x ? 'දැනටමත් අනුමත කළ වැඩ' : 'කලින් එකඟ වූ ගාස්තුව'}</Text>
          <Text style={styles.sub}>{money(base)}</Text>
        </View>
      </View>

      {/* 3. Facts to scan, name then value, and the reference under them. */}
      <View style={styles.facts}>
        {!!d.finishBy && <Fact name="⏱️ අවසන් වීම" value={`${formatTime(d.finishBy)} පමණ`} />}
        {!!w.warrantyMonths && <Fact name="🛡️ වගකීම" value={`මාස ${w.warrantyMonths}`} />}
        {!!x && !change && <Fact name="🔧 ඔබ පිළිතුරු දෙන තුරු" value="අනුමත වැඩ දිගටම" />}
        <Pressable style={styles.fact} onPress={() => setVehicleOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: vehicleOpen }} accessibilityLabel="Vehicle details">
          <Text style={styles.factName}>🚗 වාහන විස්තර</Text>
          <Text style={styles.allText}>{vehicleOpen ? '⌃' : '›'}</Text>
        </Pressable>
      </View>
      {vehicleOpen && <Text style={styles.sub}>{[number, vehicleText, vehicleMore].filter(Boolean).join(' · ')}</Text>}
      {x || change ? (
        <Pressable
          style={styles.link}
          onPress={() => {
            if (x) (change ? changeExtraDecision : decideExtra)(w.id, x.id, []);
            else changeDiagnosisDecision(w.id, []);
            onClose();
          }}
          accessibilityRole="button"
        >
          <Text style={styles.stopText}>{x ? 'අමතර වැඩ එපා' : 'කිසිවක් එපා'}</Text>
        </Pressable>
      ) : (
        <Pressable style={styles.link} onPress={() => setConfirmStop(true)} accessibilityRole="button" accessibilityLabel="Stop the job">
          <Text style={styles.stopText}>රැකියාව නවත්වන්න</Text>
        </Pressable>
      )}
    </Sheet>
    </>
  );
};

const Fact: React.FC<{ name: string; value: string }> = ({ name, value }) => (
  <View style={styles.fact}>
    <Text style={styles.factName}>{name}</Text>
    <Text style={styles.factValue}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    subline: { flexDirection: 'row', gap: 12, marginTop: 8 },
    rule: { marginTop: 8 },
    subPrice: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    waiting: { marginLeft: 52, marginBottom: 12 },
    offer: { flexDirection: 'row', gap: 12, marginLeft: 52, marginRight: 16, marginBottom: 8 },
    // 24 between blocks (the sheet's own 12 plus 12), 8 within them.
    evidence: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 8 },
    label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    findings: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    photo: { height: 88 },
    expand: { position: 'absolute', right: 4, bottom: 4, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
    expandMark: { fontSize: 13, color: '#ffffff' },
    facts: { marginTop: 12 },
    fact: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
    factName: { flexShrink: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    factValue: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    // Under the job's text, past the tick box.
    ask2: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginLeft: 52 },
    choose: { gap: 8, marginTop: 12 },
    chooseHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    heading: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    all: { minHeight: 44, justifyContent: 'center' },
    group: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginBottom: 4 },
    card: { borderRadius: 16, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, overflow: 'hidden' },
    line: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
    divided: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
    agreed: { flexDirection: 'row', gap: 12, paddingHorizontal: 16 },
    pdf: { minHeight: 44, minWidth: 56, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    row: { flexDirection: 'row', gap: 12 },
    footer: { gap: 8 },
    warn: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.warning, lineHeight: 20 },
    allText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    stopText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    sub: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    lineTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.subtleBorder, justifyContent: 'center', alignItems: 'center' },
    checkOn: { backgroundColor: Colors.success, borderColor: Colors.success },
    checkMark: { fontSize: 13, fontWeight: '900', color: '#fff' },
    lineName: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    price: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    priceShop: { color: Colors.textMuted },
    hero: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.success },
    totals: { gap: 4, paddingHorizontal: 4 },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    totalLabel: { flexShrink: 1, fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  })
);
