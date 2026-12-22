import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, softCard, softFill, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { ago, formatDate } from '../../utils/format';
import type { Review } from '../../types';

// Starting points the owner can edit; a personal reply reads better than a stock one (same as ReviewsSheet).
const TEMPLATES = ['ඔබගේ ප්‍රතිචාරයට ස්තූතියි! නැවතත් ඔබව පිළිගැනීමට සතුටුයි.', 'සිදු වූ අපහසුතාවයට සමාවෙන්න. අපි එය නිවැරදි කරගන්නම්.'];

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/**
 * One customer review: customer, stars, text and date, with the garage's public reply.
 * The reply uses the context's replyReview (the same call ReviewsSheet makes); empty text removes the reply.
 */
export const ReviewCard: React.FC<{ review: Review }> = ({ review: r }) => {
  const { replyReview } = useGarage();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');

  const startEdit = () => {
    setText(r.reply?.text ?? '');
    setEditing(true);
  };
  const send = () => {
    replyReview(r.id, text);
    setEditing(false);
  };

  return (
    <View style={[styles.card, r.rating <= 3 && styles.cardLow]} accessibilityLabel={`Review by ${r.customer}`}>
      <View style={styles.row}>
        <Text style={styles.name} numberOfLines={1}>
          {r.customer}
        </Text>
        <Text style={styles.stars}>{stars(r.rating)}</Text>
      </View>
      <Text style={styles.text}>“{r.text}”</Text>
      <View style={styles.row}>
        <Text style={[styles.meta, styles.metaFlex]} numberOfLines={2}>
          {formatDate(r.at)} · {ago(Date.now() - r.at)}
        </Text>
        {!editing && !r.reply && (
          <Pressable style={styles.replyBtn} onPress={startEdit} accessibilityRole="button" accessibilityLabel="Reply to review">
            <Text style={styles.link}>↩ පිළිතුරු දෙන්න</Text>
          </Pressable>
        )}
      </View>

      {editing ? (
        <View style={styles.editor}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="ඔබගේ පිළිතුර ලියන්න…"
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={300}
            autoFocus
            accessibilityLabel="Reply text"
          />
          {!text && (
            <View style={styles.templates}>
              {TEMPLATES.map((t) => (
                <Pressable key={t} style={styles.template} onPress={() => setText(t)} accessibilityRole="button" accessibilityLabel={`Use template: ${t}`}>
                  <Text style={styles.templateText} numberOfLines={1}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          <View style={styles.editorActions}>
            <Pressable style={styles.linkBtn} onPress={() => setEditing(false)} accessibilityRole="button" accessibilityLabel="Cancel reply">
              <Text style={[styles.link, { color: Colors.textMuted }]}>අවලංගු</Text>
            </Pressable>
            <Pressable
              style={[styles.sendBtn, !text.trim() && styles.sendOff]}
              disabled={!text.trim()}
              onPress={send}
              accessibilityRole="button"
              accessibilityLabel="Post reply"
            >
              <Text style={styles.sendText}>පිළිතුර පළ කරන්න</Text>
            </Pressable>
          </View>
        </View>
      ) : r.reply ? (
        <View style={styles.reply}>
          <Text style={styles.replyLabel}>↩ ඔබගේ පිළිතුර · {ago(Date.now() - r.reply.at)}</Text>
          <Text style={styles.replyText}>{r.reply.text}</Text>
          <View style={styles.replyActions}>
            <Pressable style={styles.linkBtn} onPress={startEdit} accessibilityRole="button" accessibilityLabel="Edit reply">
              <Text style={styles.link}>සංස්කරණය</Text>
            </Pressable>
            <Pressable style={styles.linkBtn} onPress={() => replyReview(r.id, '')} accessibilityRole="button" accessibilityLabel="Delete reply">
              <Text style={[styles.link, { color: Colors.errorText }]}>මකන්න</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { ...softCard(), borderRadius: 16, padding: 12, gap: 4 },
    cardLow: { borderColor: 'rgba(245, 158, 11, 0.5)' },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    name: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    stars: { fontSize: 13, lineHeight: 20, color: Colors.warning, letterSpacing: 2 },
    text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    metaFlex: { flex: 1 },
    meta: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    reply: { marginTop: 4, padding: 12, borderRadius: 12, backgroundColor: 'rgba(56, 189, 248, 0.08)', borderLeftWidth: 3, borderLeftColor: Colors.primary, gap: 4 },
    replyLabel: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    replyText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    replyActions: { flexDirection: 'row', gap: 12 },
    replyBtn: { flexShrink: 0, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: softFill() },
    linkBtn: { minHeight: 44, justifyContent: 'center' },
    link: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    editor: { gap: 8, marginTop: 4 },
    input: {
      minHeight: 88,
      padding: 12,
      borderRadius: 16,
      backgroundColor: softFill(),
      color: Colors.textMain,
      fontSize: 13,
      lineHeight: 20,
      fontFamily: FONTS.bodyRegular,
      textAlignVertical: 'top',
    },
    templates: { gap: 8 },
    template: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.subtleBorder },
    templateText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    editorActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 16 },
    sendBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: Colors.primary },
    sendOff: { opacity: 0.45 },
    sendText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fff' },
  })
);
