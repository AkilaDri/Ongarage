import React, { useRef, useState } from 'react';
import { GestureResponderEvent, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS } from '@ongarage/shared';
import { MART_FOREST, MART_GREEN, MART_LIME } from '../martPalette';

/**
 * The owner app's request look (FlowHeader, BookingShell, FlowButton, FlowStepCard, StayToggle, FlowSummary, RangeSlider) with the values OnMart resolves to,
 * written in a plain StyleSheet.create so the shared shape pass leaves the radii and fonts alone.
 */
export const SOFT_GREEN = '#dff3c9';
const EDGE = '#f3f4f6';
const SHADOW = { shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 22, elevation: 6 } as const;

export const FlowHeader: React.FC<{ title: string; icon: string; steps: readonly string[]; step: number; onBack?: () => void; onClose: () => void }> = ({ title, icon, steps, step, onBack, onClose }) => (
  <View style={s.header}>
    <View style={s.topRow}>
      {!!onBack && (
        <Pressable style={s.roundBtn} onPress={onBack} accessibilityRole="button" accessibilityLabel="Previous step">
          <Text style={s.backText}>‹</Text>
        </Pressable>
      )}
      <View style={s.pill}>
        <View style={s.pillIcon}>
          <Text style={s.pillEmoji}>{icon}</Text>
        </View>
        <View style={s.flex1}>
          <Text style={s.pillTitle} numberOfLines={1}>{title}</Text>
          <View style={s.pillRow}>
            <Text style={s.pillCount}>{`${step + 1}/${steps.length}`}</Text>
            <Text style={s.pillSub} numberOfLines={1}>{steps[step]}</Text>
          </View>
        </View>
        <Pressable style={s.closeBtn} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
          <Text style={s.closeText}>✕</Text>
        </Pressable>
      </View>
    </View>
  </View>
);

export const Progress: React.FC<{ steps: readonly string[]; step: number; onStep: (i: number) => void }> = ({ steps, step, onStep }) => (
  <View style={s.progressWrap}>
    <View style={s.progressRow} accessibilityLabel={`Step ${step + 1} of ${steps.length}`}>
      {steps.map((name, i) => (
        <Pressable key={name} style={s.progressSeg} disabled={i >= step} onPress={() => onStep(i)} accessibilityLabel={`Go to ${name}`}>
          <View style={[s.progressBar, i <= step && s.progressBarOn]} />
        </Pressable>
      ))}
    </View>
  </View>
);

export const FlowButton: React.FC<{ label: string; detail?: string; variant?: 'primary' | 'ghost'; disabled?: boolean; onPress: () => void; a11y?: string }> = ({ label, detail, variant = 'primary', disabled, onPress, a11y }) => {
  const tone = [s.btnText, variant === 'ghost' && s.btnTextGhost, disabled && s.btnTextOff];
  const fit = detail ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.8 } : { numberOfLines: 2 };
  return (
    <Pressable style={[s.btn, !!detail && s.btnStacked, variant === 'ghost' && s.btnGhost, disabled && s.btnOff]} disabled={disabled} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? (detail ? `${label} · ${detail}` : label)}>
      <Text style={tone} {...fit}>{label}</Text>
      {!!detail && <Text style={[tone, s.btnDetail]} {...fit}>{detail}</Text>}
    </Pressable>
  );
};

export const StepCard: React.FC<{ title: string; done: boolean; hint?: string; optional?: boolean; number?: number; active?: boolean; children: React.ReactNode }> = ({ title, done, hint, optional, number, active, children }) => (
  <View style={[s.card, active && s.cardActive]}>
    <View style={s.cardHead}>
      {number !== undefined ? (
        <View style={[s.badge, { backgroundColor: Colors.primary }]}>
          <Text style={s.badgeText}>{number}</Text>
        </View>
      ) : (
        done && (
          <View style={s.badge}>
            <Text style={[s.badgeText, { fontSize: 18 }]}>✓</Text>
          </View>
        )
      )}
      <View style={s.flex1}>
        <View style={s.titleRow}>
          <Text style={[s.cardTitle, s.flex1]}>{title}</Text>
          {!optional && !done && (
            <View style={s.required} accessibilityLabel="Required">
              <Text style={s.requiredText}>* අත්‍යවශ්‍යයි</Text>
            </View>
          )}
        </View>
        {!!hint && <Text style={s.cardSub}>{hint}</Text>}
      </View>
    </View>
    {children}
  </View>
);

