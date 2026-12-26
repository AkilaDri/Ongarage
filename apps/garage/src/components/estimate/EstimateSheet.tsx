import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ActionButton,
  Colors,
  FONTS,
  PhotoStrip,
  ShopRecommender,
  Sheet,
  VoiceNoteField,
  estimateNumber,
  linePriceText,
  linesTotal,
  money,
  pickPhotos,
  softEdge,
  softFill,
  softShadow,
  suggestShops,
  themedStyles,
} from '@ongarage/shared';
import type { DiagnosisLine, DiagnosisReport, LatLng, PartType, VoiceNote } from '@ongarage/shared';

const HOUR = 60 * 60 * 1000;
/** The garage's standard hourly rate until the profile holds one (B1: "the rate from the garage's profile"). */
const DEFAULT_RATE = 3000;
const KINDS: { id: 'exact' | 'about' | 'unknown'; label: string }[] = [
  { id: 'exact', label: 'නිශ්චිත' },
  { id: 'about', label: 'ආසන්න' },
  { id: 'unknown', label: 'මිල නැත' },
];

const at = (dayOffset: number, hour: number) => {
  const d = new Date(Date.now() + dayOffset * 24 * HOUR);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
};
const digits = (t: string) => Number(t.replace(/[^0-9]/g, '')) || 0;
const kindOf = (l: DiagnosisLine) => l.priceKind ?? 'exact';

/**
 * The garage's formal estimate (backlog B1): estimate number, odometer, labour as hours x rate, a reason on each line,
 * linked lines, exact / about / unknown part prices and the free-cancellation note. Same data as the shared DiagnosisSheet
 * (a DiagnosisReport), with the extra optional fields filled in.
 */
