import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ActionButton, Colors, FONTS, getThemeMode, OVERDUE_LIMIT_DAYS, OWED_LIMIT, PAY_LEVEL_TEXT, RATING_EXPIRY_MONTHS, themedStyles } from '@ongarage/shared';
import { usePayStanding } from '../context/PayStanding';
import { useCustomerRecord } from '../context/CustomerRecord';
import { useWorkshops } from '../context/WorkshopContext';
import { CustomerRatingView } from './workshop/CustomerRatingView';
import { FlowButton } from './FlowButton';
import { money } from '../utils/format';
import { elevation1, outline } from '../utils/material';
import { Sheet } from './Sheet';

/**
 * The owner's payment record on the Account tab: the badge (new / good / sometimes late / a problem), what it is made of, and what the limits are, so a customer who
 * has fallen behind knows exactly how to put it right (pay the balance: the limit lifts the moment it is paid).
 */
export const PayReliabilityCard: React.FC<{ /** Opens Activity on the job whose balance is owed (offered while something is owed). */ onViewOwed?: () => void }> = ({ onViewOwed }) => {
  const s = usePayStanding();
  const rec = useCustomerRecord();
  const { workshops } = useWorkshops();
  // What other garages see: the worse of how I pay and what garages said. The ratings themselves are listed below, to answer or dispute.
  // The owner reads their own record as something to settle, not a judgement (garages keep the shared wording).
  const t = rec.level === 'poor' ? { ...PAY_LEVEL_TEXT.poor, icon: '🟡', label: 'ගෙවීමක් ප්‍රමාදයි' } : PAY_LEVEL_TEXT[rec.level];
  const rated = Object.values(workshops).filter((w) => !!w.progress.customerRating);
  const tone = rec.level === 'good' ? Colors.successText : rec.level === 'new' ? Colors.textMuted : Colors.warning;
  // The answer first, in one line each: how the owner stands, then what to do about it.
  const behind = rec.level === 'fair' || rec.level === 'poor';
  const meaning = behind ? (s.unpaid ? 'ගෙවූ විගස වාර්තාව යහපත් වේ.' : 'කාලයට ගෙවීමෙන් වාර්තාව යහපත් වේ.') : t.hint;
  return (
    <View style={styles.page} accessibilityLabel="Payment record">
      <View style={styles.verdict}>
        <View style={[styles.dot, { backgroundColor: tone }]} />
        <View style={styles.flex1}>
          <Text style={[styles.status, { color: tone }]}>{t.label}</Text>
          <Text style={styles.meaning}>{meaning}</Text>
        </View>
      </View>
      {s.unpaid > 0 && (
        <View style={styles.owed}>
          <Text style={styles.owedLabel}>ගෙවිය යුතු</Text>
          <Text style={styles.owedValue}>{money(s.owed)}{s.overdueDays ? <Text style={styles.owedLate}>{`  ·  දින ${s.overdueDays}ක් ප්‍රමාදයි`}</Text> : null}</Text>
        </View>
      )}
      {s.jobs > 0 && (
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{s.jobs}</Text>
            <Text style={styles.statLabel}>රැකියා</Text>
          </View>
          <View style={styles.statLine} />
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: Colors.successText }]}>{s.paidInFull}</Text>
            <Text style={styles.statLabel}>කාලයට ගෙවූ</Text>
          </View>
        </View>
      )}
      {s.owed > 0 && !!onViewOwed && <FlowButton label="ගෙවන හැටි බලන්න" a11y="See how to pay" onPress={onViewOwed} />}
      {s.limited ? (
        <View style={styles.limit}>
          <Text style={styles.limitTitle}>⛔ නව වැඩ නවතා ඇත</Text>
          <Text style={styles.limitText}>{s.reason}. ගෙවූ විගස නැවත විවෘත වේ.</Text>
        </View>
      ) : (
        // The rule, where it is read with the standing it applies to.
        <Text style={styles.rule}>දින {OVERDUE_LIMIT_DAYS}ක් හෝ LKR {OWED_LIMIT.toLocaleString('en-US')} ක් ප්‍රමාද වුවහොත් නව වැඩ නවතී.</Text>
      )}
      {rated.length > 0 && (
        <View style={styles.ratings}>
          <Text style={styles.heading}>ගරාජ ඔබ ගැන කියූ දේ</Text>
          {rated.map((w) => (
            <CustomerRatingView key={w.id} workshop={w} compact />
          ))}
          <Text style={styles.fine}>ශ්‍රේණිගත කිරීම් මාස {RATING_EXPIRY_MONTHS}කට පසු ගණන් නොගනී.</Text>
        </View>
      )}
    </View>
  );
};

