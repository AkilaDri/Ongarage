import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { categoryInfo, softCard, Colors, FONTS, getThemeMode, OVERDUE_LIMIT_DAYS, OWED_LIMIT, PAY_LEVEL_TEXT, RATING_EXPIRY_MONTHS, themedStyles } from '@ongarage/shared';
import { usePayStanding } from '../context/PayStanding';
import { useCustomerRecord } from '../context/CustomerRecord';
import { useWorkshops } from '../context/WorkshopContext';
import { CustomerRatingView } from './workshop/CustomerRatingView';
import { FlowButton } from './FlowButton';
import { formatDate, money } from '../utils/format';
import { useChat } from '../context/chatApi';
import { openBookingFor } from '../utils/bookingBridge';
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
        <Text style={styles.rule}>දින {OVERDUE_LIMIT_DAYS}ක් හෝ රු. {OWED_LIMIT.toLocaleString('en-US')} ක් ප්‍රමාද වුවහොත් නව වැඩ නවතී.</Text>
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

/*
 * The late-payment banner's motion (Animation Lab, "latebanner", variant 1 without its slide-in): it shakes, then the "!" beats and a red ring spreads from the edge;
 * after the pause it plays again. One clock in seconds drives it all, sampled into keyframes.
 */
const LATE_LOOP = 7.2;
const TIMES = Array.from({ length: Math.round(LATE_LOOP * 50) + 1 }, (_, i) => i / 50);
const ringAt = (t: number) => (t > 1 ? ((t - 1) / 1.8) % 1 : 0);

