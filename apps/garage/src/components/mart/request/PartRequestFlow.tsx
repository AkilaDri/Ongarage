import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { canonicalPartName, getAi, MAX_BASKET_PARTS, partCategoriesFor, partCategory, shopsInRing, shopsNear, SUGGEST_MIN_CONFIDENCE, type MartAudience, type PartBrief, type PartCategoryOption, type PartVehicle, type SearchRing } from '@ongarage/shared';
import { useVehicles } from '../../../context/VehiclesContext';
import { useMart } from '../../../context/MartContext';
import { useUserLocation } from '../../../context/LocationContext';
import { Toast } from '../../Toast';
import type { EnquiryPrefill } from '../EnquirySheet';
import { FlowButton, FlowHeader, Progress, s } from './requestUi';
import { categoryFields, DetailsStep, EMPTY_OTHER, otherOk, PartStep, RING_SHORT, SummaryStep, typeLabel, UNKNOWN_PART, VehicleStep, type OtherCar } from './steps';

const STEPS = ['vehicle', 'part', 'details', 'summary'] as const;
type Step = (typeof STEPS)[number];
const STEP_NAMES: Record<Step, string> = { vehicle: 'වාහනය', part: 'කොටස', details: 'විස්තර', summary: 'සාරාංශය' };

/**
 * The garage's part request: the owner app's four steps (vehicle, part, details, summary), one request that always goes to shops, 10 km to start and changed on the
 * summary. Same props as EnquirySheet, same data path (createEnquiry / createBatch, then onSent).
 */
