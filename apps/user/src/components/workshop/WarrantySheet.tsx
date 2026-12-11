import React, { useEffect, useState } from 'react';
import { pickPhotos } from '@ongarage/shared';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, PhotoStrip, themedStyles } from '@ongarage/shared';
import { FlowButton } from '../FlowButton';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { formatDate } from '../../utils/format';
import { Sheet } from '../Sheet';

/** The same fault came back within the warranty: ask the garage to fix it free. */
export const WarrantySheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void }> = ({ workshop, onClose }) => {
  const { claimWarranty } = useWorkshops();
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (!workshop) return;
    setText('');
    setPhotos([]);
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
        <FlowButton
          label={text.trim().length < 5 ? 'විස්තරය ලියන්න' : 'ගරාජයට යවන්න'}
          variant="primary"
          disabled={text.trim().length < 5}
          onPress={() => {
            if (workshop) claimWarranty(workshop.id, text.trim(), photos.length ? photos : undefined);
            onClose();
          }}
        />
      }
    >
      {/* The task comes first; what is covered and what happens next sit under it, just above the send button. */}
      <View style={styles.field}>
        <Text style={styles.label}>නැවත ආපු ගැටලුව</Text>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="උදා: බ්‍රේක් සද්දය ආයෙත් එනවා"
          placeholderTextColor={Colors.textMuted}
          multiline
          accessibilityLabel="Warranty claim description"
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>ඡායාරූප (අවශ්‍ය නැත)</Text>
        <PhotoStrip photos={photos} height={70} onAdd={photos.length < 4 ? () => void pickPhotos(4 - photos.length).then((ph) => ph.length && setPhotos((p) => [...p, ...ph])) : undefined} />
      </View>
      <View style={styles.rules} accessibilityLabel="Warranty rules">
        <Text style={styles.rule}>•  එම රැකියාවේ කළ වැඩ සහ සවි කළ කොටස් පමණක් ආවරණය වේ.</Text>
        <Text style={styles.rule}>•  ගරාජයට පිළිතුරු දීමට පැය 24ක් ඇත.</Text>
        <Text style={styles.rule}>•  ප්‍රතික්ෂේප කළොත් හෝ පිළිතුරු නොදුන්නොත් OnGarage සලකා බලයි (ආරක්ෂිත රැකියාවකට Guarantee ඉල්ලිය හැක).</Text>
      </View>
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    input: {
      minHeight: 84,
      padding: 14,
      borderRadius: 22,
      backgroundColor: Colors.bgCard,
      borderWidth: 1,
      borderColor: Colors.borderColor,
      color: Colors.textMain,
      fontSize: 14,
      fontFamily: FONTS.bodyRegular,
      textAlignVertical: 'top',
    },
    field: { gap: 8, marginBottom: 8 },
    rules: { gap: 4 },
    rule: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