export const Toggle: React.FC<{ value: boolean; options: { stays: boolean; label: string; about: string; a11y: string }[]; onChange: (v: boolean) => void }> = ({ value, options, onChange }) => (
  <View style={s.toggleWrap}>
    <View style={s.track} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = value === o.stays;
        return (
          <Pressable key={o.a11y} style={[s.togglePill, on && s.togglePillOn]} onPress={() => !on && onChange(o.stays)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={o.a11y}>
            <Text style={[s.toggleText, on && s.toggleTextOn]} numberOfLines={2}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
    <Text style={s.toggleHint}>{options.find((o) => o.stays === value)?.about}</Text>
  </View>
);

type Item = { text: string; sub?: string };
export type SummaryRow = { label: string; value?: string; items?: Item[]; onEdit?: () => void };
export const Summary: React.FC<{ title: string; rows: SummaryRow[]; children?: React.ReactNode }> = ({ title, rows, children }) => (
  <View style={s.sumCard} accessibilityLabel="Summary">
    <Text style={s.sumTitle}>{title}</Text>
    {rows.map((r, i) => (
      <View key={r.label} style={[s.sumLine, i < rows.length - 1 && s.sumRule]}>
        <View style={s.labelRow}>
          <Text style={[s.sumLabel, s.flex1]}>{r.label}</Text>
          {!!r.onEdit && (
            <Pressable onPress={r.onEdit} hitSlop={6} style={s.editHit} accessibilityRole="button" accessibilityLabel={`Change ${r.label}`}>
              <Text style={s.editPill}>වෙනස් කරන්න</Text>
            </Pressable>
          )}
        </View>
        {r.items ? (
          r.items.map((it, k) => (
            <View key={`${it.text}-${k}`} style={{ gap: 3 }}>
              <Text style={s.sumValue} numberOfLines={2}>{it.text}</Text>
              {!!it.sub && <Text style={s.itemSub}>{it.sub}</Text>}
            </View>
          ))
        ) : (
          <Text style={s.sumValue}>{r.value}</Text>
        )}
      </View>
    ))}
    {!!children && <View style={s.extra}>{children}</View>}
  </View>
);

export type RangeStop = { key: string; label: string; count?: string };
const THUMB = 28;
export const RangeSlider: React.FC<{ stops: RangeStop[]; index: number; onChange: (index: number) => void }> = ({ stops, index, onChange }) => {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const indexRef = useRef(index);
  indexRef.current = index;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const n = stops.length;
  const pick = (e: GestureResponderEvent) => {
    const cell = widthRef.current / n;
    if (!cell) return;
    const i = Math.min(n - 1, Math.max(0, Math.floor(e.nativeEvent.locationX / cell)));
    if (i !== indexRef.current) onChangeRef.current(i);
  };
  const responder = useRef(PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false, onPanResponderGrant: pick, onPanResponderMove: pick })).current;
  const cell = width / n;
  const x = (i: number) => (i + 0.5) * cell;
  return (
    <View
      style={{ paddingTop: 4 }}
      onLayout={(e) => {
        widthRef.current = e.nativeEvent.layout.width;
        setWidth(e.nativeEvent.layout.width);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Search range"
      accessibilityValue={{ text: [stops[index].label, stops[index].count].filter(Boolean).join(' · ') }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.min(n - 1, Math.max(0, index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
      {...responder.panHandlers}
    >
      <View style={s.trackBox} pointerEvents="none">
        <View style={[s.rTrack, { left: x(0), width: x(n - 1) - x(0) }]} />
        <View style={[s.rFill, { left: x(0), width: x(index) - x(0) }]} />
        {stops.map((st, i) => (
          <View key={st.key} style={[s.dot, { left: x(i) - 5 }, i <= index && { backgroundColor: MART_GREEN }]} />
        ))}
        <View style={[s.thumb, { left: x(index) - THUMB / 2 }]} />
      </View>
      <View style={{ flexDirection: 'row' }} pointerEvents="none">
        {stops.map((st, i) => (
          <View key={st.key} style={s.rCell}>
            <Text style={[s.rLabel, i === index && s.rLabelOn]} numberOfLines={1}>{st.label}</Text>
            {!!st.count && <Text style={s.rCount} numberOfLines={1}>{st.count}</Text>}
          </View>
        ))}
      </View>
    </View>
  );
};

export const s = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flex: 1, backgroundColor: Colors.bgBody },
  sheet: { flex: 1, marginTop: -24, backgroundColor: Colors.bgBody, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', shadowColor: '#3c4043', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.14, shadowRadius: 8, elevation: 8 },
  body: { paddingHorizontal: 8, paddingTop: 18, gap: 12, paddingBottom: 32 },
  footer: { paddingHorizontal: 8, paddingBottom: 12, paddingTop: 10, backgroundColor: Colors.bgCard, borderTopWidth: 1, borderTopColor: '#dadce0', shadowColor: '#3c4043', shadowOffset: { width: 0, height: -1 }, shadowOpacity: 0.12, shadowRadius: 3, elevation: 4 },
  // header
  header: { flexDirection: 'column', alignItems: 'stretch', gap: 10, paddingHorizontal: 16, paddingVertical: 9, overflow: 'hidden', paddingTop: 12, paddingBottom: 68, backgroundColor: MART_FOREST },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roundBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.bgCard, justifyContent: 'center', alignItems: 'center' },
  closeBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  closeText: { fontSize: 15, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingLeft: 6, paddingRight: 4, borderRadius: 26, backgroundColor: Colors.bgCard },
  backText: { fontSize: 26, lineHeight: 30, marginTop: -3, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  pillIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: SOFT_GREEN, justifyContent: 'center', alignItems: 'center' },
  pillEmoji: { fontSize: 18 },
  pillTitle: { fontSize: 13.5, fontFamily: FONTS.titleBold, color: Colors.textMain },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  pillCount: { fontSize: 10.5, fontFamily: FONTS.bodyBold, color: MART_FOREST, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8, overflow: 'hidden', backgroundColor: SOFT_GREEN },
  pillSub: { flexShrink: 1, fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
  // progress
  progressWrap: { gap: 6, paddingHorizontal: 8, marginTop: 14, marginBottom: 8 },
  progressRow: { flexDirection: 'row', gap: 6 },
  progressSeg: { flex: 1, paddingVertical: 6 },
  progressBar: { height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder },
  progressBarOn: { backgroundColor: MART_GREEN },
  // button
  btn: { minHeight: 44, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 10, borderRadius: 22, borderWidth: 1.5, borderColor: MART_LIME, backgroundColor: SOFT_GREEN },
  btnStacked: { flexDirection: 'column', gap: 1, paddingVertical: 8, paddingHorizontal: 14 },
  btnGhost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  btnOff: { backgroundColor: '#e5e7eb', borderColor: '#e5e7eb' },
  btnText: { flexShrink: 1, textAlign: 'center', lineHeight: 20, fontSize: 14, fontFamily: FONTS.bodySemiBold, color: MART_FOREST },
  btnTextGhost: { color: Colors.textMuted },
  btnTextOff: { color: '#6b7280' },
  btnDetail: { alignSelf: 'stretch', fontSize: 15, lineHeight: 21, fontFamily: FONTS.titleBold },
  // step card
  card: { borderRadius: 26, borderWidth: 1, borderColor: EDGE, backgroundColor: '#ffffff', ...SHADOW, paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  cardActive: { borderWidth: 2, borderColor: MART_GREEN },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_GREEN },
  badgeText: { fontSize: 17, fontFamily: FONTS.titleBold, color: '#ffffff' },
  cardTitle: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  required: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
  requiredText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
  cardSub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
  // toggle
  toggleWrap: { gap: 6 },
  track: { flexDirection: 'row', padding: 3, borderRadius: 26, borderWidth: 1, borderColor: '#dbe3ef', backgroundColor: Colors.bgCard },
  togglePill: { marginHorizontal: 2, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: 22, borderWidth: 1.5, borderColor: 'transparent' },
  togglePillOn: { backgroundColor: MART_GREEN, borderColor: MART_LIME },
  toggleText: { fontSize: 13.5, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, textAlign: 'center' },
  toggleTextOn: { color: '#ffffff' },
  toggleHint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
  // summary
  sumCard: { paddingHorizontal: 22, paddingVertical: 20, borderRadius: 26, borderWidth: 1, borderColor: EDGE, backgroundColor: '#ffffff', ...SHADOW },
  sumTitle: { fontSize: 15, fontFamily: FONTS.titleBold, color: MART_FOREST, paddingBottom: 6 },
  sumLine: { paddingVertical: 22, gap: 10 },
  sumRule: { borderBottomWidth: 1, borderBottomColor: '#eef2f8' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sumLabel: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
  editHit: { minHeight: 44, justifyContent: 'center' },
  editPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, overflow: 'hidden', backgroundColor: '#e3f3d3', fontSize: 13, fontFamily: FONTS.bodySemiBold, color: MART_GREEN },
  sumValue: { fontSize: 14.5, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  itemSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
  extra: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#eef2f8' },
  // range
  trackBox: { height: 44, justifyContent: 'center' },
  rTrack: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: Colors.subtleBorder },
  rFill: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: MART_GREEN },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.subtleBorder },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: MART_GREEN, borderWidth: 3, borderColor: '#ffffff', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  rCell: { flex: 1, alignItems: 'center', gap: 2, paddingBottom: 4 },
  rLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  rLabelOn: { color: MART_GREEN, fontFamily: FONTS.bodyBold },
  rCount: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  // fields and chips (the request form's own)
  eyebrow: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#475569' },
  help: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
  strong: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  link: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: MART_FOREST },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 48, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 14, fontFamily: FONTS.bodyRegular },
  note: { minHeight: 96, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: EDGE, color: Colors.textMain, fontSize: 14, fontFamily: FONTS.bodyRegular, textAlignVertical: 'top' },
  onText: { color: '#ffffff' },
  linkHit: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'flex-start' },
  qtyBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  qtySign: { fontSize: 20, color: Colors.textMain },
  qty: { minWidth: 24, textAlign: 'center', fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
  choice: { width: '48.5%', flexGrow: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: Colors.bgCard },
  choiceOn: { borderColor: MART_FOREST, backgroundColor: MART_FOREST },
  choiceText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
  quick: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: Colors.bgCard },
  quickOn: { backgroundColor: MART_FOREST, borderColor: MART_FOREST },
  quickText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  fold: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: '#eef8e3' },
  foldTick: { fontSize: 15, fontFamily: FONTS.titleBold, color: MART_GREEN },
  error: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
  // vehicle card
  vLabel: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, letterSpacing: 0.4 },
  vTitle: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
  vBtn: { height: 44, minWidth: 96, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: 1.5, borderColor: MART_LIME, backgroundColor: SOFT_GREEN },
  vBtnText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: MART_FOREST },
  vCard: { borderRadius: 26, borderWidth: 1, borderColor: EDGE, backgroundColor: '#ffffff', ...SHADOW, paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  vPick: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#eef8e3' },
  // category grid
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  gItem: { width: '25%', alignItems: 'center', gap: 6 },
  gBox: { width: '86%', height: 68, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent', backgroundColor: 'rgba(143, 155, 176, 0.14)' },
  gBoxOn: { borderColor: MART_GREEN },
  gArt: { width: 52, height: 52 },
  gTick: { position: 'absolute', top: -8, right: -8, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_GREEN },
  gTickText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  gLabel: { alignSelf: 'stretch', paddingHorizontal: 2, fontSize: 11.5, lineHeight: 18, textAlign: 'center', fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  gLabelOn: { color: MART_GREEN },
  gMore: { fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.textMain },
});
