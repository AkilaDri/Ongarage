import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { canonicalPartName, hoursText, REQUEST_HOURS, Colors, FONTS, getAi, getThemeMode, shopsNear, shopsInRing, MAX_BASKET_PARTS, partCategoriesFor, partCategory, VEHICLE_TYPES, SEARCH_RINGS, SUGGEST_MIN_CONFIDENCE, themedStyles, type JobPartsRef, type MartAudience, type PartBrief, type PartCategoryOption, type PartType, type PartVehicle, type SearchRing } from '@ongarage/shared';
import { useVehicles } from '../../context/VehiclesContext';
import { useMart } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { BookingShell } from '../BookingShell';
import { FlowButton } from '../FlowButton';
import { StayToggle } from '../StayToggle';
import { FlowField } from '../FlowField';
import { FlowStepCard } from '../FlowStepCard';
import { FlowSummary } from '../FlowSummary';
import { FlowVehicleCard } from '../FlowVehicleCard';
import { MediaAttachments } from '../MediaAttachments';
import { SPARE_PARTS } from '../../constants/labels';
import { flyTo } from '../../utils/fly';
import { PartCategoryGrid } from './PartCategoryGrid';
import { RangeSlider } from './RangeSlider';
import { Toast } from '../Toast';
import { martInk, martSwap } from '../../utils/martInk';

export type EnquiryPrefill = { name?: string; partType?: PartType; audience?: MartAudience; onlyShopIds?: string[]; shopName?: string; vehicleId?: string; qty?: number; partNo?: string; jobRef?: JobPartsRef; /** An earlier request being edited: its details fill the form, and sending replaces it. */ brief?: PartBrief; ring?: SearchRing; days?: number; replaces?: string | string[]; /** The other parts of a several-parts request being edited, and its name. */ more?: PartBrief[]; batchTitle?: string };

export const AUDIENCES: { id: MartAudience; title: string; text: string }[] = [
  { id: 'shops', title: 'ළඟ වෙළඳසැල්වලට පමණි', text: 'ඉක්මන් මිල · තෝරන පරාසය තුළ' },
  { id: 'wall', title: 'On Feed එකට පමණි', text: 'දුර්ලභ කොටස් · මුළු ලංකාවටම පෙනේ' },
  { id: 'both', title: 'දෙකටම', text: 'ළඟ වෙළඳසැල්වලට ද, On Feed එකට ද' },
];

/** The range slider's stop names, short enough for three across. */
export const RING_SHORT: Record<SearchRing, string> = { nearby: '10 km', wider: '50 km', nationwide: 'මුළු ලංකාව' };
/** The job request's part types, in its words. OnMart has no garage to choose, so the fourth asks the shop for any type. */
const KINDS: { id: PartType; label: string; help: string }[] = SPARE_PARTS.map((k) => (k.id === 'GarageChoice' ? { id: 'GarageChoice' as const, label: 'ඕනෑම වර්ගයක්', help: 'වෙළඳසැල් ළඟ ඇති වර්ග සියල්ලේම මිල එවයි.' } : { ...k, id: k.id as PartType }));
/** The name a request carries when the owner only sent a photo. */
const UNKNOWN_PART = 'නම නොදන්නා කොටස';

/** What a chosen category (or none) puts on the request. */
const categoryFields = (c?: PartCategoryOption) => ({ partCategoryId: c?.id, partGroupId: c?.groupId, categoryId: c?.serviceCategoryId });

// Five steps, one question each: which vehicle, what part, how it should be, who gets the request, then the summary (where the days can be changed).
const STEPS = ['vehicle', 'part', 'details', 'who', 'summary'] as const;
type Step = (typeof STEPS)[number];
const STEP_NAMES: Record<Step, string> = { vehicle: 'වාහනය', part: 'කොටස', details: 'විස්තර', who: 'කාට යවන්නද', summary: 'සාරාංශය' };

/** The four types a part card offers, in the words the shops use. A new part starts on "Any". */
export const TYPE_CHIPS: { id: PartType; label: string }[] = [
  { id: 'Genuine', label: 'Original' },
  { id: 'OEM', label: 'OEM / Aftermarket' },
  { id: 'Recon', label: 'Reconditioned' },
  { id: 'GarageChoice', label: 'ඕනෑම වර්ගයක්' },
];
export const typeLabel = (t: PartType) => TYPE_CHIPS.find((x) => x.id === t)?.label ?? t;

