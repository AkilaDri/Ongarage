import { FlowButton } from '../FlowButton';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, getThemeMode, RATING_EXPIRY_MONTHS, tagLabel, themedStyles } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { Sheet } from '../Sheet';
import { ProfileName } from '../ProfileName';

type Mode = 'reply' | 'dispute' | null;

/** The owner answers a garage's rating: a reply that is shown with it, or a dispute (it then stays out of the public record until it is settled). */
const AnswerSheet: React.FC<{ workshop: OwnerWorkshop | null; mode: Mode; onClose: () => void }> = ({ workshop, mode, onClose }) => {
  const { replyToCustomerRating, disputeCustomerRating } = useWorkshops();
  const [shown, setShown] = useState(workshop);
  const [text, setText] = useState('');
  useEffect(() => {
    if (!workshop) return;
    setShown(workshop);
    setText('');
  }, [workshop?.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const w = workshop ?? shown;
  if (!w?.progress.customerRating) return null;
  const dispute = mode === 'dispute';
  return (
    <Sheet
      visible={!!workshop && !!mode}
      title={dispute ? 'ශ්‍රේණිගත කිරීම ගැන ගැටලුවක්' : 'ශ්‍රේණිගත කිරීමට පිළිතුරක්'}
      subtitle={w.garageName}
      onClose={onClose}
      footer={
        <FlowButton
          label={dispute ? 'ගැටලුව ඉදිරිපත් කරන්න' : 'පිළිතුර යවන්න'}
          icon={dispute ? '⚠️' : '💬'}
          variant="primary"
          disabled={!text.trim()}
          onPress={() => {
            if (dispute) disputeCustomerRating(w.id, text);
            else replyToCustomerRating(w.id, text);
            onClose();
          }}
        />
      }
    >
      <Text style={styles.hint}>
        {dispute
          ? 'ශ්‍රේණිගත කිරීම වැරදියි නම් හේතුව සඳහන් කරන්න. විසඳෙන තෙක් එය අනෙක් ගරාජවලට පෙනෙන ඔබගේ වාර්තාවට ගණන් නොගනී.'
          : 'ඔබගේ පිළිතුර ශ්‍රේණිගත කිරීම සමඟ පෙන්වයි.'}
      </Text>
      <TextInput style={styles.input} multiline placeholder={dispute ? 'උදා: මම එදිනම ගෙවා ඇත (රිසිට් අංකය…)' : 'ඔබගේ පිළිතුර'} placeholderTextColor={Colors.textMuted} value={text} onChangeText={setText} maxLength={200} accessibilityLabel="Rating answer" />
    </Sheet>
  );
};

/** A garage's rating of the owner for a closed job, with the owner's reply or dispute. Shown on the job's card (the tracker) and on the Account tab. */
export const CustomerRatingView: React.FC<{ workshop: OwnerWorkshop; /** In a list on the payment record: no box of its own, quiet text links for the answers, and no repeated expiry line (the list says it once). */ compact?: boolean }> = ({ workshop: w, compact }) => {
  const [mode, setMode] = useState<Mode>(null);
  const r = w.progress.customerRating;
  if (!r) return null;
  const open = r.dispute?.status === 'open';

  return (
    <View style={[styles.box, compact && styles.boxCompact]} accessibilityLabel="Garage's rating of you">
      <View style={styles.head}>
        <View style={[styles.stars, r.stars >= 4 ? styles.starsGood : styles.starsLow]}>
          <Text style={[styles.starsText, { color: r.stars >= 4 ? Colors.successText : Colors.warning }]}>★{r.stars}</Text>
        </View>
        <View style={styles.flex1}>
          <ProfileName garage={w.garageName}  style={styles.title}>{w.garageName}</ProfileName>
          {r.tags.length > 0 && <Text style={styles.tags}>{r.tags.map(tagLabel).join(' · ')}</Text>}
        </View>
      </View>
      {!!r.note && <Text style={styles.quote}>“{r.note}”</Text>}
      {!!r.reply && <Text style={styles.reply}>↳ ඔබ: {r.reply.text}</Text>}
      {open && <Text style={styles.warn}>⚠️ ගැටලුව විසඳෙන තෙක් බලා සිටින්න</Text>}
      {!r.dispute && compact && (
        <View style={styles.links}>
          {!r.reply && (
            <Pressable style={styles.link} onPress={() => setMode('reply')} accessibilityRole="button" accessibilityLabel="Reply to the rating">
              <Text style={styles.linkText}>පිළිතුරු දෙන්න</Text>
            </Pressable>
          )}
          <Pressable style={styles.link} onPress={() => setMode('dispute')} accessibilityRole="button" accessibilityLabel="Report a problem with the rating">
            <Text style={styles.linkText}>ගැටලුවක් ඇත</Text>
          </Pressable>
        </View>
      )}
      {!r.dispute && !compact && (
        <View style={styles.row}>
          {!r.reply && (
            <View style={styles.flex1}>
              <FlowButton label="පිළිතුරු දෙන්න" icon="💬" variant="ghost" onPress={() => setMode('reply')} />
            </View>
          )}
          <View style={styles.flex1}>
            <FlowButton label="ගැටලුවක්" icon="⚠️" variant="ghost" onPress={() => setMode('dispute')} />
          </View>
        </View>
      )}
      {!compact && <Text style={styles.fine}>මාස {RATING_EXPIRY_MONTHS}කට පසු ගණන් නොගනී.</Text>}
      <AnswerSheet workshop={mode ? w : null} mode={mode} onClose={() => setMode(null)} />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', gap: 8 },
    box: { gap: 8, padding: 12, borderRadius: 14, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.borderColor },
    boxCompact: { gap: 6, paddingHorizontal: 0, paddingVertical: 14, borderRadius: 0, borderWidth: 0, borderTopWidth: 1, backgroundColor: 'transparent' },
    links: { flexDirection: 'row', gap: 22, marginTop: -2 },
    link: { minHeight: 44, justifyContent: 'center', paddingRight: 8 },
    linkText: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1e3a8a' },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    stars: { minWidth: 48, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12, alignItems: 'center' },
    starsGood: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.16)' : '#e6f4ea' },
    starsLow: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(245, 158, 11, 0.16)' : '#fef7e0' },
    starsText: { fontSize: 13, fontFamily: FONTS.titleBold },
    title: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    tags: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    quote: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 20 },
    reply: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    warn: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.warning },
    fine: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    hint: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
    input: { minHeight: 80, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 13, fontFamily: FONTS.bodyRegular, textAlignVertical: 'top' },
  })
);
