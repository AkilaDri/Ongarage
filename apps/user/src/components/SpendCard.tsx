import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { martSwap } from '../utils/martInk';
import { Colors, FONTS, Gradient, money, themedStyles } from '@ongarage/shared';

const spendGradient = () => [
  { offset: '0', color: martSwap('#dde9fc') },
  { offset: '0.55', color: martSwap('#cfe2ff') },
  { offset: '1', color: martSwap('#bcd5fd') },
];

export type SpendRow = { label: string; count: number; amount: number; color: string };

// The donut: small and thin, so it supports the total instead of competing with it; the box has room for the focused slice to swell.
const R = 36;
const RING = 12;
const BOX = 2 * R + RING + 4;
const AROUND = 2 * Math.PI * R;
const OWED_COLOR = '#f59e0b';
// Seconds: the entrance, then one tour that lights each slice in turn.
const INTRO = 2.4;
const STEP = 1.1;

const ease = (u: number, from: number, to: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, (u - from) / (to - from))), 3);

type Props = {
  total: number;
  rows: SpendRow[];
  /** At the right of the caption (OnMart: which vehicle). */
  control?: React.ReactNode;
  /** Of the total, what is not paid yet. It comes out of the first row's slice and gets an amber one. */
  owed?: number;
  /** What the line under the total counts. */
  unit?: string;
  /** Drawn finished, without the entrance or the tour: a late payment is on the screen and only that may move. */
  still?: boolean;
};

/**
 * The total spent, first and largest, with a small donut beside it and its parts as one line each: at the head of Activity's completed list and of
 * OnMart's bought orders. It draws itself in, lights each slice once, then rests; tapping a slice or its line lights that pair.
 */