/** A vehicle that is not one of the owner's own (a friend's or family member's): only what a shop needs to find the part: type, brand, model and year. */
type OtherCar = { type: string; make: string; model: string; year: string };
const EMPTY_OTHER: OtherCar = { type: '', make: '', model: '', year: '' };

/**
 * Ask OnMart shops for a part, in the shape of the Ongarage quote request: which vehicle and kind of part, its details, the kind wanted and from where,
 * then how long the request runs and who sees it. A photo alone can stand for an unknown name. (Parts a garage asked for use the job's own small pop-up.)
 */
export const EnquirySheet: React.FC<{ visible: boolean; vehicleId: string; prefill?: EnquiryPrefill; onClose: () => void; onSent: (id: string, audience: MartAudience) => void }> = ({ visible, vehicleId, prefill, onClose, onSent }) => {
  const { findVehicle } = useVehicles();
  const { createEnquiry, createBatch } = useMart();
  const user = useUserLocation();
  const [step, setStep] = useState<Step>('vehicle');
  const [carId, setCarId] = useState(vehicleId);
  // Null: the part is for one of the owner's own vehicles (the card above the parts). Set: another vehicle, typed in.
  const [other, setOther] = useState<OtherCar | null>(null);
  // One card per part, each with its own type and quantity; one is open at a time, the others fold to a line.
  const [cards, setCards] = useState<PartBrief[]>([]);
  const [openIdx, setOpenIdx] = useState(0);
  const [tried, setTried] = useState(false);
  const [audience, setAudience] = useState<MartAudience>('shops');
  const [ring, setRing] = useState<SearchRing>('nearby');
  // How long the request stays open, in hours (a garage holds the repair for the part): a day by default, a week for On Feed.
  const [hours, setHours] = useState(24);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [allCategories, setAllCategories] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  // Set when a section is opened from the summary to be changed: finishing it returns to the summary, not on through the steps in between.
  const [fromSummary, setFromSummary] = useState(false);
  // The owner's own vehicles carry no manufacture year, and shops need it: it is asked here, once, and goes with the request.
  const [ownYear, setOwnYear] = useState('');

  const ownVehicle = (id: string): PartVehicle => {
    const v = findVehicle(id);
    return { name: v.name, plate: v.plate, type: v.type, make: v.make, model: v.model, year: Number(ownYear) || undefined, chassisNo: v.chassisNo, engineNo: v.engineNo };
  };
  const otherVehicle = (o: OtherCar): PartVehicle => ({
    name: `${o.make} ${o.model}`.trim() || 'වෙනත් වාහනයක්',
    plate: '',
    type: o.type,
    make: o.make.trim() || undefined,
    model: o.model.trim() || undefined,
    year: Number(o.year) || undefined,
  });
  const vehicle = other ? otherVehicle(other) : ownVehicle(carId);
  // Brand and model of the owner's own vehicle for display: the saved ones, else its name split in two ("Toyota Premio").
  const shared = (() => {
    const words = vehicle.name.trim().split(/\s+/);
    return { make: vehicle.make || (words.length > 1 ? words[0] : '—'), model: vehicle.model || (words.length > 1 ? words.slice(1).join(' ') : words[0]) || '—' };
  })();
  const categories = partCategoriesFor(vehicle.type, other ? undefined : findVehicle(carId).fuelType);
  /** The category fields for a part's name in a category list: the one that lists it, else only the shops' older category. */
  const fieldsIn = (cats: PartCategoryOption[], name: string) => {
    const c = cats.find((x) => x.parts.includes(name));
    return c ? categoryFields(c) : { ...categoryFields(), categoryId: partCategory(name) };
  };
  const fieldsForName = (name: string) => fieldsIn(categories, name);

  useEffect(() => {
    if (!visible) return;
    const id = prefill?.vehicleId ?? vehicleId;
    const old = prefill?.brief;
    const name = old ? (old.name === UNKNOWN_PART ? '' : old.name) : prefill?.name ? canonicalPartName(prefill.name) ?? prefill.name : '';
    const v = findVehicle(id);
    const cats = partCategoriesFor(v.type, v.fuelType);
    const main: PartBrief = old
      ? { ...old, id: 'draft', name, vehicle: ownVehicle(id) }
      : { id: 'draft', name, qty: prefill?.qty ?? 1, partNo: prefill?.partNo, partType: prefill?.partType ?? 'GarageChoice', ...(name ? fieldsIn(cats, name) : {}), vehicle: ownVehicle(id) };
    const more = (prefill?.more ?? []).map((p) => ({ ...p, vehicle: ownVehicle(id) }));
    setStep('vehicle');
    setFromSummary(false);
    setOwnYear(prefill?.brief?.vehicle.year ? String(prefill.brief.vehicle.year) : '');
    setMoreOpen(!!(main.partNo || main.note));
    setCarId(id);
    setOther(null);
    setCards([...more, main]);
    setOpenIdx(more.length);
    setTried(false);
    setAudience(prefill?.audience ?? 'shops');
    setRing(prefill?.ring ?? 'nearby');
    setHours(prefill?.days ? Math.max(1, Math.round(prefill.days * 24)) : prefill?.audience === 'wall' ? 168 : 24);
    setError(null);
    setBusy(false);
    setAllCategories(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!cards.length) return null;
  const direct = !!prefill?.onlyShopIds?.length || !!prefill?.jobRef;
  // Going to the feed and nowhere else: the title and the last button say so.
  const toFeed = !direct && audience === 'wall';
  // A photo alone is enough: many owners do not know a part's name.
  const filled = (b: PartBrief) => b.name.trim().length > 0 || !!b.photos?.length || !!b.voiceNotes?.length;
  const named = (b: PartBrief): PartBrief => ({ ...b, name: b.name.trim() || UNKNOWN_PART, vehicle });
  const total = cards.length;
  const firstEmpty = cards.findIndex((b) => !filled(b));
  const vehicleOk = !other || (other.type !== '' && other.make.trim().length > 0 && other.model.trim().length > 0 && other.year.length === 4);
  const valid = firstEmpty < 0 && vehicleOk;
  const current = cards[Math.min(openIdx, cards.length - 1)];
  const setCard = (i: number, change: Partial<PartBrief>) => setCards((cs) => cs.map((b, j) => (j === i ? { ...b, ...change } : b)));
  // Another vehicle has its own categories: each part moves to the one that lists it, and a chip the new list lacks is cleared.
  const moveCard = (b: PartBrief, next: PartCategoryOption[], to: PartVehicle): PartBrief => {
    const was = categories.find((c) => c.id === b.partCategoryId);
    const listed = next.find((c) => c.parts.includes(b.name)) ?? next.find((c) => c.id === b.partCategoryId);
    const lostChip = !!was?.parts.includes(b.name) && !next.some((c) => c.parts.includes(b.name));
    const name = lostChip && !b.photos?.length ? '' : b.name;
    return { ...b, name, ...(listed ? categoryFields(listed) : { ...categoryFields(), categoryId: partCategory(name) }), vehicle: to };
  };
  const applyVehicle = (to: PartVehicle, fuel?: ReturnType<typeof findVehicle>['fuelType']) => {
    const next = partCategoriesFor(to.type, fuel);
    setCards((cs) => cs.map((b) => moveCard(b, next, to)));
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
    else setCards((cs) => cs.map((b) => ({ ...b, vehicle: otherVehicle(o) })));
  };
  const addPart = () => {
    const open = cards[openIdx];
    if (!open || !filled(open) || cards.length >= MAX_BASKET_PARTS) return;
    setCards((cs) => [...cs, { id: 'draft', name: '', qty: 1, partType: 'GarageChoice', vehicle }]);
    setOpenIdx(cards.length);
    setTried(false);
    setMoreOpen(false);
    setAllCategories(false);
    // Adding from the summary keeps the way back to it: the new part's next step returns there.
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
    const text = all.map((b) => `${b.name} ${b.note ?? ''}`).join(' ');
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
    const aud = direct ? 'shops' : audience;
    const one = (b: PartBrief, i: number) => {
      const { id: _id, ...rest } = b;
      return { brief: rest, audience: aud, ring, onlyShopIds: prefill?.onlyShopIds, validDays: hours / 24, jobRef: all.length === 1 ? prefill?.jobRef : undefined, replaces: i === 0 ? prefill?.replaces : undefined };
    };
    // Several parts go out together as one request group: each shop answers every part, with its own availability, type and price.
    const id = all.length > 1 ? createBatch(all.map(one), prefill?.batchTitle ?? `කොටස් ${all.length}`) : createEnquiry(one(all[0], 0));
    onSent(id, direct ? 'shops' : audience);
    // As when a job is posted: the request flies to where it now is, OnMart's Requests tab, or On Feed for a wall-only post.
    flyTo(!direct && audience === 'wall' ? 'partPosted' : 'partAsked');
    onClose();
  };

  // Each step asks for only what it needs; the others are optional or have a default.
  const stepNeeds: Record<Step, { ok: boolean; missing: string }> = {
    vehicle: { ok: vehicleOk, missing: 'වාහන විස්තර දෙන්න' },
    part: { ok: filled(current), missing: 'කොටසක් දෙන්න' },
    details: { ok: true, missing: '' },
    who: { ok: true, missing: '' },
    summary: { ok: valid, missing: '' },
  };
  const need = stepNeeds[step];
  const next = () => {
    if (!need.ok) {
      setTried(true);
      return;
    }
    setTried(false);
    // Back from the summary: the part's name leads to the rest of that part (its type and details), and only then to the summary.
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
  // Who the request reaches, in words: the shops in range and how many they are, and On Feed.
  const shopsReached = shopsInRing(shopsNear(user.coords), ring).length;
  const recipients: { text: string; sub?: string }[] = direct
    ? [{ text: prefill?.shopName ?? 'තෝරාගත් වෙළඳසැල' }]
    : [
        ...(audience !== 'wall' ? [{ text: 'ළඟ වෙළඳසැල්', sub: `${ring === 'nationwide' ? 'මුළු ලංකාව' : `${RING_SHORT[ring]} ඇතුළත`} · වෙළඳසැල් ${shopsReached}ක` }] : []),
        ...(audience !== 'shops' ? [{ text: 'On Feed', sub: 'මුළු ලංකාවටම පෙනේ' }] : []),
      ];
  const sendDetail = [total > 1 ? `කොටස් ${total}` : '', direct || audience === 'wall' ? '' : audience === 'both' ? `වෙළඳසැල් ${shopsReached}ක + On Feed` : `වෙළඳසැල් ${shopsReached}ක`].filter(Boolean).join(' · ') || undefined;
  const footer =
    step === 'summary' ? (
      <FlowButton label={busy ? 'යවමින්…' : toFeed ? 'On Feed එකට දමන්න' : audience === 'both' && !direct ? 'ඉල්ලීම යවන්න' : 'ඉල්ලීම වෙළඳසැල් වෙත යවන්න'} detail={sendDetail} disabled={!valid || busy} onPress={send} />
    ) : (
      <FlowButton label={need.ok ? (fromSummary && step !== 'part' ? 'සාරාංශයට ආපසු' : step === 'details' && total > 1 ? `ඊළඟ · කොටස් ${total} ›` : 'ඊළඟ ›') : need.missing} onPress={next} />
    );

  const ci = Math.min(openIdx, cards.length - 1);
  const b = cards[ci];
  const category = categories.find((c) => c.id === b.partCategoryId);
  const canonical = canonicalPartName(b.name);
  const kind = KINDS.find((k) => k.id === b.partType);
  const partTitle = total > 1 ? `කොටස ${ci + 1}` : 'කොටස';

  // Step 2: only the part: its category, its name (or a photo when the name is not known).
  const partStep = (
    <FlowStepCard step={ci + 1} title={partTitle} done={filled(b)}>
      <Text style={styles.eyebrow}>කොටස් කාණ්ඩය</Text>
      <PartCategoryGrid
        categories={categories}
        vehicleType={vehicle.type}
        selectedId={category?.id}
        expanded={allCategories}
        onExpandedChange={setAllCategories}
        onSelect={(c) => setCard(ci, { ...categoryFields(c), name: category?.id === c.id ? b.name : '' })}
      />
      {!!category && category.parts.length > 0 && (
        <>
          <Text style={styles.eyebrow}>{category.si}</Text>
          <View style={styles.wrap}>
            {category.parts.map((n) => {
              const on = b.name === n;
              return (
                <Pressable key={n} style={[styles.quick, on && styles.quickOn]} onPress={() => setCard(ci, { name: on ? '' : n })} accessibilityLabel={`Common part ${n}`} accessibilityState={{ selected: on }}>
                  <Text style={[styles.quickText, on && styles.onText]}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <Text style={styles.eyebrow}>කොටසේ නම</Text>
      <TextInput
        style={styles.input}
        value={b.name}
        onChangeText={(t) => {
          const known = canonicalPartName(t);
          // A recognised name moves the part to its category; anything else keeps the one picked.
          setCard(ci, { name: t, ...(known && partCategory(known) ? fieldsForName(known) : {}) });
        }}
        placeholder="කොටසේ නම · උදා: Brake pads"
        placeholderTextColor={Colors.textMuted}
        accessibilityLabel="Part name"
      />
      {!!canonical && canonical !== b.name && (
        <Pressable style={styles.remove} onPress={() => setCard(ci, { name: canonical, ...fieldsForName(canonical) })} accessibilityLabel={`Use ${canonical}`}>
          <Text style={styles.link}>“{canonical}” ලෙස සොයන්න</Text>
        </Pressable>
      )}
      <Text style={styles.eyebrow}>නම නොදන්නේ නම්</Text>
      <MediaAttachments photos={b.photos ?? []} voiceNotes={b.voiceNotes ?? []} onPhotos={(photos) => setCard(ci, { photos })} onVoiceNotes={(voiceNotes) => setCard(ci, { voiceNotes })} />
      {tried && !filled(b) && <Text style={styles.error}>නමක්, ඡායාරූපයක් හෝ හඬ සටහනක් දෙන්න</Text>}
    </FlowStepCard>
  );

  // Step 3: how the part should be. Type and quantity have defaults; the rest waits behind one link. The parts are in the order they were added: the settled ones are
  // flat one-line rows with a tick, the one being filled in is the lifted card with its number.
  const firstFolded = cards.findIndex((_, i) => i !== ci);
  const detailsStep = (
    <>
      {cards.map((c, i) =>
        i === ci ? (
          <FlowStepCard key={`card-${i}`} step={ci + 1} number={ci + 1} active title={`${b.name.trim() || UNKNOWN_PART}`} done hint={total > 1 ? `දැන් විස්තර එක් කරන්න · කොටස ${ci + 1}/${total}` : undefined} optional>
            <Text style={styles.eyebrow}>කැමති කොටස් වර්ගය</Text>
            <View style={styles.wrap}>
              {TYPE_CHIPS.map((k) => {
                const on = b.partType === k.id;
                return (
                  <Pressable key={k.id} style={[styles.choice, on && styles.choiceOn]} onPress={() => setCard(ci, { partType: k.id })} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`Type ${k.id}`}>
                    <Text style={[styles.choiceText, on && styles.onText]}>{k.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.help}>{kind?.help}</Text>
            <View style={styles.row}>
              <Text style={[styles.strong, styles.flex1]}>ප්‍රමාණය</Text>
              <Pressable style={styles.qtyBtn} onPress={() => setCard(ci, { qty: Math.max(1, b.qty - 1) })} accessibilityLabel="Decrease quantity">
                <Text style={styles.qtySign}>−</Text>
              </Pressable>
              <Text style={styles.qty}>{b.qty}</Text>
              <Pressable style={styles.qtyBtn} onPress={() => setCard(ci, { qty: Math.min(20, b.qty + 1) })} accessibilityLabel="Increase quantity">
                <Text style={styles.qtySign}>+</Text>
              </Pressable>
            </View>
            {moreOpen && (
              <>
                <Text style={styles.eyebrow}>කොටස් අංකය (ඇත්නම්)</Text>
                <TextInput style={styles.input} value={b.partNo ?? ''} onChangeText={(t) => setCard(ci, { partNo: t || undefined })} placeholder="උදා: 04465-20520" placeholderTextColor={Colors.textMuted} autoCapitalize="characters" accessibilityLabel="Part number" />
                <Text style={styles.eyebrow}>{toFeed ? 'පෝස්ට් එකේ විස්තර (විකල්ප)' : 'වෙළඳසැලට දැන ගැනීමට (විකල්ප)'}</Text>
                <FlowField value={b.note ?? ''} onChangeText={(t) => setCard(ci, { note: t || undefined })} placeholder="වම් පැත්තේ, ඉදිරිපස… පැරණි කොටසේ තත්ත්වය" multiline accessibilityLabel="Note for the shop" />
              </>
            )}
            <View style={styles.row}>
              {!moreOpen ? (
                <Pressable style={[styles.remove, styles.flex1]} onPress={() => setMoreOpen(true)} accessibilityLabel="More details">
                  <Text style={styles.link}>තවත් විස්තර ›</Text>
                </Pressable>
              ) : (
                <View style={styles.flex1} />
              )}
              {total > 1 && (
                <Pressable style={styles.remove} onPress={() => removePart(ci)} accessibilityLabel={`Remove part ${ci + 1}`}>
                  <Text style={styles.help}>✕ ඉවත් කරන්න</Text>
                </Pressable>
              )}
            </View>
          </FlowStepCard>
        ) : (
          <React.Fragment key={`card-${i}`}>
            {i === firstFolded && <Text style={styles.eyebrow}>{`එකතු කළ කොටස් (${total - 1})`}</Text>}
            <Pressable style={styles.fold} onPress={() => { setOpenIdx(i); setMoreOpen(!!(c.partNo || c.note)); }} accessibilityLabel={`Open part ${i + 1}`}>
              <Text style={styles.foldTick}>✓</Text>
              <View style={styles.flex1}>
                <Text style={styles.strong} numberOfLines={1}>{c.name.trim() || UNKNOWN_PART}</Text>
                <Text style={styles.help}>{`${typeLabel(c.partType)}${c.qty > 1 ? ` · ×${c.qty}` : ''}`}</Text>
              </View>
              <Text style={styles.link}>වෙනස් කරන්න</Text>
            </Pressable>
          </React.Fragment>
        )
      )}
      <FlowButton label="＋ තවත් කොටසක් එකතු කරන්න" variant="ghost" disabled={cards.length >= MAX_BASKET_PARTS} onPress={addPart} a11y="Add another part" />
    </>
  );

  return (
    <BookingShell
      visible={visible}
      title={toFeed ? 'On Feed පෝස්ට් එක' : 'OnMart කොටස් ඉල්ලීම'}
      icon="🔩"
      steps={STEPS.map((s) => STEP_NAMES[s])}
      step={index}
      onStep={(i) => {
        if (i <= index || valid) setStep(STEPS[i]);
      }}
      onBack={fromSummary ? () => { setFromSummary(false); setStep('summary'); } : index > 0 ? () => setStep(STEPS[index - 1]) : undefined}
      onClose={onClose}
      footer={footer}
      overlay={<Toast />}
    >
      {step === 'vehicle' && (
        <>
          {/* Whose vehicle: one of the owner's own (the default), or another, such as a friend's or a relative's. */}
          <StayToggle
            value={!other}
            options={[
              { stays: true, label: 'මගේ වාහනය', about: 'ඔබේ වාහනයක් සඳහා කොටස ඉල්ලන්න.', a11y: 'Vehicle: mine' },
              { stays: false, label: 'වෙනත් වාහනයක්', about: 'මිතුරෙකුගේ හෝ ඥාතියෙකුගේ වාහනයක් සඳහා.', a11y: 'Vehicle: another' },
            ]}
            onChange={(mine) => (mine ? chooseMine() : chooseOther())}
          />
          {!other ? (
            <>
              <FlowVehicleCard vehicleId={carId} onChange={changeCar} />
              {/* What the shops get about the vehicle: brand, model and year are what they need to find the right part. */}
              <FlowStepCard step={1} title="වෙළඳසැල්වලට යවන විස්තර" done={ownYear.length === 4} optional>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <Text style={styles.help}>Brand</Text>
                    <Text style={styles.strong} numberOfLines={1}>{shared.make}</Text>
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.help}>Model</Text>
                    <Text style={styles.strong} numberOfLines={1}>{shared.model}</Text>
                  </View>
                </View>
                <Text style={styles.eyebrow}>නිෂ්පාදන වර්ෂය</Text>
                <TextInput style={styles.input} value={ownYear} onChangeText={(t) => setOwnYear(t.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="වර්ෂය · උදා: 2016" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" accessibilityLabel="Vehicle year" />
                <Text style={styles.help}>වර්ෂය දුන්නොත් වෙළඳසැල්වලට නිවැරදි කොටස ඉක්මනින් සොයා ගත හැක.</Text>
              </FlowStepCard>
            </>
          ) : (
            <FlowStepCard step={1} title="වෙනත් වාහනයේ විස්තර" done={vehicleOk}>
              <Text style={styles.eyebrow}>වාහන වර්ගය</Text>
              <View style={styles.wrap}>
                {VEHICLE_TYPES.map((t) => {
                  const on = other.type === t.id;
                  return (
                    <Pressable key={t.id} style={[styles.quick, on && styles.quickOn]} onPress={() => editOther({ type: t.id })} accessibilityLabel={`Other vehicle type ${t.id}`} accessibilityState={{ selected: on }}>
                      <Text style={[styles.quickText, on && styles.onText]}>{t.icon} {t.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput style={styles.input} value={other.make} onChangeText={(t) => editOther({ make: t })} placeholder="Brand · උදා: Toyota" placeholderTextColor={Colors.textMuted} accessibilityLabel="Other vehicle brand" />
              <TextInput style={styles.input} value={other.model} onChangeText={(t) => editOther({ model: t })} placeholder="Model · උදා: Aqua" placeholderTextColor={Colors.textMuted} accessibilityLabel="Other vehicle model" />
              <TextInput style={styles.input} value={other.year} onChangeText={(t) => editOther({ year: t.replace(/[^0-9]/g, '').slice(0, 4) })} placeholder="වර්ෂය · උදා: 2016" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" accessibilityLabel="Other vehicle year" />
              {tried && !vehicleOk && <Text style={styles.error}>වාහන වර්ගය, brand, model සහ වර්ෂය දෙන්න</Text>}
            </FlowStepCard>
          )}
        </>
      )}

      {step === 'part' && partStep}
      {step === 'details' && detailsStep}

      {step === 'who' && (
        <FlowStepCard step={4} title="කාට යවන්නද" done optional>
          {direct ? (
            <Text style={styles.strong}>🏪 {prefill?.shopName ?? 'තෝරාගත් වෙළඳසැල'}</Text>
          ) : (
            AUDIENCES.map((a) => {
              const on = audience === a.id;
              // The range belongs to the shops: it opens inside the option that sends to shops, and stays out of the way for On Feed only.
              const showRange = on && a.id !== 'wall';
              return (
                <View key={a.id} style={[styles.option, on && styles.optionOn]}>
                  <Pressable
                    style={styles.optionHead}
                    onPress={() => {
                      setAudience(a.id);
                      // The On Feed post stays open longer by default; the owner can still change it on the summary.
                      if (a.id === 'wall' && hours === 24) setHours(168);
                      if (a.id !== 'wall' && hours === 168) setHours(24);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`Audience ${a.id}`}
                  >
                    <Text style={styles.strong}>{a.title}</Text>
                    <Text style={styles.help}>{a.text}</Text>
                  </Pressable>
                  {showRange && (
                    <View style={styles.rangeBox}>
                      <Text style={styles.eyebrow}>{SEARCH_RINGS.find((r) => r.ring === ring)!.label}</Text>
                      <Text style={styles.help} numberOfLines={2}>
                        📍 {user.address} · වෙළඳසැල් {shopsInRing(shopsNear(user.coords), ring).length}ක ඔබේ ඉල්ලීම දකියි
                      </Text>
                      <RangeSlider
                        stops={SEARCH_RINGS.map((r) => ({ key: r.ring, label: RING_SHORT[r.ring], count: `${shopsInRing(shopsNear(user.coords), r.ring).length}ක්` }))}
                        index={SEARCH_RINGS.findIndex((r) => r.ring === ring)}
                        onChange={(i) => setRing(SEARCH_RINGS[i].ring)}
                      />
                      {a.id === 'both' && <Text style={styles.help}>පරාසය ළඟ වෙළඳසැල් සඳහා පමණි.</Text>}
                    </View>
                  )}
                </View>
              );
            })
          )}
        </FlowStepCard>
      )}

      {step === 'summary' && (
        <>
          {/* The whole request at a glance, in the order of the steps. A change opens that section and comes straight back here. */}
          <FlowSummary
            roomy
            title="ඔබේ කොටස් ඉල්ලීම"
            rows={[
              { label: 'වාහනය', value: `${shared.make !== '—' ? `${shared.make} ` : ''}${shared.model}${vehicle.year ? ` · ${vehicle.year}` : ''}`, onEdit: () => editFromSummary('vehicle') },
              {
                label: total > 1 ? `කොටස් (${total})` : 'කොටස',
                items: cards.map((p) => ({
                  text: p.name.trim() || UNKNOWN_PART,
                  sub: [typeLabel(p.partType), `×${p.qty}`, p.partNo ? `අංකය ${p.partNo}` : '', p.photos?.length ? `🖼 ඡායාරූප ${p.photos.length}` : '', p.voiceNotes?.length ? '🎙️ හඬ සටහන' : '', p.note ? '📝 සටහනක්' : ''].filter(Boolean).join(' · '),
                })),
                onEdit: () => {
                  setOpenIdx(0);
                  editFromSummary('details');
                },
              },
              {
                label: 'ලැබෙන්නේ',
                items: recipients,
                onEdit: direct ? undefined : () => editFromSummary('who'),
              },
            ]}
          >
            {/* The days have a default, so they are asked here, once, where the owner sees the whole request. */}
            <View style={styles.row}>
              <Text style={[styles.eyebrow, styles.flex1]}>ඉල්ලීම් කාලය</Text>
              <Text style={styles.big}>{hoursText(hours)}</Text>
            </View>
            <RangeSlider stops={REQUEST_HOURS.map((h) => ({ key: String(h), label: hoursText(h) }))} index={Math.max(0, REQUEST_HOURS.indexOf(hours))} onChange={(i) => setHours(REQUEST_HOURS[i])} />
          </FlowSummary>
          {!!error && <Text style={styles.error}>{error}</Text>}
        </>
      )}
    </BookingShell>
  );
};

// Chips and choices measured as in the quote request, so the two requests read alike.
const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    eyebrow: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? Colors.textMuted : '#475569' },
    big: { fontSize: 20, lineHeight: 26, fontFamily: FONTS.titleBold, color: Colors.textMain },
    strong: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    help: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    input: { minHeight: 48, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb', backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 14, fontFamily: FONTS.bodyRegular },
    onText: { color: '#ffffff' },
    remove: { minWidth: 36, minHeight: 36, justifyContent: 'center', alignItems: 'flex-start' },
    qtyBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb' },
    qtySign: { fontSize: 20, color: Colors.textMain },
    qty: { minWidth: 24, textAlign: 'center', fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    choice: { width: '48.5%', flexGrow: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb', backgroundColor: Colors.bgCard },
    choiceOn: { borderColor: martInk(), backgroundColor: martInk() },
    choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    quick: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e5e7eb', backgroundColor: Colors.bgCard },
    quickOn: { backgroundColor: martInk(), borderColor: martInk() },
    quickText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    optionHead: { gap: 2 },
    rangeBox: { gap: 8, paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e6e1fa' },
    option: { gap: 2, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#eef2f8' },
    optionOn: { borderColor: '#facc15', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eff6ff') },
    // A settled part: flat and tinted, no shadow or edge, so it reads as finished next to the lifted card being filled in.
    fold: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : martSwap('#eff6ff') },
    foldTick: { fontSize: 15, fontFamily: FONTS.titleBold, color: martSwap('#1a73e8') },
    error: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
  })
);
