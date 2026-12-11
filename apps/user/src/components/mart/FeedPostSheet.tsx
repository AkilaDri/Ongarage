import { FeedRulesChip, useFeedRulesGate } from './FeedRules';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, availabilityAt, canonicalPartName, Colors, FONTS, getAi, partCategory, shopsInRing, shopsNear, SUGGEST_MIN_CONFIDENCE, themedStyles, type PartVehicle, type VoiceNote } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { useVehicles } from '../../context/VehiclesContext';
import { useUserLocation } from '../../context/LocationContext';
import { martInk } from '../../utils/martInk';
import { flyTo } from '../../utils/fly';
import { EMPTY_OTHER, otherOk, VehicleSection, type OtherCar } from './VehicleSection';
import { FlowField } from '../FlowField';
import { MediaAttachments } from '../MediaAttachments';
import { Sheet } from '../Sheet';

/** The name a post carries when the owner only sent a photo. */
const UNKNOWN_PART = 'නම නොදන්නා කොටස';
/** How long a post stays open. */
const OPEN_DAYS = 7;

/**
 * Writing an On Feed post, on one screen laid out in the order the post reads: vehicle, part, photos, what the owner says.
 * It is not the order form: type, quantity, range and recipients are not asked (they can be said in the description).
 * With `item` it edits that post; the vehicle and the part stay, since answers were given for them.
 */
