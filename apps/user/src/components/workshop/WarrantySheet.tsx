import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, themedStyles, type VoiceNote } from '@ongarage/shared';
import { FlowButton } from '../FlowButton';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { formatDate } from '../../utils/format';
import { Sheet } from '../Sheet';
import { MediaAttachments } from '../MediaAttachments';

const RULES = [
  'එම රැකියාවේ කළ වැඩ සහ සවි කළ කොටස් පමණක් ආවරණය වේ.',
  'ගරාජයට පිළිතුරු දීමට පැය 24ක් ඇත.',
  'ප්‍රතික්ෂේප කළොත් හෝ පිළිතුරු නොදුන්නොත් OnGarage සලකා බලයි (ආරක්ෂිත රැකියාවකට Guarantee ඉල්ලිය හැක).',
];

/** The same fault came back within the warranty: ask the garage to fix it free. */
export const WarrantySheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void }> = ({ workshop, onClose }) => {
  const { claimWarranty } = useWorkshops();
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  // Any one of the three says what is wrong: some faults are only heard, and not everyone can type.
  const ready = text.trim().length >= 5 || voiceNotes.length > 0 || photos.length > 0;

  useEffect(() => {
    if (!workshop) return;
    setText('');
    setPhotos([]);
    setVoiceNotes([]);
  }, [workshop?.id, workshop]);

  const until = workshop?.progress.warrantyUntil;
  return (
    <Sheet
      visible={!!workshop}
      title="ගැටලුව නැවත ආවා"
      subtitle={workshop && until ? `${workshop.garageName} · ${formatDate(until)} දක්වා වලංගුයි` : undefined}
      onClose={onClose}
      noDividers
      footer={
        <View style={styles.foot}>
          <FlowButton
            label={ready ? 'ගරාජයට යවන්න' : 'විස්තරයක් එක් කරන්න'}
            variant="primary"
            disabled={!ready}
            onPress={() => {
              if (workshop) claimWarranty(workshop.id, text.trim(), photos.length ? photos : undefined, voiceNotes.length ? voiceNotes : undefined);
              onClose();
            }}
          />
        </View>
      }
    >
      {/* The task comes first; what is covered and what happens next sit under it, just above the send button. */}
      <View style={styles.field}>
        <View>
          <Text style={styles.label}>නැවත ආපු ගැටලුව</Text>
          <Text style={styles.how}>ලියන්න, කියන්න, හෝ පෙන්වන්න. එකක් ඇති.</Text>
        </View>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="උදා: බ්‍රේක් සද්දය ආයෙත් එනවා"
          placeholderTextColor={Colors.textMuted}
          multiline
          accessibilityLabel="Warranty claim description"
        />
        <MediaAttachments photos={photos} voiceNotes={voiceNotes} onPhotos={setPhotos} onVoiceNotes={setVoiceNotes} hint={false} voiceFirst />
      </View>
      <View style={styles.rules} accessibilityLabel="Warranty rules">
        {RULES.map((r) => (
          <View key={r} style={styles.ruleRow}>
            <Text style={styles.rule}>•</Text>
            <Text style={[styles.rule, styles.flex1]}>{r}</Text>
          </View>
        ))}
      </View>
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    input: {
      minHeight: 84,
      padding: 16,
      borderRadius: 22,
      backgroundColor: Colors.bgCard,
      borderWidth: 1,
      borderColor: Colors.borderColor,
      color: Colors.textMain,
      fontSize: 15,
      lineHeight: 22,
      fontFamily: FONTS.bodyRegular,
      textAlignVertical: 'top',
    },
    // 8 inside a group, 24 between groups (the sheet's own 12 gap plus 12), so each heading belongs to what is under it.
    field: { gap: 8, marginBottom: 12 },
    how: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    rules: { gap: 8 },
    ruleRow: { flexDirection: 'row', gap: 8 },
    flex1: { flex: 1 },
    foot: { paddingHorizontal: 4 },
    rule: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
