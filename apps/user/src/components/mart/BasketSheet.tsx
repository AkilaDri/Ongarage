import { jobPartLines, neededByText, quoteHours } from '../../utils/jobParts';
import { EmptyPage } from '../EmptyPage';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getAi, getThemeMode, hoursText, MAX_BASKET_PARTS, REQUEST_HOURS, SEARCH_RINGS, shopsInRing, shopsNear, SUGGEST_MIN_CONFIDENCE, themedStyles, type DiagnosisLine, type MartAudience, type PartType, type SearchRing, type VoiceNote } from '@ongarage/shared';
import { useMart } from '../../context/MartContext';
import { useVehicles } from '../../context/VehiclesContext';
import { useWorkshops } from '../../context/WorkshopContext';
import { useUserLocation } from '../../context/LocationContext';
import { BookingShell } from '../BookingShell';
import { FlowButton } from '../FlowButton';
import { FlowField } from '../FlowField';
import { FlowStepCard } from '../FlowStepCard';
import { FlowSummary } from '../FlowSummary';
import { MediaAttachments } from '../MediaAttachments';
import { Toast } from '../Toast';
import { flyTo } from '../../utils/fly';
import { martInk, martSwap } from '../../utils/martInk';
import { RangeSlider } from './RangeSlider';
import { AUDIENCES, RING_SHORT, TYPE_CHIPS, typeLabel } from './EnquirySheet';

/** The parts of a job the owner still has to buy: not bought yet, and not already asked for in OnMart. */
export const useBasketParts = (workshopId?: string): DiagnosisLine[] => {
  const { workshops, } = useWorkshops();
  const { enquiries } = useMart();
  const w = workshopId ? workshops[workshopId] : undefined;
  if (!w || w.progress.cancelled || w.progress.cancelRequest) return [];
  const asked = new Set(enquiries.filter((m) => m.enquiry.status !== 'cancelled' && m.enquiry.status !== 'expired' && m.enquiry.jobRef?.bookingId === w.id).map((m) => m.enquiry.jobRef?.lineId));
  return jobPartLines(w).filter((l) => !w.partsBought?.[l.id] && !w.partDisputes?.[l.id] && !asked.has(l.id));
};

/** What the owner may add to a part of the report. The name, quantity and part number stay the garage's. */
type Extra = { partType?: PartType; photos?: string[]; voiceNotes?: VoiceNote[]; note?: string };

// The OnMart request in three steps: the vehicle and the parts are already known from the job, so only the parts, who gets them and a last look remain.
const STEPS = ['parts', 'who', 'summary'] as const;
type Step = (typeof STEPS)[number];
const STEP_NAMES: Record<Step, string> = { parts: 'කොටස්', who: 'කාට යවන්නද', summary: 'සාරාංශය' };

/**
 * The parts of a job, asked of OnMart in one go (one request group, one answer each): a short form of the OnMart part request, with the same frame, cards and
 * buttons. Every part the garage told the owner to buy starts ticked, with the garage's quantity, type and part number.
 */
