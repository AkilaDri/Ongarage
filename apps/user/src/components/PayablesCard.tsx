import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { categoryInfo, Colors, FONTS, getThemeMode, MAX_PROMISE_DAYS, payStanding, paymentDue, promiseAt, PROMISE_PRESETS, softCard, themedStyles } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../context/WorkshopContext';
import { hideLatePayments, usePayStanding } from '../context/PayStanding';
import { useChat } from '../context/chatApi';
import { useNotice } from '../context/NoticeContext';
import { useProfile } from '../context/ProfileContext';
import { useVehicles } from '../context/VehiclesContext';
import { formatDate, money } from '../utils/format';
import { printJobBill } from '../utils/jobBill';
import { openBookingFor } from '../utils/bookingBridge';
import { FlowButton } from './FlowButton';
import { DisputeSheet } from './workshop/PaymentStatus';

type Tone = 'late' | 'warn' | 'wait' | 'only';

/** The same "!" as Home's late banner, so the owner knows this is that problem. Here they have already come to deal with it, so it beats three times and rests. */
const BeatingMark: React.FC = () => {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let run: Animated.CompositeAnimation | undefined;
    let gone = false;
    const to = (toValue: number) => Animated.timing(scale, { toValue, duration: 300, useNativeDriver: Platform.OS !== 'web' });
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (still || gone) return;
      run = Animated.sequence([Animated.delay(400), Animated.loop(Animated.sequence([to(1.2), to(1)]), { iterations: 3 })]);
      run.start();
    });
    return () => {
      gone = true;
      run?.stop();
    };
  }, [scale]);
  return (
    <Animated.View style={[styles.mark, { transform: [{ scale }] }]}>
      <Text style={styles.markText}>!</Text>
    </Animated.View>
  );
};

/**
 * What the owner still has to pay garages for closed jobs. In order: how late and what that stops, the amount (once), to whom and for what (with the bill, to
 * check it), then one action. Talking to the garage and naming a new day are links under it; a new day never lifts the limit on new bookings.
 */
export const PayablesCard: React.FC = () => {
  const { workshops } = useWorkshops();
  const standing = usePayStanding();
  const owed = Object.values(workshops)
    .filter((w) => (w.progress.payment?.balance ?? 0) > 0 && !w.progress.cancelled)
    // Overdue balances are left off on the dev server (context/PayStanding.ts); ones not yet due still show.
    .filter((w) => !(hideLatePayments && paymentDue(w.progress.payment) === 'overdue'))
    .sort((a, b) => (a.progress.payment!.promisedAt ?? 0) - (b.progress.payment!.promisedAt ?? 0));
  if (!owed.length) return null;
  const total = owed.reduce((s, w) => s + w.progress.payment!.balance, 0);
  const days = payStanding(owed.map((w) => w.progress.payment)).overdueDays;
  const waiting = owed.every((w) => w.progress.payment!.claim?.status === 'pending');
  const asked = owed.find((w) => w.progress.payment!.newDate === 'pending');
  const agreed = standing.only ? owed.find((w) => w.garageName === standing.only && w.progress.payment!.acceptedUntil) : undefined;
  const tone: Tone | undefined = waiting || asked ? 'wait' : agreed ? 'only' : standing.limited ? 'late' : days > 0 ? 'warn' : undefined;
  const title = waiting
    ? 'ගරාජයේ තහවුරු කිරීම බලාපොරොත්තුවෙන්'
    : asked
      ? `${asked.garageName} ගේ පිළිතුර බලාපොරොත්තුවෙන්`
      : agreed
        ? `${agreed.garageName} ${formatDate(agreed.progress.payment!.acceptedUntil!)} දක්වා එකඟයි`
        : days > 0 ? `ගෙවීම දින ${days}ක් ප්‍රමාදයි` : undefined;

  return (
    <View style={styles.card} accessibilityLabel="Payments owed">
      {!!tone && (
        <View style={[styles.strip, tone === 'late' ? styles.stripLate : tone === 'warn' || tone === 'only' ? styles.stripWarn : styles.stripWait]}>
          {tone === 'wait' ? <Text style={styles.stripTitle}>🧾</Text> : tone === 'only' ? <Text style={styles.stripTitle}>🤝</Text> : <BeatingMark />}
          <View style={styles.flex1}>
            <Text style={[styles.stripTitle, tone === 'late' && styles.red]}>{title}</Text>
            {standing.limited && <Text style={styles.stripText}>{tone === 'only' ? 'දැන් වෙන් කළ හැක්කේ මෙම ගරාජයෙන් පමණි' : 'නව වෙන් කිරීම් නවතා ඇත'}</Text>}
          </View>
        </View>
      )}
      <View style={styles.body}>
        {owed.length > 1 && (
          <View style={styles.rowBetween}>
            <Text style={[styles.garage, styles.flex1]}>මුළු හිඟ මුදල</Text>
            <Text style={styles.amount}>{money(total)}</Text>
          </View>
        )}
        {owed.map((w, i) => (
          <Balance key={w.id} workshop={w} only={owed.length === 1} first={i === 0} bookable={standing.only === w.garageName} />
        ))}
      </View>
    </View>
  );
};

