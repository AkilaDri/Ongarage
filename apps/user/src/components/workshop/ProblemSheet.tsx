import { FlowButton } from '../FlowButton';
import React, { useEffect, useState } from 'react';
import { pickPhotos } from '@ongarage/shared';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, getAi, PhotoStrip, SUGGEST_MIN_CONFIDENCE, themedStyles, type ComplaintTriage, type DisputeTopic } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { Sheet } from '../Sheet';

export const TOPIC_LABEL: Record<DisputeTopic, string> = {
  quality: 'වැඩේ හරි නැහැ',
  price: 'මිල',
  delay: 'ප්‍රමාදය',
  behaviour: 'හැසිරීම',
  damage: 'අලුත් හානියක්',
  wrongPart: 'වැරදි කොටසක්',
  other: 'වෙනත්',
};
const TOPICS = Object.keys(TOPIC_LABEL) as DisputeTopic[];

/**
 * Not happy at handover: tell the garage what's wrong (they rework it first). The AI
 * layer suggests the topic from what the owner writes; the owner can change it.
 */
export const ProblemSheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void }> = ({ workshop, onClose }) => {
  const { reportProblem } = useWorkshops();
  const [text, setText] = useState('');
  const [topic, setTopic] = useState<DisputeTopic | null>(null);
  const [picked, setPicked] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [triage, setTriage] = useState<ComplaintTriage | null>(null);

  useEffect(() => {
    if (!workshop) return;
    setText('');
    setTopic(null);
    setPicked(false);
    setPhotos([]);
    setTriage(null);
  }, [workshop?.id, workshop]);

  // Suggest a topic as the owner writes (until they pick one themselves).
  useEffect(() => {
    if (text.trim().length < 8) {
      setTriage(null);
      return;
    }
    let live = true;
    const t = setTimeout(async () => {
      const r = await getAi().triageComplaint(text);
      if (!live) return;
      const sure = r.confidence >= SUGGEST_MIN_CONFIDENCE;
      setTriage(sure ? r.value : null);
      if (sure && !picked) setTopic(r.value.topic);
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [text, picked]);

  const valid = !!topic && text.trim().length >= 5;

  return (
    <Sheet
      visible={!!workshop}
      title="ගැටලුවක් වාර්තා කරන්න"
      subtitle={workshop?.garageName}
      onClose={onClose}
      footer={
        <FlowButton
          label={text.trim().length < 5 ? 'විස්තරය ලියන්න' : !topic ? 'වර්ගය තෝරන්න' : 'ගරාජයට යවන්න'}
          variant="primary"
          disabled={!valid}
          onPress={() => {
            if (workshop && topic) reportProblem(workshop.id, topic, text.trim(), photos.length ? photos : undefined);
            onClose();
          }}
        />
      }
    >
      {/* What happens next, and the one thing not to do, before anything is typed. */}
      <View style={styles.rule} accessibilityLabel="What happens next">
        <Text style={styles.ruleText}>ගරාජය මුලින්ම නැවත පරීක්ෂා කර හදයි. ගැටලුව විසඳෙන තුරු ඔබේ කේතය පෙන්වන්න එපා.</Text>
      </View>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="මොකක්ද වැරැද්ද? (උදා: බ්‍රේක් ගහද්දී තවමත් සද්දයක් එනවා)"
        placeholderTextColor={Colors.textMuted}
        multiline
        accessibilityLabel="Problem description"
      />
      {/* The suggested topic is marked on its chip; this line only appears when the complaint is urgent or OnGarage's team will see it. */}
      {triage && (triage.urgency === 'high' || triage.needsHuman) && (
        <Text style={styles.ai}>
          {triage.urgency === 'high' ? 'හදිසි' : ''}
          {triage.urgency === 'high' && triage.needsHuman ? ' · ' : ''}
          {triage.needsHuman ? 'OnGarage කණ්ඩායමට පෙනේ' : ''}
        </Text>
      )}
      <Text style={styles.label}>වර්ගය</Text>
      <View style={styles.chips}>
        {TOPICS.map((t) => (
          <Pressable
            key={t}
            style={[styles.chip, topic === t && styles.chipOn]}
            onPress={() => {
              setTopic(t);
              setPicked(true);
            }}
            accessibilityLabel={`Topic ${t}`}
          >
            <Text style={[styles.chipText, topic === t && { color: Colors.primary }]}>{topic === t && !picked && !!triage ? '✨ ' : ''}{TOPIC_LABEL[t]}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>ඡායාරූප (අත්‍යවශ්‍ය නැත)</Text>
      <PhotoStrip photos={photos} height={70} onAdd={photos.length < 4 ? () => void pickPhotos(4 - photos.length).then((ph) => ph.length && setPhotos((p) => [...p, ...ph])) : undefined} />
      <Text style={styles.hint}>ගරාජය නැවත හැදූ පසුත් විසඳුණේ නැත්නම්, OnGarage වෙත යොමු කළ හැක.</Text>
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
    ai: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { paddingHorizontal: 16, height: 40, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard },
    chipOn: { borderColor: 'rgba(56, 189, 248, 0.6)', backgroundColor: 'rgba(56, 189, 248, 0.12)' },
    chipText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    rule: { padding: 14, borderRadius: 22, backgroundColor: Colors.subtleFill },
    ruleText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, lineHeight: 22 },
    hint: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
  })
);