export const FeedPostSheet: React.FC<{ visible: boolean; item?: MartEnquiry | null; onClose: () => void; onPosted?: () => void; /** Leaves for the shops that stock the part. */ onSeeShops?: (part: string) => void; /** A request no shop could fill, to be posted with what it already says. */ request?: MartEnquiry | null; /** Photos taken before the window opened (the feed's camera). */ startPhotos?: string[] }> = ({ visible, item, onClose, onPosted, onSeeShops, request, startPhotos }) => {
  const { createEnquiry, editEnquiry, postToWall } = useMart();
  const rules = useFeedRulesGate();
  const { vehicles, activeVehicleId, findVehicle } = useVehicles();
  const [carId, setCarId] = useState(activeVehicleId);
  // Null: one of the owner's own vehicles. Set: another vehicle, typed in.
  const [other, setOther] = useState<OtherCar | null>(null);
  // The owner's saved vehicles carry no year, and it decides whether a part fits.
  const [year, setYear] = useState('');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editing = item?.enquiry.briefs[0];
  // A request being posted fills the same screen a new post uses.
  const from = request?.enquiry.briefs[0];
  const { coords } = useUserLocation();
  // Set when the owner left to look at the shops: what was written is still there when they come back.
  const keep = useRef(false);
  // A part nearby shops publish as in stock is not a rare one: say so, without stopping the post. Their stock lists carry no
  // vehicle fitment, so nothing is claimed about it.
  const known = editing || from ? null : canonicalPartName(name);
  const stocked = known ? shopsInRing(shopsNear(coords), 'nearby').filter((s) => s.liveStock && !!availabilityAt(s.id, known)).length : 0;

  useEffect(() => {
    if (!visible) return;
    if (keep.current && !item) {
      keep.current = false;
      return;
    }
    keep.current = false;
    const mine = from ? vehicles.find((v) => v.plate === from.vehicle.plate) : undefined;
    setCarId(mine?.id ?? activeVehicleId);
    setOther(from && !mine ? { ...EMPTY_OTHER, type: from.vehicle.type, make: from.vehicle.make ?? '', model: from.vehicle.model ?? '', year: String(from.vehicle.year ?? '') } : null);
    setYear(mine && from?.vehicle.year ? String(from.vehicle.year) : '');
    const start = editing ?? from;
    setName(start && start.name !== UNKNOWN_PART ? start.name : '');
    setNote(start?.note ?? '');
    setPhotos(start?.photos ?? startPhotos ?? []);
    setVoiceNotes(start?.voiceNotes ?? []);
    setTried(false);
    setError(null);
    setBusy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, item?.enquiry.id, request?.enquiry.id]);

  const named = !!editing || name.trim().length > 0 || photos.length > 0;
  const vehicleOk = !!editing || !other || otherOk(other);

  const send = async () => {
    if (busy) return;
    if (!named || !vehicleOk) {
      setTried(true);
      return;
    }
    setBusy(true);
    const text = [name, note, other?.make ?? '', other?.model ?? ''].join(' ').trim();
    const [off, mod] = await Promise.all([getAi().checkOffPlatform(text), getAi().moderate(text)]);
    if (off.confidence >= SUGGEST_MIN_CONFIDENCE && off.value.flagged) {
      setError('මෙහි දුරකථන අංක හෝ ගෙවීම් එපා — හැමෝටම පෙනේ. අංකය පිළිතුරු දෙන අයට පෞද්ගලිකව යවන්න.');
      setBusy(false);
      return;
    }
    if (mod.confidence >= SUGGEST_MIN_CONFIDENCE && !mod.value.ok) {
      setError('වචන අනුමත නොවේ — කොටස පමණක් සරලව විස්තර කරන්න.');
      setBusy(false);
      return;
    }
    if (item) {
      editEnquiry(item.enquiry.id, { note: note.trim() || undefined, photos, voiceNotes });
    } else {
      const v = findVehicle(carId);
      const vehicle: PartVehicle = other
        ? { name: `${other.make} ${other.model}`.trim(), plate: '', type: other.type, make: other.make.trim(), model: other.model.trim(), year: Number(other.year) }
        : { name: v.name, plate: v.plate, type: v.type, make: v.make, model: v.model, year: Number(year) || undefined, chassisNo: v.chassisNo, engineNo: v.engineNo };
      // The post keeps the owner's own words; the catalogue's name only places it in a category.
      const part = name.trim() || UNKNOWN_PART;
      const written = { name: part, categoryId: partCategory(canonicalPartName(part) ?? part), note: note.trim() || undefined, photos, voiceNotes, vehicle };
      if (request) postToWall(request.enquiry.id, written);
      else createEnquiry({ brief: { ...written, qty: 1, partType: 'GarageChoice' }, audience: 'wall', ring: 'nationwide', validDays: OPEN_DAYS });
      flyTo('partPosted');
      onPosted?.();
    }
    onClose();
  };

  // Started from the camera: the photo is shown first, so it is seen to be there.
  const photoFirst = !!startPhotos?.length && !item && !request;
  const media = (
    <>
        <Text style={styles.label}>ඡායාරූප සහ හඬ සටහන</Text>
        <Text style={styles.help}>පරණ කොටස, හානිය හෝ කොටස් අංකය පෙන්වන්න.</Text>
        <MediaAttachments photos={photos} voiceNotes={voiceNotes} onPhotos={setPhotos} onVoiceNotes={setVoiceNotes} />
    </>
  );
  const post = () => rules.run(() => void send());
  const missing = !vehicleOk ? 'වාහන වර්ගය, brand, model සහ වර්ෂය දෙන්න' : 'කොටසේ නමක් හෝ ඡායාරූපයක් දෙන්න';

  return (
    <Sheet
      visible={visible}
      title={item ? 'පෝස්ට් එක සංස්කරණය' : 'On Feed පෝස්ට් එක'}
      subtitle={editing ? [editing.name, editing.vehicle.name, editing.vehicle.plate].filter(Boolean).join(' · ') : 'මුළු ලංකාවටම පෙනේ'}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          {!item && <Text style={styles.openFor}>{`දින ${OPEN_DAYS}ක් විවෘතයි · ඉන්පසු තවමත් ඕනේදැයි අසයි`}</Text>}
          <ActionButton label={busy ? 'යවමින්…' : item ? 'සුරකින්න' : 'On Feed එකට දමන්න'} icon="✓" variant="primary" disabled={busy} onPress={post} />
        </View>
      }
    >
      {photoFirst && media}
      {!editing && (
        <>
          <VehicleSection
            other={other}
            vehicleId={carId}
            onChangeVehicle={setCarId}
            onMine={() => setOther(null)}
            onOther={() => setOther(EMPTY_OTHER)}
            onEditOther={(change) => setOther((o) => o && { ...o, ...change })}
          >
            <FlowField style={styles.line} value={year} onChangeText={(t) => setYear(t.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="නිෂ්පාදන වර්ෂය (විකල්පයි) · උදා: 2016" keyboardType="number-pad" accessibilityLabel="Vehicle year" />
          </VehicleSection>
          <Text style={styles.label}>{photos.length ? 'කොටසේ නම (ඡායාරූපයක් ඇති නිසා හිස්ව තැබිය හැක)' : 'කොටසේ නම'}</Text>
          <FlowField style={styles.line} value={name} onChangeText={(t) => { setName(t); setError(null); }} placeholder="උදා: Headlamp (වම)" accessibilityLabel="Part name" />
          {!!known && stocked > 0 && !!onSeeShops && (
            <Pressable style={styles.stocked} onPress={() => { keep.current = true; onClose(); onSeeShops(known); }} accessibilityRole="button" accessibilityLabel="See shops with this part">
              <Text style={styles.stockedText}>{`ළඟ වෙළඳසැල් ${stocked}ක ${known} තොගයේ ඇත. බලන්න ›`}</Text>
              <Text style={styles.help}>ඔබේ වාහනයට ගැළපේදැයි වෙළඳසැලෙන් තහවුරු කරගන්න.</Text>
            </Pressable>
          )}
        </>
      )}
      {!photoFirst && media}
      <Text style={styles.label}>විස්තරය</Text>
      <FlowField value={note} onChangeText={(t) => { setNote(t); setError(null); }} multiline maxLength={300} placeholder="කුමන පැත්තද, කුමන තත්ත්වයේ එකක්ද, මොකද වුණේ…" accessibilityLabel="Post description" />
      {tried && (!named || !vehicleOk) && <Text style={styles.error}>{missing}</Text>}
      {!!error && <Text style={styles.error}>{error}</Text>}
      <FeedRulesChip />
      {rules.sheet}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 8 },
    help: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    line: { minHeight: 48 },
    footer: { gap: 8 },
    stocked: { minHeight: 44, paddingVertical: 8, justifyContent: 'center' },
    stockedText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: martInk() },
    openFor: { textAlign: 'center', fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    error: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, lineHeight: 18 },
  })
);
