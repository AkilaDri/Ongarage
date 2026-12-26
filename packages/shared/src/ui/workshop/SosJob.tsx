// The page of a garage job that came from an SOS, drawn the same in the owner's and the garage's app
// (docs/garage-home-variations/sos-garage-job): a navy band, five steps, cards, and one main action at the foot.
import React from 'react';
import { Linking, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, getThemeMode, themedStyles } from '../../theme/colors';
import { FONTS } from '../../theme/fonts';
import { sosFeesTotal } from '../../marketplace/workshop';
import { sosFeeLines, SOS_FEES_LABEL } from '../../marketplace/billDocument';
import type { WorkshopProgress } from '../../types';
import { money } from '../../utils/format';
import { softCard, softFill } from '../Glass';
import { Icon } from '../Icons';
import { pageHeaderBlue } from '../PageHeader';

const BLUE = '#1c69d4';
const GREEN = '#15803d';
const STEPS = 5;

export const SosJobPage: React.FC<{
  title: string;
  subtitle: string;
  /** 0–4 is the step now; 5 = finished. */
  step: number;
  onClose: () => void;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  /** Sheets and toasts, drawn over the page. */
  overlay?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, step, onClose, right, footer, overlay, children }) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      {/* White clock and icons on the navy band. */}
      <StatusBar barStyle="light-content" />
      <View style={styles.page}>
        <View style={[styles.band, { backgroundColor: pageHeaderBlue().from, paddingTop: Math.max(24, insets.top) + 12 }]}>
          <Pressable style={styles.back} onPress={onClose} accessibilityRole="button" accessibilityLabel="Back">
            <Icon name="arrow-left" size={20} strokeWidth={2.2} color="#ffffff" />
          </Pressable>
          <View style={styles.flex1}>
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
            <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
          </View>
          {right}
        </View>
        <View style={styles.sheet}>
          <View style={styles.steps} accessible accessibilityLabel={`Step ${Math.min(step + 1, STEPS)} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={[styles.seg, i < step && styles.segDone, i === step && styles.segNow]} />
            ))}
          </View>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </View>
        {!!footer && <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>{footer}</View>}
      </View>
      {overlay}
    </Modal>
  );
};

export const JobCardBox: React.FC<{ title?: string; children?: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.card}>
    {!!title && <Text style={styles.cardTitle}>{title}</Text>}
    {children}
  </View>
);

export const JobText: React.FC<{ children: React.ReactNode; tone?: 'muted' | 'main' | 'warn' }> = ({ children, tone = 'muted' }) => (
  <Text style={[styles.text, tone === 'main' && { color: Colors.textMain }, tone === 'warn' && { color: Colors.warning }]}>{children}</Text>
);

export const JobBillRow: React.FC<{ label: string; value: number; total?: boolean; /** A total that is the first thing in its card. */ solo?: boolean }> = ({ label, value, total, solo }) => (
  <View style={[styles.row, total && !solo && styles.totalRow]}>
    <Text style={[styles.rowLabel, total && styles.totalLabel]}>{label}</Text>
    <Text style={total ? styles.total : styles.rowValue}>{money(value)}</Text>
  </View>
);

/** The fees agreed on the SOS: locked, neither side can change them here. */
export const SosFeeBox: React.FC<{ progress: WorkshopProgress; title?: string }> = ({ progress, title = 'SOS එකේදී එකඟ වූ ගාස්තු' }) => (
  <View style={styles.lock}>
    <Text style={styles.cardTitle}>🔒 {title}</Text>
    {sosFeeLines(progress).map((l) => (
      <JobBillRow key={l.name} label={l.name} value={l.amount} />
    ))}
  </View>
);

/** The whole bill in cards: the repair, the SOS fees, the total, and a tow already paid to someone else. */
export const SosBill: React.FC<{ progress: WorkshopProgress; bill: { labour: number; parts: number; total: number } }> = ({ progress, bill }) => {
  const tow = progress.sosFees?.paidTow;
  return (
    <>
      {bill.labour + bill.parts > 0 && (
        <JobCardBox title="අලුත්වැඩියාව">
          {bill.parts > 0 && <JobBillRow label="කොටස්" value={bill.parts} />}
          {bill.labour > 0 && <JobBillRow label="වැඩ ගාස්තුව" value={bill.labour} />}
        </JobCardBox>
      )}
      <JobCardBox title={SOS_FEES_LABEL}>
        {sosFeeLines(progress).map((l) => (
          <JobBillRow key={l.name} label={l.name} value={l.amount} />
        ))}
      </JobCardBox>
      <JobCardBox>
        <JobBillRow label="මුළු බිල" value={bill.total} total solo />
      </JobCardBox>
      {!!tow && (
        <JobCardBox title="✓ ටෝ සේවාවට ගෙවා ඇත">
          <JobBillRow label={tow.name} value={tow.fee} />
          <JobText>මේ මුදල බිලට එකතු කර නැත.</JobText>
        </JobCardBox>
      )}
    </>
  );
};

/** What the job comes to while it is being repaired, saying how much of it is the SOS fees. */
export const SosRunningTotal: React.FC<{ progress: WorkshopProgress; total: number }> = ({ progress, total }) => (
  <JobCardBox>
    <JobBillRow label="දැනට මුළු මුදල" value={total} total solo />
    <JobText>{`SOS ගාස්තු ඇතුළුව: ${money(sosFeesTotal(progress))}`}</JobText>
  </JobCardBox>
);

/** The repair and the SOS fees added up, before the bill is made. */
export const SosTotals: React.FC<{ progress: WorkshopProgress; repair: number; children?: React.ReactNode }> = ({ progress, repair, children }) => (
  <JobCardBox>
    <JobBillRow label="අලුත්වැඩියාව" value={repair} />
    <JobBillRow label={SOS_FEES_LABEL} value={sosFeesTotal(progress)} />
    <JobBillRow label="මුළු මුදල" value={repair + sosFeesTotal(progress)} total />
    {children}
  </JobCardBox>
);

/** One part or piece of work. With `onToggle` it is a tick box. */
export const JobLineRow: React.FC<{ name: string; sub: string; price: string; on?: boolean; onToggle?: () => void; disabled?: boolean; a11y?: string }> = ({ name, sub, price, on, onToggle, disabled, a11y }) => {
  const inner = (
    <>
      {on !== undefined && <View style={[styles.check, on && styles.checkOn]}>{on && <Text style={styles.checkMark}>✓</Text>}</View>}
      <View style={styles.flex1}>
        <Text style={styles.lineName}>{name}</Text>
        <Text style={styles.text}>{sub}</Text>
      </View>
      <Text style={styles.linePrice}>{price}</Text>
    </>
  );
  if (!onToggle) return <View style={styles.line}>{inner}</View>;
  return (
    <Pressable style={styles.line} onPress={onToggle} disabled={disabled} accessibilityRole="checkbox" accessibilityState={{ checked: !!on, disabled }} aria-checked={!!on} accessibilityLabel={a11y ?? `Agree to ${name}`}>
      {inner}
    </Pressable>
  );
};

export const JobHero: React.FC<{ icon: string; title: string; text?: string; tone?: 'good' | 'bad' | 'wait' }> = ({ icon, title, text, tone = 'good' }) => (
  <View style={styles.hero}>
    <View style={[styles.disc, tone === 'good' && { backgroundColor: GREEN }, tone === 'bad' && styles.discBad]}>
      <Text style={[styles.discIcon, tone === 'good' && { color: '#ffffff' }, tone === 'bad' && { color: Colors.errorText }]}>{icon}</Text>
    </View>
    <Text style={styles.heroTitle}>{title}</Text>
    {!!text && <Text style={[styles.text, styles.center]}>{text}</Text>}
  </View>
);

export const JobAmount: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <View style={styles.amountBox}>
    <Text style={styles.amountLabel}>{label}</Text>
    <Text style={styles.amount}>{money(value)}</Text>
  </View>
);

/** What is done, what is going on, what is left. `now` is the index of the current line. */
export const JobTimeline: React.FC<{ items: string[]; now: number }> = ({ items, now }) => (
  <View style={styles.timeline}>
    {items.map((t, i) => (
      <View key={t} style={styles.tlRow}>
        <View style={[styles.dot, i < now && styles.dotDone, i === now && styles.dotNow]} />
        <Text style={[styles.lineName, i > now && { color: Colors.textMuted }]}>{t}</Text>
      </View>
    ))}
  </View>
);

export const JobButton: React.FC<{ label: string; a11y: string; onPress: () => void; kind?: 'main' | 'soft' | 'link'; disabled?: boolean }> = ({ label, a11y, onPress, kind = 'main', disabled }) => (
  <Pressable
    style={({ pressed }) => [kind === 'link' ? styles.link : [styles.btn, kind === 'soft' ? styles.btnSoft : styles.btnMain], disabled && styles.btnOff, pressed && styles.pressed]}
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityState={{ disabled: !!disabled }}
    accessibilityLabel={a11y}
  >
    <Text style={[kind === 'link' ? styles.linkText : kind === 'soft' ? styles.btnSoftText : styles.btnMainText, disabled && { color: Colors.textMuted }]}>{label}</Text>
  </Pressable>
);

export const JobCallButton: React.FC<{ name: string; phone: string; a11y: string; onCall?: () => void }> = ({ name, phone, a11y, onCall }) => (
  <View style={styles.flex1}>
    <JobButton
      kind="soft"
      label={`📞 ${name} අමතන්න`}
      a11y={a11y}
      onPress={() => {
        Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() => undefined);
        onCall?.();
      }}
    />
  </View>
);

export const JobButtonRow: React.FC<{ children: React.ReactNode }> = ({ children }) => <View style={styles.buttonRow}>{children}</View>;

/** One answer to pick (the payment question). */
export const JobOption: React.FC<{ label: string; value?: string; on?: boolean; onPress: () => void; a11y: string }> = ({ label, value, on, onPress, a11y }) => (
  <Pressable style={[styles.option, on && styles.optionOn]} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} accessibilityLabel={a11y}>
    <Text style={[styles.optionText, on && { color: '#ffffff' }]}>{label}</Text>
    <Text style={[styles.optionText, on && { color: '#ffffff' }]}>{value ?? '›'}</Text>
  </Pressable>
);

/** The owner's words from the SOS. */
export const JobQuote: React.FC<{ text: string }> = ({ text }) => (
  <View style={styles.quote}>
    <Text style={[styles.text, { color: Colors.textMain }]}>“{text}”</Text>
  </View>
);

const dark = () => getThemeMode() === 'dark';

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1, minWidth: 0 },
      center: { textAlign: 'center' },
      page: { flex: 1, backgroundColor: Colors.bgBody },
      band: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 32 },
      back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.14)' },
      title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      subtitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.85)' },
      sheet: { flex: 1, marginTop: -16, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: Colors.bgBody, overflow: 'hidden' },
      steps: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingTop: 16 },
      seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: dark() ? '#374151' : '#d1d5db' },
      segDone: { backgroundColor: dark() ? '#2f5f9e' : '#9cc0ee' },
      segNow: { backgroundColor: BLUE },
      body: { padding: 16, gap: 12 },
      footer: { paddingHorizontal: 16, paddingTop: 12, gap: 4, backgroundColor: Colors.bgCard },
      card: { ...softCard(), borderRadius: 22, padding: 16, gap: 12 },
      cardTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
      rowLabel: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
      rowValue: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      totalRow: { borderTopWidth: 1, borderTopColor: dark() ? '#374151' : '#e5e7eb', paddingTop: 12 },
      totalLabel: { fontFamily: FONTS.bodyBold },
      total: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.successText },
      lock: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 4, backgroundColor: softFill() },
      line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
      lineName: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      linePrice: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      check: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: Colors.textMuted, alignItems: 'center', justifyContent: 'center' },
      checkOn: { backgroundColor: GREEN, borderColor: GREEN },
      checkMark: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      hero: { alignItems: 'center', gap: 8, padding: 16 },
      disc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: dark() ? 'rgba(141, 177, 255, 0.16)' : '#e3eefc' },
      discBad: { backgroundColor: dark() ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2' },
      discIcon: { fontSize: 24, lineHeight: 32, color: Colors.textMain },
      heroTitle: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain, textAlign: 'center' },
      amountBox: { alignItems: 'center', paddingVertical: 8 },
      amountLabel: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      amount: { fontSize: 32, lineHeight: 45, fontFamily: FONTS.titleBold, color: Colors.textMain },
      timeline: { gap: 12 },
      tlRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
      dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: dark() ? '#4b5563' : '#cbd5e1' },
      dotDone: { backgroundColor: GREEN, borderColor: GREEN },
      dotNow: { borderColor: BLUE, backgroundColor: dark() ? 'transparent' : '#e3eefc' },
      buttonRow: { flexDirection: 'row', gap: 8 },
      btn: { borderRadius: 32, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
      btnMain: { minHeight: 64, backgroundColor: BLUE },
      btnSoft: { minHeight: 52, backgroundColor: dark() ? 'rgba(141, 177, 255, 0.16)' : '#e3eefc' },
      btnOff: { backgroundColor: softFill() },
      pressed: { opacity: 0.75 },
      btnMainText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff', textAlign: 'center' },
      btnSoftText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: dark() ? '#8db1ff' : '#1c4f9e', textAlign: 'center' },
      link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
      linkText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: dark() ? '#8db1ff' : BLUE, textAlign: 'center' },
      option: { minHeight: 52, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: Colors.bgCard },
      optionOn: { backgroundColor: BLUE },
      optionText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      quote: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: softFill() },
    }),
  { exactType: true }
);