export const SpendCard: React.FC<Props> = ({ total, rows, control, owed, unit = 'සේවා', still: quiet }) => {
  const [time, setU] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const touched = useRef(false);

  const due = owed ?? 0;
  const OWED = rows.length;
  const slices = [...rows.map((r, i) => ({ i, value: Math.max(0, r.amount - (i === 0 ? due : 0)), color: r.color })), { i: OWED, value: due, color: OWED_COLOR }].filter((s) => s.value > 0);
  const end = INTRO + slices.length * STEP;
  const u = quiet ? end : time;

  useEffect(() => {
    let frame = 0;
    let began: number | null = null;
    let gone = false;
    touched.current = false;
    setPicked(null);
    if (quiet) return;
    setU(0);
    const tick = (now: number) => {
      began ??= now;
      const at = (now - began) / 1000;
      setU(Math.min(at, end));
      if (at < end) frame = requestAnimationFrame(tick);
    };
    // An owner who asked the phone for less motion gets the finished card.
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (gone) return;
      if (still) setU(end);
      else frame = requestAnimationFrame(tick);
    });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [total, due, quiet]); // eslint-disable-line react-hooks/exhaustive-deps

  const touring = !touched.current && u > INTRO && u < end ? slices[Math.floor((u - INTRO) / STEP)]?.i ?? null : null;
  const focus = picked ?? touring;
  const pick = (i: number | null) => {
    touched.current = true;
    setPicked((p) => (p === i ? null : i));
  };

  const whole = slices.reduce((s, x) => s + x.value, 0);
  const gap = slices.length > 1 ? 3 : 0;
  let off = 0;
  const arcs = slices.map((s) => {
    const len = (s.value / whole) * AROUND;
    const arc = { ...s, off, len: Math.max(0, len - gap) };
    off += len;
    return arc;
  });

  // Which slice was tapped, from the angle of the finger (clockwise from the top).
  const tapDonut = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX - BOX / 2;
    const y = e.nativeEvent.locationY - BOX / 2;
    const from = Math.hypot(x, y);
    if (from < R - RING || from > R + RING) return pick(null);
    const at = (((Math.atan2(x, -y) / (2 * Math.PI)) + 1) % 1) * AROUND;
    pick(arcs.find((a) => at >= a.off && at <= a.off + a.len)?.i ?? null);
  };

  const count = ease(u, 0.1, 1.4);
  const jobs = rows.reduce((s, r) => s + r.count, 0);
  // Still to pay is part of the first row's money, so its line says "of which". It is the only thing the owner may need to act on.
  const owedIn = ease(u, 0.7 + OWED * 0.2, 1.3 + OWED * 0.2);
  // Largest first; a part with nothing in it drops to the bottom, faded.
  const ordered = rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.amount - a.amount);

  const line = (i: number, label: string, amount: number, color: string, quiet?: string, extra?: object, a11y?: string) => {
    const k = ease(u, 0.7 + i * 0.2, 1.3 + i * 0.2);
    const dim = focus !== null && focus !== i ? 0.3 : amount > 0 ? 1 : 0.5;
    return (
      <Pressable
        key={label}
        style={[styles.line, focus === i && styles.lineOn, { opacity: k * dim, transform: [{ translateX: (1 - k) * 16 }] }]}
        onPress={() => pick(i)}
        accessibilityRole="button"
        accessibilityLabel={a11y ?? `${label} ${money(amount)}`}
      >
        <View style={[styles.spendDot, { backgroundColor: color }]} />
        <Text style={styles.spendLabel} numberOfLines={1}>
          {label}
          {!!quiet && <Text style={styles.spendCount}>  {quiet}</Text>}
        </Text>
        <Text style={[styles.spendAmount, extra]} numberOfLines={1}>
          {money(Math.round(amount * k))}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.spendCard} accessibilityLabel="Total spending detail">
      <Gradient stops={spendGradient()} />
      <View style={styles.spendGlow} pointerEvents="none" />
      {!!control && (
        <View style={styles.control}>{control}</View>
      )}
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.spendCaption}>මුළු වියදම</Text>
          <Text style={styles.spendTotal} numberOfLines={1} adjustsFontSizeToFit>
            {money(Math.round(total * count))}
          </Text>
          <Text style={styles.spendSub}>
            {unit} {Math.round(jobs * count)}
          </Text>
        </View>
        <Pressable style={styles.donut} onPress={tapDonut} accessibilityLabel="Spending chart">
          <Svg width={BOX} height={BOX} pointerEvents="none">
            <Circle cx={BOX / 2} cy={BOX / 2} r={R} fill="none" stroke="rgba(15, 23, 42, 0.1)" strokeWidth={RING} />
            {arcs.map((a, k) => (
              <Circle
                key={a.i}
                cx={BOX / 2}
                cy={BOX / 2}
                r={R}
                fill="none"
                stroke={a.color}
                strokeWidth={focus === a.i ? RING + 4 : RING}
                opacity={focus === null || focus === a.i ? 1 : 0.3}
                strokeDasharray={`${a.len * ease(u, 0.2 + k * 0.3, 0.9 + k * 0.3)} ${AROUND}`}
                strokeDashoffset={-a.off}
                transform={`rotate(-90 ${BOX / 2} ${BOX / 2})`}
              />
            ))}
          </Svg>
        </Pressable>
      </View>
      <View style={styles.rule} />
      {ordered.map((r) => line(r.i, r.label, r.amount, r.color, r.count > 0 ? `${r.count}` : undefined))}
      {owed !== undefined && total > 0 && (
        <>
          <View style={styles.rule} />
          {due > 0 ? (
            line(OWED, 'ඉන් ගෙවිය යුතු', due, OWED_COLOR, undefined, styles.owedAmount)
          ) : (
            <Text style={[styles.paid, { opacity: owedIn }]}>✓ සියල්ල ගෙවා ඇත</Text>
          )}
        </>
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    spendCard: { padding: 16, borderRadius: 26, borderWidth: 1.5, borderColor: martSwap('#fcd535'), overflow: 'hidden', backgroundColor: martSwap('#cfe2ff'), shadowColor: martSwap('#93c5fd'), shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 3 },
    spendGlow: { position: 'absolute', top: -60, right: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255, 255, 255, 0.12)' },
    control: { alignItems: 'flex-end', marginBottom: 8 },
    hero: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    heroText: { flex: 1 },
    spendCaption: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#000000' },
    // Above 26 the design scale leaves a big number as it is.
    spendTotal: { fontSize: 34, lineHeight: 48, fontFamily: FONTS.titleBold, color: '#000000' },
    spendSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#475569' },
    donut: { width: BOX, height: BOX },
    rule: { height: 1, marginVertical: 8, backgroundColor: 'rgba(15, 23, 42, 0.12)' },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 8 },
    lineOn: { backgroundColor: 'rgba(255, 255, 255, 0.6)' },
    spendDot: { width: 8, height: 8, borderRadius: 4 },
    spendLabel: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#000000' },
    spendCount: { fontSize: 12, color: '#475569' },
    spendAmount: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#000000', textAlign: 'right' },
    owedAmount: { color: '#b45309', fontFamily: FONTS.bodyBold },
    paid: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#166534' },
  })
);