export const EstimateSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  overlay?: React.ReactNode;
  subject: { title: string; vehicle: string };
  /** Used to make the estimate number (the owner app makes it the same way). */
  jobId: string;
  agreedPrice: number;
  /** What the agreed price is called (a job from an SOS starts from the SOS fees). */
  agreedLabel?: string;
  ownerPartType?: PartType;
  priceFor?: (name: string, type: PartType) => number;
  onSend: (report: DiagnosisReport) => void;
  /** Extra work: no estimate number of its own (the owner app adds -1, -2). */
  extra?: boolean;
  initial?: DiagnosisReport;
  viewerCoords?: LatLng;
  /** The odometer reading, when check-in has it. */
  odometerKm?: number;
  hourlyRate?: number;
}> = ({ visible, onClose, overlay, subject, jobId, agreedPrice, agreedLabel = 'එකඟ වූ මිල', ownerPartType = 'GarageChoice', priceFor, onSend, extra, initial, viewerCoords, odometerKm, hourlyRate = DEFAULT_RATE }) => {
  const [findings, setFindings] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [lines, setLines] = useState<DiagnosisLine[]>([]);
  const [odo, setOdo] = useState('');
  const [partName, setPartName] = useState('');
  const [labourName, setLabourName] = useState('');
  const [finishBy, setFinishBy] = useState(at(0, 17));

  useEffect(() => {
    if (!visible) return;
    setFindings(initial?.findings ?? '');
    setPhotos(initial?.photos ?? []);
    setVoiceNotes(initial?.voiceNotes ?? []);
    setLines(initial?.lines ?? []);
    const km = initial?.mileageKm ?? odometerKm;
    setOdo(km ? String(km) : '');
    setPartName('');
    setLabourName('');
    setFinishBy(initial?.finishBy && initial.finishBy > Date.now() ? initial.finishBy : Date.now() < at(0, 15) ? at(0, 17) : at(1, 12));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const lockedType = ownerPartType !== 'GarageChoice';
  const defaultType: PartType = lockedType ? ownerPartType : 'OEM';
  const uid = (n: number) => `dl-${Date.now()}-${n}`;
  const patch = (id: string, change: Partial<DiagnosisLine>) => setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const remove = (id: string) => setLines((prev) => prev.filter((l) => l.id !== id).map((l) => (l.linkId && !prev.some((x) => x.id !== id && x.linkId === l.linkId && x.id !== l.id) ? { ...l, linkId: undefined, linkName: undefined } : l)));

  const addPart = () => {
    const n = partName.trim();
    if (!n) return;
    const p = priceFor ? priceFor(n, defaultType) : 0;
    setLines((prev) => [...prev, { id: uid(prev.length), kind: 'part', name: n, qty: 1, partType: defaultType, source: 'order', price: p }]);
    setPartName('');
  };
  const addLabour = () => {
    const n = labourName.trim();
    if (!n) return;
    setLines((prev) => [...prev, { id: uid(prev.length), kind: 'labour', name: n, qty: 1, hours: 1, hourlyRate, price: hourlyRate }]);
    setLabourName('');
  };
  const setHours = (l: DiagnosisLine, hours: number) => {
    const h = Math.max(0.5, hours);
    patch(l.id, { hours: h, price: Math.round(h * (l.hourlyRate ?? hourlyRate)) });
  };
  const setRate = (l: DiagnosisLine, rate: number) => patch(l.id, { hourlyRate: rate, price: Math.round((l.hours ?? 1) * rate) });
  const setKind = (l: DiagnosisLine, k: 'exact' | 'about' | 'unknown') =>
    patch(l.id, k === 'exact' ? { priceKind: undefined, priceMax: undefined } : k === 'about' ? { priceKind: 'about', priceMax: l.priceMax ?? Math.round(l.price * 1.2) } : { priceKind: 'unknown', price: 0, priceMax: undefined });
  /** Tie a line to the one above it (a part and its fitting): the owner takes both or neither. */
  const toggleLink = (l: DiagnosisLine, partner: DiagnosisLine) => {
    if (l.linkId) {
      const gone = lines.filter((x) => x.linkId === l.linkId).length <= 2;
      setLines((prev) => prev.map((x) => (x.linkId === l.linkId && (x.id === l.id || gone) ? { ...x, linkId: undefined, linkName: undefined } : x)));
      return;
    }
    const linkId = partner.linkId ?? `lk-${Date.now()}`;
    const linkName = partner.linkName ?? partner.name;
    setLines((prev) => prev.map((x) => (x.id === l.id || x.id === partner.id ? { ...x, linkId, linkName } : x)));
  };

  const billable = lines.filter((l) => l.source !== 'owner');
  const ownerLines = lines.filter((l) => l.kind === 'part' && l.source === 'owner');
  const unpriced = billable.filter((l) => l.priceKind === 'unknown');
  const total = agreedPrice + linesTotal(billable);
  const hasAbout = billable.some((l) => l.priceKind === 'about');
  const labour = billable.filter((l) => l.kind === 'labour').reduce((s, l) => s + l.price, 0);
  const parts = billable.filter((l) => l.kind === 'part').reduce((s, l) => s + l.price, 0);
  const linked = lines.some((l) => l.linkId && l.source === 'owner') || ownerLines.length > 0;
  const noReason = lines.filter((l) => !l.note?.trim()).length;
  const valid = (findings.trim().length >= 5 || voiceNotes.length > 0) && (!extra || lines.length > 0) && unpriced.length === 0;
  const number = estimateNumber(jobId, initial?.estimateNo);
  const finishOptions = [
    { t: at(0, 17), label: 'අද ප.ව. 5ට' },
    { t: at(1, 12), label: 'හෙට දහවල් 12ට' },
    { t: at(1, 17), label: 'හෙට ප.ව. 5ට' },
    { t: at(2, 17), label: 'අනිද්දා ප.ව. 5ට' },
  ].filter((o) => o.t > Date.now() + HOUR);

  const send = () => {
    const km = digits(odo);
    onSend({
      findings: findings.trim(),
      photos,
      voiceNotes: voiceNotes.length ? voiceNotes : undefined,
      lines: lines.map((l) => ({ ...l, note: l.note?.trim() || undefined })),
      revisedTotal: total,
      finishBy,
      sentAt: Date.now(),
      estimateNo: extra ? undefined : number,
      mileageKm: km || undefined,
    });
    onClose();
  };

  const renderLine = (l: DiagnosisLine, i: number) => {
    const prev = lines[i - 1];
    const canLink = !!prev && l.source !== 'owner' && prev.source !== 'owner';
    return (
      <View key={l.id} style={styles.line}>
        <View style={styles.rowBetween}>
          <Text style={styles.lineName} numberOfLines={1}>
            {l.kind === 'part' ? '🔩' : '🔧'} {l.name}
          </Text>
          <Pressable onPress={() => remove(l.id)} style={styles.removeBtn} accessibilityLabel={`Remove ${l.name}`}>
            <Text style={styles.remove}>✕</Text>
          </Pressable>
        </View>

        {l.kind === 'labour' ? (
          <View style={styles.lineRow}>
            <Pressable style={styles.step} onPress={() => setHours(l, (l.hours ?? 1) - 0.5)} accessibilityLabel={`Fewer hours ${l.name}`}>
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.hours}>{l.hours ?? 1} පැය</Text>
            <Pressable style={styles.step} onPress={() => setHours(l, (l.hours ?? 1) + 0.5)} accessibilityLabel={`More hours ${l.name}`}>
              <Text style={styles.stepText}>+</Text>
            </Pressable>
            <Text style={styles.times}>×</Text>
            <View style={styles.rateBox}>
              <Text style={styles.currency}>රු. </Text>
              <TextInput style={styles.priceInput} keyboardType="number-pad" value={String(l.hourlyRate ?? hourlyRate)} onChangeText={(t) => setRate(l, digits(t))} maxLength={6} accessibilityLabel={`Hourly rate ${l.name}`} />
            </View>
            <Text style={styles.lineTotal}>{money(l.price)}</Text>
          </View>
        ) : (
          <>
            <View style={styles.lineRow}>
              <Chip label="තොගයේ" on={l.source === 'stock'} onPress={() => patch(l.id, { source: 'stock' })} />
              <Chip label="ඇණවුම් කළ යුතුයි" on={l.source === 'order'} onPress={() => patch(l.id, { source: 'order' })} />
              <Chip
                label="පාරිභෝගිකයා මිලදී ගනී"
                on={l.source === 'owner'}
                onPress={() => patch(l.id, { source: 'owner', priceKind: undefined, priceMax: undefined, recommendedShopIds: l.recommendedShopIds?.length ? l.recommendedShopIds : suggestShops(l.name, l.partType ?? 'GarageChoice', viewerCoords) })}
              />
            </View>
            {l.source !== 'owner' && (
              <>
                <View style={styles.lineRow}>
                  {KINDS.map((k) => (
                    <Chip key={k.id} label={k.label} on={kindOf(l) === k.id} onPress={() => setKind(l, k.id)} />
                  ))}
                </View>
                {kindOf(l) !== 'unknown' && (
                  <View style={styles.lineRow}>
                    <View style={styles.priceBox}>
                      <Text style={styles.currency}>රු. </Text>
                      <TextInput style={styles.priceInput} keyboardType="number-pad" value={String(l.price || '')} onChangeText={(t) => patch(l.id, { price: digits(t) })} maxLength={7} accessibilityLabel={`Price ${l.name}`} />
                    </View>
                    {kindOf(l) === 'about' && (
                      <>
                        <Text style={styles.times}>–</Text>
                        <View style={styles.priceBox}>
                          <Text style={styles.currency}>රු. </Text>
                          <TextInput style={styles.priceInput} keyboardType="number-pad" value={String(l.priceMax || '')} onChangeText={(t) => patch(l.id, { priceMax: digits(t) })} maxLength={7} accessibilityLabel={`Highest price ${l.name}`} />
                        </View>
                      </>
                    )}
                  </View>
                )}
                {kindOf(l) === 'unknown' && <Text style={styles.warn}>මිල දැමූ පසු නැවත යැවිය යුතුයි — මිලක් නැතිව යැවිය නොහැක.</Text>}
              </>
            )}
            {l.source === 'owner' && (
              <View style={styles.ownerBox}>
                <TextInput style={styles.input} value={l.partNo ?? ''} onChangeText={(t) => patch(l.id, { partNo: t || undefined })} placeholder="කොටස් අංකය (ඇත්නම්)" placeholderTextColor={Colors.textMuted} autoCapitalize="characters" accessibilityLabel={`Part number ${l.name}`} />
                <Text style={styles.hint}>ගනුදෙනුකරු මෙය OnMart හි මිලදී ගනී — බිල්පතට නැහැ; මිල වෙළඳසැලට ගෙවයි. ඔබ නිර්දේශ කරන වෙළඳසැල්:</Text>
                <ShopRecommender name={l.name} partType={l.partType ?? 'GarageChoice'} coords={viewerCoords} value={l.recommendedShopIds ?? []} onChange={(ids) => patch(l.id, { recommendedShopIds: ids })} showCommission />
              </View>
            )}
          </>
        )}

        <TextInput style={styles.input} value={l.note ?? ''} onChangeText={(t) => patch(l.id, { note: t })} placeholder="ඇයි මෙය අවශ්‍ය? (කෙටි හේතුවක්)" placeholderTextColor={Colors.textMuted} accessibilityLabel={`Reason ${l.name}`} />

        {canLink && (
          <Pressable style={[styles.linkBtn, !!l.linkId && styles.linkOn]} onPress={() => toggleLink(l, prev)} accessibilityLabel={`Link ${l.name} with ${prev.name}`}>
            <Text style={[styles.linkText, !!l.linkId && styles.linkTextOn]}>{l.linkId ? `🔗 ${l.linkName} නැතිව කළ නොහැක · ඉවත් කරන්න` : `🔗 ${prev.name} සමඟ සම්බන්ධ කරන්න`}</Text>
          </Pressable>
        )}
        {!!l.linkId && !canLink && <Text style={styles.linkedTag}>🔗 {l.linkName} නැතිව කළ නොහැක</Text>}
      </View>
    );
  };

  return (
    <Sheet
      visible={visible}
      title={extra ? 'අමතර වැඩ — අයිතිකරුගේ අනුමැතියට' : `ඇස්තමේන්තුව${initial ? ' · සංස්කරණය' : ''}`}
      subtitle={`${subject.title} · ${subject.vehicle}`}
      onClose={onClose}
      overlay={overlay}
      footer={
        <ActionButton
          label={unpriced.length ? 'මිල නැති කොටසක් ඇත' : initial ? `වෙනස්කම් සුරකින්න · ${money(total)}` : !extra && lines.length === 0 ? 'ඇස්තමේන්තුව යවන්න' : `ඇස්තමේන්තුව යවන්න · ${money(total)}`}
          icon="📨"
          variant="primary"
          disabled={!valid}
          onPress={send}
        />
      }
    >
      {!extra && (
        <View style={styles.rowBetween}>
          <Text style={styles.number} accessibilityLabel="Estimate number">{number}</Text>
          <View style={styles.odoBox}>
            <TextInput style={styles.priceInput} keyboardType="number-pad" value={odo} onChangeText={(t) => setOdo(t.replace(/[^0-9]/g, ''))} placeholder="Odometer" placeholderTextColor={Colors.textMuted} maxLength={7} accessibilityLabel="Odometer reading" />
            <Text style={styles.currency}> km</Text>
          </View>
        </View>
      )}
      {extra && <Text style={styles.hint}>අලුත්වැඩියාව අතරතුර හමු වූ දෙයක්: අයිතිකරු අනුමත කරන තුරු මෙම කොටස් ඇණවුම් කරන්න හෝ වැඩ කරන්න එපා.</Text>}

      <Text style={styles.label}>{extra ? 'හමු වූ දේ සහ හේතුව' : 'සොයා ගත් දේ'}</Text>
      <TextInput style={styles.area} value={findings} onChangeText={setFindings} placeholder="උදා: ඉදිරිපස බ්‍රේක් පෑඩ් ගෙවී ඇත" placeholderTextColor={Colors.textMuted} multiline accessibilityLabel="Estimate findings" />
      <PhotoStrip photos={photos} height={76} onAdd={photos.length < 6 ? () => void pickPhotos(6 - photos.length).then((ph) => ph.length && setPhotos((p) => [...p, ...ph])) : undefined} addLabel="ඡායාරූපයක්" />
      <VoiceNoteField notes={voiceNotes} onChange={setVoiceNotes} />

      <Text style={styles.label}>ශ්‍රමය සහ කොටස්</Text>
      {lines.map(renderLine)}

      <View style={styles.addRow}>
        <TextInput style={[styles.input, styles.flex1]} value={labourName} onChangeText={setLabourName} placeholder="වැඩක් (උදා: Wheel alignment)" placeholderTextColor={Colors.textMuted} accessibilityLabel="New labour name" />
        <Pressable style={[styles.addBtn, !labourName.trim() && styles.off]} disabled={!labourName.trim()} onPress={addLabour} accessibilityLabel="Add labour line">
          <Text style={styles.addText}>+ වැඩ</Text>
        </Pressable>
      </View>
      <View style={styles.addRow}>
        <TextInput style={[styles.input, styles.flex1]} value={partName} onChangeText={setPartName} placeholder="කොටසක් (උදා: Brake pads (front))" placeholderTextColor={Colors.textMuted} accessibilityLabel="New part name" />
        <Pressable style={[styles.addBtn, !partName.trim() && styles.off]} disabled={!partName.trim()} onPress={addPart} accessibilityLabel="Add part line">
          <Text style={styles.addText}>+ කොටස</Text>
        </Pressable>
      </View>
      {noReason > 0 && <Text style={styles.hint}>සෑම පේළියකටම කෙටි හේතුවක් ලියන්න — අයිතිකරුට පැහැදිලි වේ.</Text>}

      <Text style={styles.label}>අවසන් කළ හැකි වේලාව</Text>
      <View style={styles.chips}>
        {finishOptions.map((o) => (
          <Chip key={o.t} label={o.label} on={finishBy === o.t} onPress={() => setFinishBy(o.t)} />
        ))}
      </View>

      <View style={styles.summary}>
        <Row label={extra ? 'දැනට එකතුව' : agreedLabel} value={money(agreedPrice)} />
        <Row label="ශ්‍රමය" value={money(labour)} />
        <Row label={`කොටස්${hasAbout ? ' (ආසන්න අඩු මිල)' : ''}`} value={money(parts)} />
        {ownerLines.length > 0 && <Row label={`ගනුදෙනුකරු මිලදී ගන්නා කොටස් ${ownerLines.length} (බිල්පතට නැහැ)`} value="—" />}
        <Row label="අනුමත කළහොත් නව එකතුව" value={money(total)} strong />
        {billable.some((l) => l.priceKind) && <Text style={styles.hint}>{billable.filter((l) => l.priceKind).map((l) => `${l.name}: ${linePriceText(l)}`).join(' · ')}</Text>}
      </View>

      <View style={styles.notice}>
        <Text style={styles.noticeText}>
          {linked
            ? 'සම්බන්ධිත රැකියාවක කොටස ගනුදෙනුකරු මිලදී ගන්නේ නම්, කොටස වෙන් කරන / මිලදී ගන්නා තුරු නොමිලේ අවලංගු කළ හැක. එවිට ගාස්තුවක් අය නොකරන්න.'
            : 'ගනුදෙනුකරු කොටසක් මිලදී ගන්නා සම්බන්ධිත රැකියාව, කොටස වෙන් කරන / මිලදී ගන්නා තුරු නොමිලේ අවලංගු කළ හැක. එවිට ගාස්තුවක් අය නොකරන්න.'}
        </Text>
      </View>
    </Sheet>
  );
};

const Chip: React.FC<{ label: string; on: boolean; onPress: () => void }> = ({ label, on, onPress }) => (
  <Pressable style={[styles.chip, on && styles.chipOn]} onPress={onPress} accessibilityLabel={label}>
    <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
  </Pressable>
);

const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.rowBetween}>
    <Text style={[strong ? styles.strong : styles.hint, styles.flex1]}>{label}</Text>
    <Text style={strong ? styles.strongValue : styles.value}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, minWidth: 0 },
    ownerBox: { gap: 8 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    number: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain },
    label: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 8 },
    hint: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    warn: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    off: { opacity: 0.4 },
    odoBox: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: softFill(), minWidth: 120 },
    area: { minHeight: 80, padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), color: Colors.textMain, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, textAlignVertical: 'top', ...softShadow() },
    line: { padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), gap: 8, ...softShadow() },
    lineName: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    lineRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
    lineTotal: { marginLeft: 'auto', fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    removeBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    remove: { fontSize: 15, color: Colors.textMuted },
    step: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    stepText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
    hours: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, minWidth: 56, textAlign: 'center' },
    times: { fontSize: 15, color: Colors.textMuted },
    rateBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 44, width: 112, borderRadius: 999, backgroundColor: softFill() },
    priceBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 44, width: 128, borderRadius: 999, backgroundColor: softFill() },
    currency: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    priceInput: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    input: { minHeight: 44, paddingHorizontal: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), color: Colors.textMain, fontSize: 13, fontFamily: FONTS.bodyMedium, ...softShadow() },
    addBtn: { paddingHorizontal: 16, height: 44, borderRadius: 999, backgroundColor: Colors.primary, justifyContent: 'center' },
    addText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: softFill() },
    chipOn: { backgroundColor: Colors.primary },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#fff' },
    linkBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: softFill() },
    linkOn: { backgroundColor: softFill() },
    linkText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    linkTextOn: { color: Colors.warning },
    linkedTag: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.warning },
    summary: { padding: 16, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), gap: 8, marginTop: 8, ...softShadow() },
    value: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    strong: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    strongValue: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.success },
    notice: { padding: 16, borderRadius: 16, backgroundColor: softFill(), marginTop: 8 },
    noticeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
  })
);