/** One garage's balance: the job, the bill behind the figure, and what to do about it now. */
const Balance: React.FC<{ workshop: OwnerWorkshop; only: boolean; first: boolean; /** The garage agreed to wait: booking it again is the main thing to do. */ bookable: boolean }> = ({ workshop: w, only, first, bookable }) => {
  const { confirmPayment, claimPayment, reschedulePayment } = useWorkshops();
  const { open } = useChat();
  const { notify } = useNotice();
  const { fullName } = useProfile();
  const { findVehicle } = useVehicles();
  const [disputing, setDisputing] = useState(false);
  const [dating, setDating] = useState(false);
  const [ownDays, setOwnDays] = useState<number | null>(null);
  const pay = w.progress.payment!;
  const late = payStanding([pay]).overdueDays > 0;
  const movedTo = pay.firstPromisedAt && paymentDue(pay) === 'upcoming' ? pay.promisedAt : undefined;
  const pick = (at: number) => {
    reschedulePayment(w.id, at);
    setDating(false);
    setOwnDays(null);
  };

  return (
    <View style={[styles.balance, !first && styles.divided]} accessibilityLabel="Payment balance">
      <View>
        <View style={styles.rowBetween}>
          <Text style={[styles.garage, styles.flex1]}>{w.garageName}</Text>
          <Text style={only ? styles.amount : styles.garage}>{money(pay.balance)}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={[styles.muted, styles.flex1]}>
            {w.title || w.subService || categoryInfo(w.categoryId).name}
            {w.progress.closedAt ? ` · ${formatDate(w.progress.closedAt)}` : ''}
          </Text>
          {!!w.progress.handover && (
            <Pressable style={styles.billLink} onPress={() => printJobBill(w, fullName, w.vehicleId ? findVehicle(w.vehicleId) : undefined, (why) => notify({ icon: '⚠️', title: 'PDF එක විවෘත කළ නොහැකි විය', body: why, tone: 'danger' }))} accessibilityRole="button" accessibilityLabel="Print the bill">
              <Text style={styles.link}>බිල ›</Text>
            </Pressable>
          )}
        </View>
        {!late && !movedTo && !!pay.promisedAt && <Text style={styles.muted}>ගෙවිය යුතු දිනය {formatDate(pay.promisedAt)}</Text>}
        {!!movedTo && <Text style={styles.muted}>ඔබ දැන්වූ දිනය: {formatDate(movedTo)}</Text>}
      </View>

      {pay.confirm === 'pending' ? (
        <View style={styles.row}>
          <View style={styles.flex1}>
            <FlowButton label="එකඟයි" icon="✓" variant="success" onPress={() => confirmPayment(w.id, true)} />
          </View>
          <View style={styles.flex1}>
            <FlowButton label="එකඟ නොවේ" icon="⚠️" variant="ghost" onPress={() => setDisputing(true)} />
          </View>
        </View>
      ) : pay.confirm === 'disputed' ? (
        <Text style={styles.note}>⚠️ ඔබ එකඟ නොවන බව ගරාජයට දැනුම් දුන්නා.</Text>
      ) : pay.claim?.status === 'pending' ? (
        <Text style={styles.note}>🧾 ගෙවූ බව දැනුම් දුන්නා. {w.garageName} තහවුරු කරයි.</Text>
      ) : (
        <View style={styles.actions}>
          {bookable && !!w.garageId && <FlowButton label="මෙම ගරාජය වෙන් කරන්න" onPress={() => openBookingFor(w.garageId!, w.categoryId)} />}
          {pay.claim?.status === 'denied' && <Text style={styles.note}>✖ ගෙවීම ලැබී නැති බව {w.garageName} කියයි.</Text>}
          <FlowButton label="ගෙව්වා කියා දන්වන්න" variant={bookable ? 'ghost' : 'primary'} onPress={() => claimPayment(w.id)} />
        </View>
      )}

      <View style={styles.links}>
        <Pressable style={styles.linkTap} onPress={() => open({ id: w.id, title: w.garageName, subtitle: w.title })} accessibilityRole="button" accessibilityLabel="Talk to the garage">
          <Text style={styles.link}>ගරාජයට කතා කරන්න</Text>
        </Pressable>
        {pay.confirm === 'confirmed' && pay.claim?.status !== 'pending' && pay.newDate !== 'pending' && !pay.acceptedUntil && (late || !!pay.missedAt) && (
          <Pressable style={styles.linkTap} onPress={() => setDating((v) => !v)} accessibilityRole="button" accessibilityLabel="Name a new day">
            <Text style={styles.link}>නව දිනයක් දන්වන්න</Text>
          </Pressable>
        )}
      </View>

      {dating && (
        <View style={styles.dates}>
          <Text style={styles.note}>ගරාජය එකඟ වුවහොත් එදින දක්වා එම ගරාජයෙන් පමණක් වෙන් කළ හැකියි.</Text>
          <View style={styles.chips}>
            {PROMISE_PRESETS.map((p) => (
              <Pressable key={p.id} style={styles.chip} onPress={() => pick(promiseAt(p.days))} accessibilityLabel={`Pay ${p.label}`}>
                <Text style={styles.chipText}>{p.label}</Text>
              </Pressable>
            ))}
            <Pressable style={styles.chip} onPress={() => setOwnDays((d) => (d === null ? 5 : null))} accessibilityLabel="Pick my own day">
              <Text style={styles.chipText}>🗓️ වෙනත් දිනයක්</Text>
            </Pressable>
          </View>
          {ownDays !== null && (
            <View style={styles.dates} accessibilityLabel="Custom payment day">
              <View style={styles.stepper}>
                <Pressable style={styles.stepBtn} onPress={() => setOwnDays(Math.max(1, ownDays - 1))} accessibilityLabel="Earlier day"><Text style={styles.chipText}>−</Text></Pressable>
                <Text style={[styles.garage, styles.center]}>{formatDate(promiseAt(ownDays))}</Text>
                <Pressable style={styles.stepBtn} onPress={() => setOwnDays(Math.min(MAX_PROMISE_DAYS, ownDays + 1))} accessibilityLabel="Later day"><Text style={styles.chipText}>＋</Text></Pressable>
              </View>
              <FlowButton label={`${formatDate(promiseAt(ownDays))} ට ගෙවන්නම්`} onPress={() => pick(promiseAt(ownDays))} />
            </View>
          )}
        </View>
      )}
      <DisputeSheet workshop={disputing ? w : null} onClose={() => setDisputing(false)} />
    </View>
  );
};

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    card: { borderRadius: 16, ...softCard() },
    strip: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
    stripLate: { backgroundColor: dark ? 'rgba(239, 68, 68, 0.16)' : '#fce8e6' },
    stripWarn: { backgroundColor: dark ? 'rgba(245, 158, 11, 0.16)' : '#fef7e0' },
    stripWait: { backgroundColor: dark ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    stripTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    stripText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    red: { color: Colors.errorText },
    body: { padding: 16, gap: 16 },
    mark: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#b91c1c' },
    markText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: '#ffffff' },
    rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    amount: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
    balance: { gap: 8 },
    actions: { gap: 8 },
    divided: { borderTopWidth: 1, borderTopColor: Colors.borderColor, paddingTop: 16 },
    garage: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    muted: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    billLink: { minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
    note: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    row: { flexDirection: 'row', gap: 8 },
    flex1: { flex: 1 },
    center: { flex: 1, textAlign: 'center' },
    links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24 },
    linkTap: { minHeight: 44, justifyContent: 'center' },
    link: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    dates: { gap: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard },
  });
});