export const PartRequestFlow: React.FC<{ visible: boolean; vehicleId: string; prefill?: EnquiryPrefill; onClose: () => void; onSent: (id: string, audience: MartAudience) => void }> = ({ visible, vehicleId, prefill, onClose, onSent }) => {
  const { vehicles, findVehicle } = useVehicles();
  const { createEnquiry, createBatch } = useMart();
  const user = useUserLocation();
  const [step, setStep] = useState<Step>('vehicle');
  const [carId, setCarId] = useState(vehicleId);
  const [other, setOther] = useState<OtherCar | null>(null);
  const [cards, setCards] = useState<PartBrief[]>([]);
  const [openIdx, setOpenIdx] = useState(0);
  const [tried, setTried] = useState(false);
  const [rangeShown, setRangeShown] = useState(false);
  const [ring, setRing] = useState<SearchRing>('nearby');
  const [hours, setHours] = useState(24);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [allCategories, setAllCategories] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [fromSummary, setFromSummary] = useState(false);
  const [ownYear, setOwnYear] = useState('');

  const hasMine = vehicles.length > 0;
  const ownVehicle = (id: string): PartVehicle => {
    const v = findVehicle(id);
    return { name: v.name, plate: v.plate, type: v.type, make: v.make, model: v.model, year: Number(ownYear) || undefined, chassisNo: v.chassisNo, engineNo: v.engineNo };
  };
  const otherVehicle = (o: OtherCar): PartVehicle => ({ name: `${o.make} ${o.model}`.trim() || 'වෙනත් වාහනයක්', plate: '', type: o.type, make: o.make.trim() || undefined, model: o.model.trim() || undefined, year: Number(o.year) || undefined });
  const vehicle = other ? otherVehicle(other) : ownVehicle(carId);
  const shared = (() => {
    const words = vehicle.name.trim().split(/\s+/);
    return { make: vehicle.make || (words.length > 1 ? words[0] : '—'), model: vehicle.model || (words.length > 1 ? words.slice(1).join(' ') : words[0]) || '—' };
  })();
  const categories = partCategoriesFor(vehicle.type, other ? undefined : findVehicle(carId).fuelType);
  const fieldsIn = (cats: PartCategoryOption[], name: string) => {
    const c = cats.find((x) => x.parts.includes(name));
    return c ? categoryFields(c) : { ...categoryFields(), categoryId: partCategory(name) };
  };

  useEffect(() => {
    if (!visible) return;
    const id = prefill?.vehicleId ?? vehicleId;
    const name = prefill?.name ? canonicalPartName(prefill.name) ?? prefill.name : '';
    const v = findVehicle(id);
    const cats = partCategoriesFor(v.type, v.fuelType);
    const main: PartBrief = { id: 'draft', name, qty: prefill?.qty ?? 1, partNo: prefill?.partNo, partType: prefill?.partType ?? 'GarageChoice', ...(name ? fieldsIn(cats, name) : {}), vehicle: ownVehicle(id) };
    setStep('vehicle');
    setFromSummary(false);
    setOwnYear('');
    setMoreOpen(!!main.partNo);
    setCarId(id);
    // No vehicle on any job: start on "another vehicle".
    if (vehicles.length === 0) {
      setOther(EMPTY_OTHER);
      main.vehicle = otherVehicle(EMPTY_OTHER);
    } else setOther(null);
    setCards([main]);
    setOpenIdx(0);
    setTried(false);
    setRangeShown(false);
    setRing('nearby');
    setHours(prefill?.audience === 'wall' ? 168 : 24);
    setError(null);
    setBusy(false);
    setAllCategories(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!cards.length) return null;
  // A request made for a job still goes to the shops around; only a named shop makes it direct.
  const direct = !!prefill?.onlyShopIds?.length;
  const audience: MartAudience = direct ? 'shops' : prefill?.audience ?? 'shops';
  const filled = (b: PartBrief) => b.name.trim().length > 0 || !!b.photos?.length || !!b.voiceNotes?.length;
  const named = (b: PartBrief): PartBrief => ({ ...b, name: b.name.trim() || UNKNOWN_PART, vehicle });
  const total = cards.length;
  const vehicleOk = !other || otherOk(other);
  const valid = cards.every(filled) && vehicleOk;
  const ci = Math.min(openIdx, cards.length - 1);
  const b = cards[ci];
  const current = cards[ci];
  const setCard = (i: number, change: Partial<PartBrief>) => setCards((cs) => cs.map((x, j) => (j === i ? { ...x, ...change } : x)));
  const moveCard = (x: PartBrief, next: PartCategoryOption[], to: PartVehicle): PartBrief => {
    const was = categories.find((c) => c.id === x.partCategoryId);
    const listed = next.find((c) => c.parts.includes(x.name)) ?? next.find((c) => c.id === x.partCategoryId);
    const lostChip = !!was?.parts.includes(x.name) && !next.some((c) => c.parts.includes(x.name));
    const name = lostChip && !x.photos?.length ? '' : x.name;
    return { ...x, name, ...(listed ? categoryFields(listed) : { ...categoryFields(), categoryId: partCategory(name) }), vehicle: to };
  };
  const applyVehicle = (to: PartVehicle, fuel?: ReturnType<typeof findVehicle>['fuelType']) => {
    const next = partCategoriesFor(to.type, fuel);
    setCards((cs) => cs.map((x) => moveCard(x, next, to)));
    setAllCategories(false);
  };
  const changeCar = (id: string) => {
    if (id === carId && !other) return;
    applyVehicle(ownVehicle(id), findVehicle(id).fuelType);
    setCarId(id);
    setOther(null);
  };
  const chooseMine = () => {
    if (!other) return;
    applyVehicle(ownVehicle(carId), findVehicle(carId).fuelType);
    setOther(null);
  };
  const chooseOther = () => {
    if (other) return;
    setOther(EMPTY_OTHER);
    applyVehicle(otherVehicle(EMPTY_OTHER));
  };
  const editOther = (change: Partial<OtherCar>) => {
    if (!other) return;
    const o = { ...other, ...change };
    setOther(o);
    if (change.type && change.type !== other.type) applyVehicle(otherVehicle(o));
    else setCards((cs) => cs.map((x) => ({ ...x, vehicle: otherVehicle(o) })));
  };
  const addPart = () => {
    if (!filled(cards[openIdx]) || cards.length >= MAX_BASKET_PARTS) return;
    setCards((cs) => [...cs, { id: 'draft', name: '', qty: 1, partType: 'GarageChoice', vehicle }]);
    setOpenIdx(cards.length);
    setTried(false);
    setMoreOpen(false);
    setAllCategories(false);
    setStep('part');
  };
  const removePart = (i: number) => {
    if (cards.length < 2) return;
    setCards((cs) => cs.filter((_, j) => j !== i));
    setOpenIdx((o) => (i < o ? o - 1 : Math.min(o, cards.length - 2)));
    setStep('details');
  };
  const index = STEPS.indexOf(step);

  const send = async () => {
    if (!valid || busy) return;
    setBusy(true);
    const all = cards.map(named);
    const text = all.map((x) => `${x.name} ${x.note ?? ''}`).join(' ');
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
    const one = (x: PartBrief) => {
      const { id: _id, ...rest } = x;
      return { brief: rest, audience, ring, onlyShopIds: prefill?.onlyShopIds, validDays: hours / 24, jobRef: prefill?.jobRef };
    };
    const id = all.length > 1 ? createBatch(all.map(one), `කොටස් ${all.length}`) : createEnquiry(one(all[0]));
    onSent(id, audience);
    onClose();
  };

  const need: Record<Step, { ok: boolean; missing: string }> = {
    vehicle: { ok: vehicleOk, missing: 'වාහන විස්තර දෙන්න' },
    part: { ok: filled(current), missing: 'කොටසක් දෙන්න' },
    details: { ok: true, missing: '' },
    summary: { ok: valid, missing: '' },
  };
  const next = () => {
    if (!need[step].ok) {
      setTried(true);
      return;
    }
    setTried(false);
    if (fromSummary && step === 'part') {
      setStep('details');
      return;
    }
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
  const near = shopsNear(user.coords);
  const reached = shopsInRing(near, ring).length;
  const counts = { nearby: shopsInRing(near, 'nearby').length, wider: shopsInRing(near, 'wider').length, nationwide: shopsInRing(near, 'nationwide').length } as Record<SearchRing, number>;
  const sendDetail = [total > 1 ? `කොටස් ${total}` : '', direct ? '' : `වෙළඳසැල් ${reached}ක`].filter(Boolean).join(' · ') || undefined;
  const footer =
    step === 'summary' ? (
      <FlowButton label={busy ? 'යවමින්…' : 'ඉල්ලීම වෙළඳසැල් වෙත යවන්න'} detail={sendDetail} disabled={!valid || busy} onPress={send} />
    ) : (
      <FlowButton label={need[step].ok ? (fromSummary && step !== 'part' ? 'සාරාංශයට ආපසු' : step === 'details' && total > 1 ? `ඊළඟ · කොටස් ${total} ›` : 'ඊළඟ ›') : need[step].missing} onPress={next} a11y="Next step" />
    );

  const rows = [
    { label: 'වාහනය', value: `${shared.make !== '—' ? `${shared.make} ` : ''}${shared.model}${vehicle.year ? ` · ${vehicle.year}` : ''}`, onEdit: () => editFromSummary('vehicle') },
    {
      label: total > 1 ? `කොටස් (${total})` : 'කොටස',
      items: cards.map((p) => ({ text: [p.name.trim() || UNKNOWN_PART, p.partType === 'GarageChoice' ? '' : typeLabel(p.partType), p.qty > 1 ? `×${p.qty}` : '', p.partNo ? `අංකය ${p.partNo}` : '', p.photos?.length ? `🖼 ${p.photos.length}` : '', p.voiceNotes?.length ? '🎙️' : '', p.note ? '📝' : ''].filter(Boolean).join(' · ') })),
      onEdit: () => {
        setOpenIdx(0);
        editFromSummary('details');
      },
    },
    {
      label: 'ලැබෙන්නේ',
      items: direct ? [{ text: prefill?.shopName ?? 'තෝරාගත් වෙළඳසැල' }] : [{ text: 'ළඟ වෙළඳසැල්', sub: `${ring === 'nationwide' ? 'මුළු ලංකාව' : `${RING_SHORT[ring]} ඇතුළත`} · වෙළඳසැල් ${reached}ක` }],
      onEdit: direct ? undefined : () => setRangeShown((v) => !v),
    },
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.container} edges={['top', 'bottom']}>
        <FlowHeader
          title="OnMart කොටස් ඉල්ලීම"
          icon="🔩"
          steps={STEPS.map((x) => STEP_NAMES[x])}
          step={index}
          onBack={fromSummary ? () => { setFromSummary(false); setStep('summary'); } : index > 0 ? () => setStep(STEPS[index - 1]) : undefined}
          onClose={onClose}
        />
        <View style={s.sheet}>
          <Progress steps={STEPS.map((x) => STEP_NAMES[x])} step={index} onStep={(i) => setStep(STEPS[i])} />
          <ScrollView key={step} style={s.flex1} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {step === 'vehicle' && (
              <VehicleStep
                vehicles={vehicles}
                vehicle={hasMine ? findVehicle(carId) : undefined}
                vehicleId={carId}
                onChangeVehicle={changeCar}
                other={other}
                hasMine={hasMine}
                onMine={chooseMine}
                onOther={chooseOther}
                onEditOther={editOther}
                make={shared.make}
                model={shared.model}
                year={ownYear}
                onYear={setOwnYear}
                error={tried && !vehicleOk}
              />
            )}
            {step === 'part' && <PartStep b={b} title={total > 1 ? `කොටස ${ci + 1}` : 'කොටස'} index={ci} categories={categories} expanded={allCategories} onExpanded={setAllCategories} set={(c) => setCard(ci, c)} fieldsForName={(n) => fieldsIn(categories, n)} tried={tried} filled={filled(b)} />}
            {step === 'details' && <DetailsStep cards={cards} ci={ci} moreOpen={moreOpen} setMoreOpen={setMoreOpen} set={(c) => setCard(ci, c)} onOpen={(i) => { setOpenIdx(i); setMoreOpen(!!(cards[i].partNo || cards[i].note)); }} onAdd={addPart} onRemove={removePart} />}
            {step === 'summary' && <SummaryStep rows={rows} rangeShown={rangeShown} direct={direct} ring={ring} setRing={setRing} counts={counts} hours={hours} setHours={setHours} error={error} />}
          </ScrollView>
        </View>
        <View style={s.footer}>{footer}</View>
        <Toast />
      </SafeAreaView>
    </Modal>
  );
};