export const BasketSheet: React.FC<{ workshopId: string | null; onClose: () => void; onSent?: (count: number) => void }> = ({ workshopId, onClose, onSent }) => {
  const { workshops } = useWorkshops();
  const { createBatch } = useMart();
  const { findVehicle } = useVehicles();
  const user = useUserLocation();
  const [shownId, setShownId] = useState(workshopId);
  const [step, setStep] = useState<Step>('parts');
  const [fromSummary, setFromSummary] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [extras, setExtras] = useState<Record<string, Extra>>({});
  const [audience, setAudience] = useState<MartAudience>('shops');
  const [ring, setRing] = useState<SearchRing>('nearby');
  const [hours, setHours] = useState(24);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const parts = useBasketParts(shownId ?? undefined);

  useEffect(() => {
    if (!workshopId) return;
    setShownId(workshopId);
    setStep('parts');
    setFromSummary(false);
    setPicked([]);
    setOpenId(null);
    setExtras({});
    setAudience('shops');
    setRing('nearby');
    setHours(workshopId && workshops[workshopId] ? quoteHours(jobPartLines(workshops[workshopId])) : 24);
    setError(null);
    setBusy(false);
  }, [workshopId]);
  // Everything is ticked to start with (once the parts are known), up to the most one basket takes.
  useEffect(() => {
    if (workshopId) setPicked((p) => (p.length ? p.filter((id) => parts.some((l) => l.id === id)) : parts.slice(0, MAX_BASKET_PARTS).map((l) => l.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshopId, parts.length]);

  const w = shownId ? workshops[shownId] : undefined;
  if (!w) return null;
  const v = w.vehicleId ? findVehicle(w.vehicleId) : undefined;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_BASKET_PARTS ? p : [...p, id]));
  const chosen = parts.filter((l) => picked.includes(l.id));
  const kindOf = (l: DiagnosisLine): PartType => extras[l.id]?.partType ?? l.partType ?? 'GarageChoice';
  const change = (id: string, e: Extra) => setExtras((all) => ({ ...all, [id]: { ...all[id], ...e } }));
  const shopsIn = (r: SearchRing) => shopsInRing(shopsNear(user.coords), r).length;
  const index = STEPS.indexOf(step);

  const send = async () => {
    if (!chosen.length || !v || busy) return;
    setBusy(true);
    const text = chosen.map((l) => extras[l.id]?.note ?? '').join(' ');
    const [off, mod] = await Promise.all([getAi().checkOffPlatform(text), getAi().moderate(text)]);
    if (off.confidence >= SUGGEST_MIN_CONFIDENCE && off.value.flagged) {
      setError('දුරකථන අංක, ගෙවීම් හෝ වෙනත් යෙදුම් පණිවිඩ එක් නොකරන්න — OnMart තුළම වෙළඳසැල් සමඟ සම්බන්ධ වන්න.');
      setBusy(false);
      return;
    }
    if (mod.confidence >= SUGGEST_MIN_CONFIDENCE && !mod.value.ok) {
      setError('ඉල්ලීමේ වචන අනුමත නොවේ — කොටස පමණක් සරලව විස්තර කරන්න.');
      setBusy(false);
      return;
    }
    createBatch(
      chosen.map((l) => ({
        brief: {
          name: l.name,
          qty: l.qty,
          partType: kindOf(l),
          partNo: l.partNo,
          photos: [...(l.photos ?? []), ...(extras[l.id]?.photos ?? [])],
          voiceNotes: extras[l.id]?.voiceNotes,
          note: extras[l.id]?.note,
          vehicle: { name: v.name, plate: v.plate, type: v.type, make: v.make, model: v.model, chassisNo: v.chassisNo, engineNo: v.engineNo },
        },
        audience,
        ring,
        validDays: hours / 24,
        jobRef: { bookingId: w.id, lineId: l.id, garage: { id: w.garageName, name: w.garageName }, recommendedShopIds: l.recommendedShopIds ?? [] },
      })),
      `${w.garageName} · ${w.title ?? ''}`.trim()
    );
    onSent?.(chosen.length);
    flyTo(audience === 'wall' ? 'partPosted' : 'partAsked');
    onClose();
  };

  const next = () => {
    if (!chosen.length) return;
    if (fromSummary) {
      setFromSummary(false);
      setStep('summary');
      return;
    }
    setStep(STEPS[index + 1]);
  };
  const editFromSummary = (to: Step) => {
    setFromSummary(true);
    setStep(to);
  };
  const recipients = [
    ...(audience !== 'wall' ? [{ text: 'ළඟ වෙළඳසැල්', sub: `${ring === 'nationwide' ? 'මුළු ලංකාව' : `${RING_SHORT[ring]} ඇතුළත`} · වෙළඳසැල් ${shopsIn(ring)}ක` }] : []),
    ...(audience !== 'shops' ? [{ text: 'On Feed', sub: 'මුළු ලංකාවටම පෙනේ' }] : []),
  ];
  const footer =
    step === 'summary' ? (
      <FlowButton
        label={busy ? 'යවමින්…' : audience === 'wall' ? 'On Feed එකට දමන්න' : audience === 'both' ? 'ඉල්ලීම යවන්න' : 'ඉල්ලීම වෙළඳසැල් වෙත යවන්න'}
        detail={`කොටස් ${chosen.length}${audience === 'wall' ? '' : ` · වෙළඳසැල් ${shopsIn(ring)}ක`}`}
        disabled={!chosen.length || busy}
        onPress={send}
      />
    ) : (
      <FlowButton label={!chosen.length ? 'කොටසක් තෝරන්න' : fromSummary ? 'සාරාංශයට ආපසු' : `ඊළඟ · කොටස් ${chosen.length} ›`} disabled={!chosen.length} onPress={next} />
    );

  return (
    <BookingShell
      visible={!!workshopId}
      title="OnMart කොටස් ඉල්ලීම"
      icon="🔩"
      steps={STEPS.map((s) => STEP_NAMES[s])}
      step={index}
      onStep={(i) => setStep(STEPS[i])}
      onBack={fromSummary ? () => { setFromSummary(false); setStep('summary'); } : index > 0 ? () => setStep(STEPS[index - 1]) : undefined}
      onClose={onClose}
      footer={footer}
      overlay={<Toast />}
    >
      {parts.length === 0 && <EmptyPage inline icon="🧺" title="ඉල්ලිය යුතු කොටස් නැත" text="සියල්ල දැනටමත් ඉල්ලා හෝ මිලදී ගෙන ඇත." />}

      {step === 'parts' && parts.length > 0 && (
        <>
          <View>
            <Text style={styles.strong}>{w.garageName} කීවේ මේ කොටස් ගේන්න</Text>
            {!!v && <Text style={styles.help}>{`${v.name} · ${v.plate}`}</Text>}
          </View>
          {parts.map((l) => {
            const on = picked.includes(l.id);
            const open = on && openId === l.id;
            const kind = kindOf(l);
            return (
              <View key={l.id} style={[styles.part, open && styles.partOpen]}>
                <View style={styles.row}>
                  <Pressable style={styles.tickHit} onPress={() => toggle(l.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Basket part ${l.name}`}>
                    <View style={[styles.check, on && styles.checkOn]}>{on && <Text style={styles.checkMark}>✓</Text>}</View>
                  </Pressable>
                  <Pressable style={styles.flex1} onPress={() => (on ? setOpenId(open ? null : l.id) : toggle(l.id))} accessibilityLabel={`Open basket part ${l.name}`}>
                    <Text style={styles.strong}>{l.name}{l.qty > 1 ? ` ×${l.qty}` : ''}</Text>
                    <Text style={styles.help}>{[typeLabel(kind), l.partNo ? `අංකය ${l.partNo}` : ''].filter(Boolean).join(' · ')}</Text>
                    {!!l.neededBy && <Text style={styles.help}>⏰ ගරාජයට අවශ්‍යයි: {neededByText(l.neededBy)}</Text>}
                  </Pressable>
                  {on && (
                    <Pressable style={styles.linkHit} onPress={() => setOpenId(open ? null : l.id)} accessibilityLabel={`Change basket part ${l.name}`}>
                      <Text style={styles.link}>{open ? 'හරි' : 'වෙනස් කරන්න'}</Text>
                    </Pressable>
                  )}
                </View>
                {open && (
                  <>
                    <Text style={styles.eyebrow}>කැමති කොටස් වර්ගය</Text>
                    <View style={styles.wrap}>
                      {TYPE_CHIPS.map((k) => (
                        <Pressable key={k.id} style={[styles.choice, kind === k.id && styles.choiceOn]} onPress={() => change(l.id, { partType: k.id })} accessibilityRole="radio" accessibilityState={{ selected: kind === k.id }} accessibilityLabel={`Type ${k.id}`}>
                          <Text style={[styles.choiceText, kind === k.id && styles.onText]}>{k.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                    {!!l.partType && l.partType !== 'GarageChoice' && kind !== l.partType && (
                      <Text style={styles.warn}>{`ගරාජය කීවේ ${typeLabel(l.partType)}. වෙනස් කිරීමට පෙර ගරාජයෙන්\u00a0අසන්න.`}</Text>
                    )}
                    <Text style={styles.eyebrow}>ඡායාරූපයක් හෝ හඬ සටහනක් (විකල්ප)</Text>
                    <MediaAttachments photos={extras[l.id]?.photos ?? []} voiceNotes={extras[l.id]?.voiceNotes ?? []} onPhotos={(photos) => change(l.id, { photos })} onVoiceNotes={(voiceNotes) => change(l.id, { voiceNotes })} />
                    <FlowField value={extras[l.id]?.note ?? ''} onChangeText={(t) => change(l.id, { note: t || undefined })} placeholder="වෙළඳසැලට දැන ගැනීමට (විකල්ප)" multiline accessibilityLabel="Note for the shop" />
                  </>
                )}
              </View>
            );
          })}
          {parts.length > MAX_BASKET_PARTS && <Text style={styles.help}>එක් වරකට උපරිම කොටස් {MAX_BASKET_PARTS}ක්.</Text>}
        </>
      )}

      {step === 'who' && (
        <FlowStepCard step={2} title="කාට යවන්නද" done optional>
          {AUDIENCES.map((a) => {
            const on = audience === a.id;
            return (
              <View key={a.id} style={[styles.option, on && styles.optionOn]}>
                <Pressable
                  onPress={() => {
                    setAudience(a.id);
                    // An On Feed post stays open a week by default, as in the OnMart request.
                    if (a.id === 'wall' && hours === 24) setHours(168);
                    if (a.id !== 'wall' && hours === 168) setHours(quoteHours(chosen));
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Audience ${a.id}`}
                >
                  <Text style={styles.strong}>{a.title}</Text>
                  <Text style={styles.help}>{a.text}</Text>
                </Pressable>
                {on && a.id !== 'wall' && (
                  <View style={styles.rangeBox}>
                    <Text style={styles.help} numberOfLines={2}>📍 {user.address} · වෙළඳසැල් {shopsIn(ring)}ක ඔබේ ඉල්ලීම දකියි</Text>
                    <RangeSlider stops={SEARCH_RINGS.map((r) => ({ key: r.ring, label: RING_SHORT[r.ring], count: `${shopsIn(r.ring)}ක්` }))} index={SEARCH_RINGS.findIndex((r) => r.ring === ring)} onChange={(i) => setRing(SEARCH_RINGS[i].ring)} />
                  </View>
                )}
              </View>
            );
          })}
        </FlowStepCard>
      )}

      {step === 'summary' && (
        <>
          <FlowSummary
            roomy
            title="ඔබේ කොටස් ඉල්ලීම"
            rows={[
              ...(v ? [{ label: 'වාහනය', value: `${v.name} · ${v.plate}` }] : []),
              {
                label: `කොටස් (${chosen.length})`,
                items: chosen.map((l) => ({ text: l.name, sub: [typeLabel(kindOf(l)), `×${l.qty}`, extras[l.id]?.photos?.length ? `🖼 ඡායාරූප ${extras[l.id]!.photos!.length}` : '', extras[l.id]?.voiceNotes?.length ? '🎙️ හඬ සටහන' : '', extras[l.id]?.note ? '📝 සටහනක්' : ''].filter(Boolean).join(' · ') })),
                onEdit: () => editFromSummary('parts'),
              },
              { label: 'ලැබෙන්නේ', items: recipients, onEdit: () => editFromSummary('who') },
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.eyebrow, styles.flex1]}>ඉල්ලීම් කාලය</Text>
              <Text style={styles.big}>{hoursText(hours)}</Text>
            </View>
            <RangeSlider stops={REQUEST_HOURS.map((h) => ({ key: String(h), label: hoursText(h) }))} index={Math.max(0, REQUEST_HOURS.indexOf(hours))} onChange={(i) => setHours(REQUEST_HOURS[i])} />
          </FlowSummary>
          {!!error && <Text style={styles.warn}>{error}</Text>}
        </>
      )}
    </BookingShell>
  );
};

// Measured as in the OnMart part request, so the two read alike.
const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    eyebrow: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? Colors.textMuted : '#475569' },
    big: { fontSize: 20, lineHeight: 26, fontFamily: FONTS.titleBold, color: Colors.textMain },
    strong: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    help: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    warn: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#fdd663' : '#b45309' },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    linkHit: { minHeight: 44, justifyContent: 'center' },
    part: { gap: 10, paddingVertical: 10, paddingRight: 16, paddingLeft: 6, borderRadius: 26, borderWidth: 2, borderColor: 'transparent', backgroundColor: Colors.bgCard },
    partOpen: { borderColor: martSwap('#1a73e8'), paddingLeft: 16 },
    tickHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    checkOn: { backgroundColor: martSwap('#1a73e8'), borderColor: martSwap('#1a73e8') },
    checkMark: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    choice: { width: '48.5%', flexGrow: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb' },
    choiceOn: { borderColor: martInk(), backgroundColor: martInk() },
    choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    onText: { color: '#ffffff' },
    option: { gap: 2, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#eef2f8' },
    optionOn: { borderColor: '#facc15', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eff6ff') },
    rangeBox: { gap: 8, paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e6e1fa' },
  })
);