/** A calm bar above the tab bar while a balance is due or late (tap: where it is owed); louder once new work is limited. */
export const PayStandingBanner: React.FC<{ onPress: () => void; /** Inside the Home card, between the action cards and the search bar, not floating above the tab bar. */ inline?: boolean }> = ({ onPress, inline }) => {
  const s = usePayStanding();
  const { width } = useWindowDimensions();
  if (!s.warn && !s.limited) return null;
  // The notice's two lines each stay on one line on most phones: the text size follows the width left for the text. Measured in Noto Sans Sinhala, the second line is
  // 24.75 times its size wide and the bold first line 17.2 times; the bar's padding and the Home card's own padding come off the screen's width. 13px is the most, 11px the least.
  const textWidth = width - (inline ? 86 : 38);
  const bodySize = Math.min(13, Math.max(11, Math.floor((textWidth / 25.3) * 10) / 10));
  const titleSize = Math.min(14.5, Math.max(12.5, Math.floor((textWidth / 17.9) * 10) / 10));
  return (
    <Pressable style={[styles.banner, inline && styles.bannerInline, s.limited && styles.bannerLimited]} onPress={onPress} accessibilityLabel="Payment balance reminder">
      {s.limited ? (
        // What happened (bold, dark red), then what to do (regular, the main text colour), each on its own line.
        <View style={styles.bannerLines}>
          <Text style={[styles.bannerTitle, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.7) }]}>ප්‍රමාද වූ හිඟ මුදල් ගෙවිමක් ඇත.</Text>
          <Text style={[styles.bannerBody, { fontSize: bodySize, lineHeight: Math.round(bodySize * 1.7) }]}>Ongarage සේවා ලබා ගැනීමට එම මුදල පියවන්න.</Text>
        </View>
      ) : (
        <Text style={styles.bannerText} numberOfLines={3}>
          {`⚠️ ගෙවිය යුතු ${money(s.owed)} ${s.overdueDays ? 'ප්‍රමාදයි' : 'අද දිනයයි'} — බලන්න ›`}
        </Text>
      )}
    </Pressable>
  );
};

/** Shown instead of starting a new job, accepting a bid or booking directly while the owner's balance limits it. */
export const PayFirstSheet: React.FC<{ visible: boolean; onClose: () => void; onViewOwed: () => void }> = ({ visible, onClose, onViewOwed }) => {
  const s = usePayStanding();
  return (
    <Sheet
      visible={visible}
      title="පළමුව ඉතිරි හිඟ මුදල ගෙවන්න"
      subtitle="එතෙක් quotes සහ bookings නවතා ඇත"
      onClose={onClose}
      footer={
        <ActionButton
          label="ගෙවිය යුතු හිඟ මුදල බලන්න"
          icon="💳"
          variant="primary"
          onPress={() => {
            onClose();
            onViewOwed();
          }}
        />
      }
    >
      <Text style={styles.text}>
        දින {s.overdueDays}ක් ප්‍රමාද වූ LKR {s.owed.toLocaleString('en-US')} ක හිඟ මුදල් ගෙවීමක් ඇත. එය ගරාජයට ගෙවා ගරාජය මගින්ද සහතික කළ පසු අලුත් රැකියා පළ කිරීම, ලංසු පිළිගැනීම සහ සෘජු වෙන් කිරීම නැවත විවෘත වේ.
      </Text>
      <Text style={styles.fine}>SOS, OnChat, OnMart සහ ගෙවීම් සැමවිටම විවෘතයි.</Text>
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    page: { gap: 16 },
    verdict: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    dot: { width: 14, height: 14, borderRadius: 7 },
    status: { fontSize: 22, lineHeight: 32, fontFamily: FONTS.titleBold },
    meaning: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    owed: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: getThemeMode() === 'dark' ? 'rgba(245, 158, 11, 0.12)' : '#fef7e0' },
    owedLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    owedValue: { flexShrink: 1, fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.errorText, textAlign: 'right' },
    owedLate: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    stats: { flexDirection: 'row', alignItems: 'center' },
    stat: { flex: 1, alignItems: 'center', gap: 2 },
    statValue: { fontSize: 22, lineHeight: 30, fontFamily: FONTS.titleBold, color: Colors.textMain },
    statLabel: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    statLine: { width: 1, height: 36, backgroundColor: Colors.borderColor },
    rule: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    ratings: { gap: 2, marginTop: 4 },
    card: { gap: 8, padding: 14, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    badge: { fontSize: 28 },
    title: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    heading: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginBottom: 2 },
    sub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 18 },
    level: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 1 },
    tiles: { flexDirection: 'row', gap: 8, marginTop: 2 },
    tile: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.08)' : '#f1f6fe' },
    tileValue: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    tileLabel: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    fine: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20, marginTop: 10 },
    text: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 20 },
    limit: { gap: 2, padding: 10, borderRadius: 10, backgroundColor: getThemeMode() === 'dark' ? 'rgba(239, 68, 68, 0.1)' : '#fce8e6', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.4)' },
    limitTitle: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.errorText },
    limitText: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 18 },
    banner: { marginHorizontal: 6, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? '#4a3200' : '#fef7e0', borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.5)' },
    // Inside the Home card, the search bar keeps its place (28px under the notice: the card's 8 gap + its own 20 top margin); the notice has the same 28px above it, so it sits in the middle of the space.
    bannerInline: { marginHorizontal: 4, marginBottom: 0, marginTop: 6 },
    bannerLimited: { backgroundColor: getThemeMode() === 'dark' ? '#4a1512' : '#fce8e6', borderColor: 'rgba(239, 68, 68, 0.5)' },
    // Sinhala has vowel signs above and below the line, so it needs about 1.7 times its size between lines.
    // The late-payment notice: the fact first (bold, dark red: about 7:1 on the pink), the action under it (regular). Leading about 1.7 times the size, for Sinhala's vowel signs.
    bannerLines: { gap: 2 },
    bannerTitle: { fontSize: 14.5, lineHeight: 25, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#fecaca' : '#991b1b' },
    bannerBody: { fontSize: 13.5, lineHeight: 23, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    bannerText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, lineHeight: 22 },
  })
);