const LateBanner: React.FC<{ titleSize: number; bodySize: number }> = ({ titleSize, bodySize }) => {
  const clock = useRef(new Animated.Value(0)).current;
  // Someone who has asked the phone for less motion gets the banner still.
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill);
  }, []);
  useEffect(() => {
    if (still) {
      clock.setValue(1);
      return;
    }
    const run = Animated.loop(Animated.timing(clock, { toValue: LATE_LOOP, duration: LATE_LOOP * 1000, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    run.start();
    return () => run.stop();
  }, [clock, still]);
  const track = (f: (t: number) => number) => clock.interpolate({ inputRange: TIMES, outputRange: TIMES.map(f) });
  const shake = track((t) => (t > 0.7 && t < 1.3 ? Math.sin((t - 0.7) * 40) * 7 * (1 - (t - 0.7) / 0.6) : 0));

  return (
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <Animated.View
        pointerEvents="none"
        style={[styles.lateRing, { opacity: track((t) => (t > 1 ? 0.45 * (1 - ringAt(t)) : 0)), transform: [{ scaleX: track((t) => 1 + 0.035 * ringAt(t)) }, { scaleY: track((t) => 1 + 0.18 * ringAt(t)) }] }]}
      />
      <View style={styles.lateBox}>
        <View style={styles.lateRow}>
          <Animated.View style={[styles.lateIcon, { transform: [{ scale: track((t) => (t > 1 ? 1 + 0.12 * Math.max(0, Math.sin(t * 5)) : 1)) }] }]}>
            <Text style={styles.lateIconText}>!</Text>
          </Animated.View>
          {/* What happened (bold, dark red), then what to do (regular, the main text colour). */}
          <View style={styles.lateLines}>
            <Text style={[styles.bannerTitle, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.7) }]}>ප්‍රමාද වූ හිඟ මුදල් ගෙවීමක් ඇත.</Text>
            <Text style={[styles.bannerBody, { fontSize: bodySize, lineHeight: Math.round(bodySize * 1.7) }]}>Ongarage සේවා ලබා ගැනීමට එම මුදල පියවන්න.</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

/** A calm bar above the tab bar while a balance is due or late (tap: where it is owed); louder once new work is limited. */
export const PayStandingBanner: React.FC<{ onPress: () => void; /** Inside the Home card, between the action cards and the search bar, not floating above the tab bar. */ inline?: boolean }> = ({ onPress, inline }) => {
  const s = usePayStanding();
  const { width } = useWindowDimensions();
  if (!s.warn && !s.limited) return null;
  // A garage agreed to wait: no longer an emergency, only a limit, so a calm line with no motion.
  if (s.only)
    return (
      <Pressable style={[styles.banner, inline && styles.bannerInline]} onPress={onPress} accessibilityLabel="Payment balance reminder">
        <Text style={styles.bannerText}>🤝 {s.only} පමණක් වෙන් කළ හැක — බලන්න ›</Text>
      </Pressable>
    );
  // The notice's two lines each stay on one line on most phones: the text size follows the width left for the text. Measured in Noto Sans Sinhala, the second line is
  // 24.75 times its size wide and the bold first line 17.2 times; the bar's padding and the Home card's own padding come off the screen's width. 13px is the most, 11px the least.
  const textWidth = width - (inline ? 86 : 38) - (s.limited ? 44 : 0);
  const bodySize = Math.min(13, Math.max(s.limited ? 12 : 11, Math.floor((textWidth / 25.3) * 10) / 10));
  const titleSize = Math.min(14.5, Math.max(12.5, Math.floor((textWidth / 17.9) * 10) / 10));
  return (
    <Pressable style={s.limited ? [styles.lateWrap, inline && styles.bannerInline] : [styles.banner, inline && styles.bannerInline]} onPress={onPress} accessibilityLabel="Payment balance reminder">
      {s.limited ? (
        <LateBanner titleSize={titleSize} bodySize={bodySize} />
      ) : (
        <Text style={styles.bannerText} numberOfLines={3}>
          {`⚠️ ගෙවිය යුතු ${money(s.owed)} ${s.overdueDays ? 'ප්‍රමාදයි' : 'අද දිනයයි'} — බලන්න ›`}
        </Text>
      )}
    </Pressable>
  );
};

/**
 * Shown when a booking or a quote is held back by an overdue balance. In order: what is stopped, how much and how late, to which garage and job, the way back,
 * and what still works. The payment itself is made to the garage; the app only reports it.
 */
export const PayFirstSheet: React.FC<{ visible: boolean; onClose: () => void; onViewOwed: () => void }> = ({ visible, onClose, onViewOwed }) => {
  const s = usePayStanding();
  const { workshops, claimPayment } = useWorkshops();
  const { open } = useChat();
  const items = Object.values(workshops).flatMap((w) => {
    const pay = w.progress.payment;
    return pay && pay.balance > 0 && pay.confirm !== 'disputed' ? [{ w, pay }] : [];
  });
  const one = items.length === 1 ? items[0] : undefined;
  const view = () => {
    onClose();
    onViewOwed();
  };
  const chat = (w: (typeof items)[number]['w']) => {
    onClose();
    open({ id: w.id, title: w.garageName, subtitle: w.title });
  };
  /** The one thing to do about a balance now: agree or dispute the record first (on the job), report it paid, or wait for the garage. */
  const action = ({ w, pay }: (typeof items)[number]) =>
    pay.confirm === 'pending' ? (
      <FlowButton label="ගෙවීම් සටහන බලන්න" onPress={view} />
    ) : pay.claim?.status === 'pending' ? (
      <Text style={styles.waiting}>🧾 ගෙවූ බව දැනුම් දුන්නා. ගරාජයේ තහවුරු කිරීම බලාපොරොත්තුවෙන්.</Text>
    ) : (
      <>
        {pay.claim?.status === 'denied' && <Text style={styles.waiting}>✖ ගෙවීම ලැබී නැති බව {w.garageName} කියයි.</Text>}
        <FlowButton label="ගෙව්වා කියා දන්වන්න" detail={money(pay.balance)} a11y={`Report paid to ${w.garageName}`} onPress={() => claimPayment(w.id)} />
      </>
    );

  const agreed = s.only ? items.find((i) => i.w.garageName === s.only) : undefined;
  if (agreed)
    return (
      <Sheet
        visible={visible}
        title={`දැන් වෙන් කළ හැක්කේ ${s.only} පමණි`}
        onClose={onClose}
        footer={
          <View style={styles.payFooter}>
            {!!agreed.w.garageId && (
              <FlowButton
                label={`${s.only} වෙන් කරන්න`}
                onPress={() => {
                  onClose();
                  openBookingFor(agreed.w.garageId!, agreed.w.categoryId);
                }}
              />
            )}
            <Pressable style={styles.link} onPress={view} accessibilityRole="button" accessibilityLabel="See what is owed">
              <Text style={styles.linkText}>හිඟ මුදල බලන්න</Text>
            </Pressable>
          </View>
        }
      >
        <Text style={styles.stepText}>{money(s.owed)} ගෙවූ පසු සියලු ගරාජ විවෘත වේ.</Text>
        <Text style={styles.stillOpen}>✓ SOS, OnChat, OnMart විවෘතයි</Text>
      </Sheet>
    );

  return (
    <Sheet
      visible={visible}
      title={s.limited ? 'නව වෙන් කිරීම් නවතා ඇත' : 'නව වෙන් කිරීම් නැවත විවෘතයි'}
      onClose={onClose}
      footer={
        !s.limited ? (
          <FlowButton label="හරි" onPress={onClose} />
        ) : one ? (
          <View style={styles.payFooter}>
            {action(one)}
            <Pressable style={styles.link} onPress={() => chat(one.w)} accessibilityRole="button" accessibilityLabel="Talk to the garage">
              <Text style={styles.linkText}>ගරාජයට කතා කරන්න</Text>
            </Pressable>
          </View>
        ) : undefined
      }
    >
      {s.limited ? (
        <View style={styles.pay}>
          <View>
            <Text style={styles.payLabel}>ගෙවිය යුතු හිඟ මුදල</Text>
            <Text style={styles.payAmount}>{money(s.owed)}</Text>
            {s.overdueDays > 0 && <Text style={styles.payLate}>දින {s.overdueDays}ක් ප්‍රමාදයි</Text>}
          </View>
          <View style={styles.payList}>
            {items.map((item) => (
              <View key={item.w.id} style={styles.payItem}>
                <Pressable style={styles.payCard} onPress={view} accessibilityRole="button" accessibilityLabel={`Open the job at ${item.w.garageName}`}>
                  <View style={styles.flex1}>
                    <Text style={styles.payGarage}>{item.w.garageName}</Text>
                    <Text style={styles.payJob}>
                      {item.w.title || item.w.subService || categoryInfo(item.w.categoryId).name}
                      {item.w.progress.closedAt ? ` · ${formatDate(item.w.progress.closedAt)}` : ''}
                    </Text>
                    {!one && <Text style={styles.payJob}>ඉතිරි {money(item.pay.balance)}</Text>}
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
                {!one && action(item)}
              </View>
            ))}
          </View>
          <View style={styles.steps}>
            <Text style={styles.payGarage}>නැවත විවෘත කරගන්න</Text>
            {['ගරාජයට මුදල ගෙවන්න', 'ගෙව්වා කියා app එකෙන් දන්වන්න', 'ගරාජය තහවුරු කළ විගස විවෘත වේ'].map((text, i) => (
              <View key={text} style={styles.step}>
                <View style={styles.stepNo}>
                  <Text style={styles.stepNoText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{text}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.stillOpen}>✓ SOS, OnChat, OnMart විවෘතයි</Text>
        </View>
      ) : (
        <Text style={styles.stepText}>✓ ඔබගේ ගෙවීම තහවුරු විය. දැන් නැවත වෙන් කළ හැකියි.</Text>
      )}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    pay: { gap: 24 },
    payLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    payAmount: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: Colors.textMain },
    payLate: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    payList: { gap: 16 },
    payItem: { gap: 8 },
    payCard: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, padding: 12, borderRadius: 16, ...softCard() },
    payGarage: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    payJob: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chevron: { fontSize: 20, lineHeight: 28, color: Colors.textMuted },
    steps: { gap: 8 },
    step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    stepNo: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.borderColor },
    stepNoText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    stepText: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    stillOpen: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.successText },
    payFooter: { gap: 4 },
    waiting: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    linkText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    page: { gap: 16 },
    verdict: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    dot: { width: 14, height: 14, borderRadius: 7 },
    status: { fontSize: 22, lineHeight: 32, fontFamily: FONTS.titleBold },
    meaning: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    owed: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? 'rgba(245, 158, 11, 0.12)' : '#fef7e0' },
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
    limit: { gap: 2, padding: 10, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(239, 68, 68, 0.1)' : '#fce8e6', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.4)' },
    limitTitle: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.errorText },
    limitText: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMain, lineHeight: 18 },
    banner: { marginHorizontal: 6, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? '#4a3200' : '#fef7e0', borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.5)' },
    // Inside the Home card, the search bar keeps its place (28px under the notice: the card's 8 gap + its own 20 top margin); the notice has the same 28px above it, so it sits in the middle of the space.
    bannerInline: { marginHorizontal: 4, marginBottom: 0, marginTop: 6 },
    lateWrap: { marginHorizontal: 6, marginBottom: 6 },
    lateBox: { borderRadius: 22, borderWidth: 1.5, backgroundColor: getThemeMode() === 'dark' ? '#4a1512' : '#fde8e8', borderColor: getThemeMode() === 'dark' ? 'rgba(239, 68, 68, 0.5)' : '#f5a3a3' },
    lateRing: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 22, borderWidth: 3, borderColor: '#ef4444' },
    lateRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 12 },
    lateIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#b91c1c' },
    lateIconText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: '#ffffff' },
    lateLines: { flex: 1, gap: 4 },
    // Sinhala has vowel signs above and below the line, so it needs about 1.7 times its size between lines.
    // The late-payment notice: the fact first (bold, dark red: about 7:1 on the pink), the action under it (regular). Leading about 1.7 times the size, for Sinhala's vowel signs.
    bannerTitle: { fontSize: 14.5, lineHeight: 25, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#fecaca' : '#991b1b' },
    bannerBody: { fontSize: 13.5, lineHeight: 23, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    bannerText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, lineHeight: 22 },
  })
);
