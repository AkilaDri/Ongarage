import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, canonicalPartName, Colors, FONTS, getAi, partCategory, softFill, SUGGEST_MIN_CONFIDENCE, themedStyles, type PartVehicle, type VoiceNote } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { useVehicles } from '../../context/VehiclesContext';
import { flyTo } from '../../utils/fly';
import { martInk } from '../../utils/martInk';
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
export const FeedPostSheet: React.FC<{ visible: boolean; item?: MartEnquiry | null; onClose: () => void; onPosted?: () => void }> = ({ visible, item, onClose, onPosted }) => {
  const { createEnquiry, editEnquiry } = useMart();
  const { vehicles, activeVehicleId, findVehicle } = useVehicles();
  const [carId, setCarId] = useState(activeVehicleId);
  // Null: one of the owner's own vehicles. A string: another vehicle, named by hand.
  const [other, setOther] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editing = item?.enquiry.briefs[0];

  useEffect(() => {
    if (!visible) return;
    setCarId(activeVehicleId);
    setOther(null);
    setName(editing?.name ?? '');
    setNote(editing?.note ?? '');
    setPhotos(editing?.photos ?? []);
    setVoiceNotes(editing?.voiceNotes ?? []);
    setTried(false);
    setError(null);
    setBusy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, item?.enquiry.id]);

  const named = !!editing || name.trim().length > 0 || photos.length > 0;
  const vehicleOk = !!editing || other === null || other.trim().length > 0;

  const send = async () => {
    if (busy) return;
    if (!named || !vehicleOk) {
      setTried(true);
      return;
    }
    setBusy(true);
    const text = [name, note, other ?? ''].join(' ').trim();
    const [off, mod] = await Promise.all([getAi().checkOffPlatform(text), getAi().moderate(text)]);
    if (off.confidence >= SUGGEST_MIN_CONFIDENCE && off.value.flagged) {
      setError('දුරකථන අංක, ගෙවීම් හෝ වෙනත් යෙදුම් පණිවිඩ එක් නොකරන්න — OnMart තුළම වෙළඳසැල් සමඟ සම්බන්ධ වන්න.');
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
      const vehicle: PartVehicle = other !== null ? { name: other.trim(), plate: '', type: '' } : { name: v.name, plate: v.plate, type: v.type, make: v.make, model: v.model, chassisNo: v.chassisNo, engineNo: v.engineNo };
      // The post keeps the owner's own words; the catalogue's name only places it in a category.
      const part = name.trim() || UNKNOWN_PART;
      createEnquiry({
        brief: { name: part, qty: 1, partType: 'GarageChoice', categoryId: partCategory(canonicalPartName(part) ?? part), note: note.trim() || undefined, photos, voiceNotes, vehicle },
        audience: 'wall',
        ring: 'nationwide',
        validDays: OPEN_DAYS,
      });
      flyTo('partPosted');
      onPosted?.();
    }
    onClose();
  };

  const chip = (key: string, label: string, on: boolean, onPress: () => void, a11y: string) => (
    <Pressable key={key} style={[styles.chip, on && styles.chipOn]} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={a11y}>
      <Text style={[styles.chipText, on && styles.chipTextOn]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
  const missing = !vehicleOk ? 'වාහනයේ නම ලියන්න' : 'කොටසේ නමක් හෝ ඡායාරූපයක් දෙන්න';

  return (
    <Sheet
      visible={visible}
      title={item ? 'පෝස්ට් එක සංස්කරණය' : 'On Feed පෝස්ට් එක'}
      subtitle={editing ? [editing.name, editing.vehicle.name, editing.vehicle.plate].filter(Boolean).join(' · ') : 'මුළු ලංකාවටම පෙනේ'}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          {!item && <Text style={styles.openFor}>{`දින ${OPEN_DAYS}ක් විවෘතව පවතී`}</Text>}
          <ActionButton label={busy ? 'යවමින්…' : item ? 'සුරකින්න' : 'On Feed එකට දමන්න'} icon="✓" variant="primary" disabled={busy} onPress={send} />
        </View>
      }
    >
      {!editing && (
        <>
          <Text style={styles.label}>වාහනය</Text>
          {/* One row that scrolls: an owner with many vehicles must not push the post's own fields off the screen. The current one leads. */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[...vehicles].sort((a, b) => Number(b.id === activeVehicleId) - Number(a.id === activeVehicleId)).map((v) => chip(v.id, `🚗 ${v.name}`, other === null && v.id === carId, () => { setCarId(v.id); setOther(null); }, `Post vehicle ${v.name}`))}
            {chip('other', 'වෙනත්', other !== null, () => setOther((o) => o ?? ''), 'Post another vehicle')}
          </ScrollView>
          {other !== null && <FlowField style={styles.line} value={other} onChangeText={setOther} placeholder="Brand, model, වර්ෂය · උදා: Toyota Aqua 2014" accessibilityLabel="Other vehicle" />}
          <Text style={styles.label}>කොටසේ නම</Text>
          <FlowField style={styles.line} value={name} onChangeText={(t) => { setName(t); setError(null); }} placeholder="උදා: Headlamp (වම)" accessibilityLabel="Part name" />
        </>
      )}
      <Text style={styles.label}>ඡායාරූප සහ හඬ සටහන</Text>
      <Text style={styles.help}>පරණ කොටස, හානිය හෝ කොටස් අංකය පෙන්වන්න.</Text>
      <MediaAttachments photos={photos} voiceNotes={voiceNotes} onPhotos={setPhotos} onVoiceNotes={setVoiceNotes} />
      <Text style={styles.label}>විස්තරය</Text>
      <FlowField value={note} onChangeText={(t) => { setNote(t); setError(null); }} multiline maxLength={300} placeholder="කුමන පැත්තද, කුමන තත්ත්වයේ එකක්ද, මොකද වුණේ…" accessibilityLabel="Post description" />
      {tried && (!named || !vehicleOk) && <Text style={styles.error}>{missing}</Text>}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 8 },
    help: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chips: { flexDirection: 'row', gap: 8, paddingRight: 16 },
    chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: softFill() },
    chipOn: { backgroundColor: martInk() },
    chipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
    line: { minHeight: 48 },
    footer: { gap: 8 },
    openFor: { textAlign: 'center', fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    error: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.errorText, lineHeight: 18 },
  })
);
