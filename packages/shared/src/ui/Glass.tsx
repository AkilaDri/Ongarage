import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Colors, getAppTone, getThemeMode, themedStyles } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { Gradient, GRADIENTS } from './Visuals';

// The OnGarage soft style (PickMe-like): surfaces float on a soft shadow instead of an outline. On dark,
// where a shadow does not show, a faint outline stands in for it. Functions, not constants: they read the
// palette of the active theme.

/** Soft drop shadow for cards and floating controls. */
export const softShadow = () =>
  ({
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: getThemeMode() === 'dark' ? 6 : 3 },
    shadowOpacity: getThemeMode() === 'dark' ? 0.5 : 0.09,
    shadowRadius: getThemeMode() === 'dark' ? 18 : 12,
    elevation: getThemeMode() === 'dark' ? 5 : 3,
  }) as const;

/** The outline colour of a soft surface: none on light, faint on dark. A variant may still set its own borderColor. */
export const softEdge = () => (getThemeMode() === 'dark' ? Colors.borderColor : 'transparent');

/** A soft card surface: card background, soft shadow, outline only on dark. */
export const softCard = () => ({ backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), ...softShadow() }) as const;

/** A soft grey fill for chips, inputs and secondary buttons (no outline). */
export const softFill = () => (getThemeMode() === 'dark' ? Colors.subtleFill : Colors.bgDark);

/** The navy used for active tab pills and the strongest accents (same as the owner app). */
export const NAVY = '#0e2a5c';
/** The strong accent for the area the app is in (an app may tint it per area, see `setAppTone`); the navy otherwise. */
export const navy = () => getAppTone().navy ?? NAVY;

/** The sky-blue band at the top of every app; the screen below overlaps it with rounded corners. */
export const headerBand = () => {
  const dark = getThemeMode() === 'dark';
  return {
    bg: dark ? '#0e2a3f' : '#bfe4fa',
    title: dark ? '#d6eefc' : '#0f2a3d',
    sub: dark ? '#8fc3e3' : '#2b4a63',
    pill: dark ? '#16415f' : '#0f2f4a',
  };
};

/** Kept for existing callers: now the soft card surface. */
export const glassStyle = softCard;

/** An emoji on a soft round disc (no outline). */
export const GlassIcon: React.FC<{ emoji: string; small?: boolean }> = ({ emoji, small }) => (
  <View style={[styles.glassIcon, small && styles.glassIconSmall]}>
    <Text style={small ? styles.glassIconEmojiSmall : styles.glassIconEmoji}>{emoji}</Text>
  </View>
);

const BUTTON_GRADIENTS = { sos: GRADIENTS.sos, success: GRADIENTS.brand, primary: GRADIENTS.issue, cta: GRADIENTS.cta } as const;

/** The SOS red as a flat two-tone fill, the same build as the primary navy. */
const FLAT_SOS = [
  { offset: '0', color: '#d92d20' },
  { offset: '1', color: '#b91c1c' },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const ActionButton: React.FC<{
  label: string;
  icon?: string | React.ReactNode;
  variant: keyof typeof BUTTON_GRADIENTS | 'ghost';
  disabled?: boolean;
  compact?: boolean;
  /** Fully rounded ends (the default); false gives a rounded rectangle. */
  pill?: boolean;
  /** The next step to take: a soft shine sweeps across the button, with a tiny shake, now and then so the eye goes to it. */
  nudge?: boolean;
  /** The flat "app button" look of the primary one: a two-tone fill (the SOS red is a plain two-tone red, not the glossy three-tone) with the thin yellow edge, on every variant. */
  edge?: boolean;
  onPress: () => void;
}> = ({ label, icon, variant, disabled, compact, pill = true, nudge, edge, onPress }) => {
  const sweep = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const [btnW, setBtnW] = useState(0);
  const nudging = !!nudge && !disabled;
  useEffect(() => {
    if (!nudging) {
      sweep.setValue(0);
      return;
    }
    // The shine sweeps across, then the button gives a tiny shake (a little vibration), then it rests.
    const wiggle = (to: number) => Animated.timing(shake, { toValue: to, duration: 55, easing: Easing.linear, useNativeDriver: true });
    const loop = Animated.loop(
      Animated.sequence([
        // First the shine sweeps across, and only when it has gone does the button give its little shake.
        Animated.timing(sweep, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.sequence([wiggle(1), wiggle(-1), wiggle(1), wiggle(-1), wiggle(0.6), wiggle(-0.6), wiggle(0)]),
        Animated.delay(1600),
        Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [nudging, sweep]);
  // Buttons inside cards (compact) are the modern kind: tall pills, a tonal (soft tinted) look for the secondary and the success ones, a soft coloured shadow
  // under the primary one. Full-width sheet buttons keep the gradient look.
  const modern = !!compact;
  const tonal = modern && (variant === 'ghost' || variant === 'success');
  const dark = getThemeMode() === 'dark';
  const tonalText = variant === 'success' ? (dark ? '#81c995' : '#137333') : dark ? '#8db1ff' : getAppTone().primary ?? '#1c69d4';
  const textStyle = [styles.actionBtnText, modern && styles.actionBtnTextModern, tonal && !disabled && { color: tonalText }, !modern && variant === 'ghost' && { color: Colors.textMuted }, disabled && styles.actionBtnTextDisabled];
  const baseStyle = (pressed: boolean) => [
        styles.actionBtn,
        compact && styles.actionBtnCompact,
        pill && styles.actionBtnPill,
        modern && styles.actionBtnModern,
        modern && !pill && styles.actionBtnBox,
        variant === 'ghost' && !modern && styles.actionBtnGhost,
        tonal && !disabled && (variant === 'success' ? styles.actionBtnTonalGreen : styles.actionBtnTonalBlue),
        (variant === 'primary' || (edge && !tonal)) && !disabled && { borderWidth: 2, borderColor: getAppTone().edge ?? '#fcd535' },
        // The soft (tonal) buttons get the same yellow edge.
        tonal && !disabled && { borderWidth: 1.5, borderColor: getAppTone().edge ?? '#fcd535' },
        modern && !tonal && !disabled && variant !== 'sos' && styles.actionBtnLift,
        disabled && styles.actionBtnDisabled,
        disabled && modern && styles.actionBtnDisabledModern,
        pressed && !disabled && { transform: [{ scale: 0.97 }] },
  ];
  const inner = (
    <>
      {variant !== 'ghost' && !disabled && !tonal && <Gradient stops={edge && variant === 'sos' ? FLAT_SOS : variant === 'primary' && getAppTone().primary ? [{ offset: '0', color: getAppTone().primary! }, { offset: '1', color: getAppTone().primary! }] : BUTTON_GRADIENTS[variant]} />}
      {!!icon && (typeof icon === 'string' ? <Text style={[textStyle, modern && styles.actionBtnIconModern]}>{icon}</Text> : icon)}
      <Text style={textStyle}>{label}</Text>
      {nudging && !!btnW && (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', top: -4, bottom: -4, left: 0, width: 34, backgroundColor: 'rgba(255, 255, 255, 0.55)', transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-60, btnW + 30] }) }, { skewX: '-20deg' }] }}
        />
      )}
    </>
  );
  if (!nudging) {
    return (
      // A new view when the button locks or unlocks: some Android phones leave it blank if it is only restyled.
      <Pressable key={disabled ? 'locked' : 'open'} disabled={disabled} onPress={onPress} style={({ pressed }) => baseStyle(pressed)}>
        {inner}
      </Pressable>
    );
  }
  return (
    <AnimatedPressable
      onPress={onPress}
      onLayout={(e: LayoutChangeEvent) => setBtnW(e.nativeEvent.layout.width)}
      style={[...baseStyle(false), { transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-1.2, 1.2] }) }, { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-0.3deg', '0.3deg'] }) }] }]}
    >
      {inner}
    </AnimatedPressable>
  );
};

/**
 * A small fact on a card (distance, part type, doorstep…): a tinted pill with its leading emoji, no outline. The tint follows the emoji: 📍 blue, 🚛 🛡️ ✅ green,
 * 🚗 ⏱️ ⚠️ amber, 🔩 teal, anything else neutral.
 */
export const InfoChip: React.FC<{ text: string }> = ({ text }) => {
  const i = text.indexOf(' ');
  const head = i > 0 ? text.slice(0, i) : '';
  const hasIcon = !!head && !/^[\u0000-\u007f]*$/.test(head);
  const icon = hasIcon ? head : '';
  const rest = hasIcon ? text.slice(i + 1) : text;
  const dark = getThemeMode() === 'dark';
  const TONES = {
    blue: { bg: dark ? 'rgba(141, 177, 255, 0.14)' : '#eaf1fc', fg: dark ? '#8db1ff' : '#0e2a5c', edge: dark ? 'rgba(141, 177, 255, 0.28)' : '#bcd3f4' },
    green: { bg: dark ? 'rgba(129, 201, 149, 0.14)' : '#ecfdf5', fg: dark ? '#81c995' : '#047857', edge: dark ? 'rgba(129, 201, 149, 0.28)' : '#a7f3d0' },
    amber: { bg: dark ? 'rgba(253, 214, 99, 0.14)' : '#fffbeb', fg: dark ? '#fdd663' : '#92400e', edge: dark ? 'rgba(253, 214, 99, 0.28)' : '#fde68a' },
    teal: { bg: dark ? 'rgba(94, 234, 212, 0.14)' : '#f0fdfa', fg: dark ? '#5eead4' : '#0f766e', edge: dark ? 'rgba(94, 234, 212, 0.28)' : '#99f6e4' },
    plain: { bg: dark ? 'rgba(255, 255, 255, 0.08)' : '#f8fafc', fg: dark ? '#e8eaed' : '#475569', edge: dark ? 'rgba(255, 255, 255, 0.14)' : '#e2e8f0' },
  };
  const tone = ['📍'].includes(icon) ? TONES.blue : ['🚛', '🛡️', '✅'].includes(icon) ? TONES.green : ['🚗', '⏱️', '⚠️', '⏰'].includes(icon) ? TONES.amber : ['🔩'].includes(icon) ? TONES.teal : TONES.plain;
  return (
    <View style={[styles.infoChip, { backgroundColor: tone.bg, borderColor: tone.edge }]}>
      {!!icon && (
        <View style={styles.infoChipDisc}>
          <Text style={styles.infoChipIcon}>{icon}</Text>
        </View>
      )}
      <Text style={[styles.infoChipText, { color: tone.fg }]} numberOfLines={1}>
        {rest}
      </Text>
    </View>
  );
};

export const EmptyState: React.FC<{ icon: string; title: string; text: string; /** Without the card round it (when it already sits inside one). */ bare?: boolean }> = ({ icon, title, text, bare }) => (
  <View style={[styles.empty, !bare && styles.emptyCard]}>
    <View style={styles.emptyIcon}>
      <Text style={styles.emptyEmoji}>{icon}</Text>
    </View>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyText}>{text}</Text>
  </View>
);

type ModalTone = 'danger' | 'primary' | 'success';

// A soft tint behind the icon, no outline.
const modalTint = (tone: ModalTone) =>
  ({
    danger: 'rgba(239, 68, 68, 0.14)',
    primary: 'rgba(56, 189, 248, 0.16)',
    success: 'rgba(16, 185, 129, 0.16)',
  })[tone];

/**
 * Latin words inside Sinhala text (km, OnGarage, Car battery): Latin letters sit smaller than Sinhala ones at the same size, so they are set a little larger
 * to read at the same weight. Splits on letter runs; the odd pieces are the Latin words.
 */
const withLatin = (text: string) =>
  text.split(/([A-Za-z]+)/).map((piece, i) => (i % 2 ? <Text key={i} style={styles.modalLatin}>{piece}</Text> : piece));

/** A pop-up in the middle of the screen: a borderless rounded card with a wide shadow, a tinted icon disc and pill buttons. */
/** Label / value lines with the colons in one column: the label column is as wide as the widest label (measured, so a Sinhala word is never cut). */
const ModalRows: React.FC<{ rows: { label: string; value: string }[] }> = ({ rows }) => {
  const [labelW, setLabelW] = useState(0);
  return (
    <View style={styles.modalRows}>
      {rows.map((r) => (
        <View key={r.label} style={styles.modalRow}>
          <Text
            style={[styles.modalRowLabel, labelW > 0 && { minWidth: labelW }]}
            onLayout={(e) => {
              const w = Math.ceil(e.nativeEvent.layout.width);
              setLabelW((cur) => (w > cur ? w : cur));
            }}
          >
            {r.label}
          </Text>
          <Text style={styles.modalRowColon}>:</Text>
          <Text style={styles.modalRowValue} numberOfLines={1}>{r.value}</Text>
        </View>
      ))}
    </View>
  );
};

export const ModalCard: React.FC<{
  icon: string;
  tone: ModalTone;
  title: string;
  body: string;
  bodySuffix?: string;
  children: React.ReactNode;
  /** The Google Material dialog: a 28px card, a centred icon and headline, left-aligned text and right-aligned buttons (opt-in). */
  material?: boolean;
  /** Label / value lines under the title, with the colons lined up in one column. */
  rows?: { label: string; value: string }[];
  /** A part of the body to set in a subtle bold (matched text is shown as written). */
  highlight?: string;
  /** Shows a close (✕) button in the top right corner of the card. */
  onClose?: () => void;
}> = ({ icon, tone, title, body, bodySuffix, children, material, rows, highlight, onClose }) => {
  const parts = highlight && body.includes(highlight) ? body.split(highlight) : [body];
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 280, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true }).start();
  }, [anim]);
  return (
    <View style={styles.modalOverlay}>
      <Animated.View style={[styles.modalCard, material && styles.modalCardMaterial, { opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
        {!!onClose && (
          <Pressable style={styles.modalClose} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={styles.modalCloseText}>✕</Text>
          </Pressable>
        )}
        <View style={[styles.modalIcon, material && styles.modalIconMaterial, { backgroundColor: modalTint(tone) }]}>
          <Text style={[styles.modalIconText, material && styles.modalIconTextMaterial]}>{icon}</Text>
        </View>
        <Text style={[styles.modalTitle, material && styles.modalTitleMaterial]}>{title}</Text>
        {!!rows && rows.length > 0 && <ModalRows rows={rows} />}
        <Text style={[styles.modalBody, material && styles.modalBodyMaterial]}>
          {parts.map((part, i) => (
            <React.Fragment key={i}>
              {i > 0 && <Text style={styles.modalBodyStrong}>{highlight}</Text>}
              {withLatin(part)}
            </React.Fragment>
          ))}
          {bodySuffix && <Text style={styles.modalBodySuffix}>{`\n\n${bodySuffix}`}</Text>}
        </Text>
        <View style={[styles.modalActions, material && styles.modalActionsMaterial]}>{children}</View>
      </Animated.View>
    </View>
  );
};

/** A Material dialog button: a text button, or the filled one for the main answer. */
export const DialogButton: React.FC<{ label: string; onPress: () => void; filled?: boolean }> = ({ label, onPress, filled }) => (
  <Pressable style={({ pressed }) => [styles.dialogBtn, filled && styles.dialogBtnFilled, pressed && { opacity: 0.8 }]} onPress={onPress} accessibilityLabel={label}>
    <Text style={[styles.dialogBtnText, filled && styles.dialogBtnTextFilled]}>{label}</Text>
  </Pressable>
);

const styles = themedStyles(() => StyleSheet.create({
  glassIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: softFill(), justifyContent: 'center', alignItems: 'center' },
  glassIconSmall: { width: 40, height: 40, borderRadius: 20 },
  glassIconEmoji: { fontSize: 20 },
  glassIconEmojiSmall: { fontSize: 17 },

  empty: { alignItems: 'center', gap: 8, paddingVertical: 40, paddingHorizontal: 24 },
  emptyCard: { borderRadius: 24, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), ...softShadow() },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, ...softCard(), justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  emptyEmoji: { fontSize: 34 },
  emptyTitle: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
  emptyText: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },

  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    overflow: 'hidden',
  },
  actionBtnCompact: { flex: 1, paddingVertical: 12 },
  actionBtnPill: { borderRadius: 28 },
  // The modern in-card button.
  actionBtnModern: { minHeight: 42, paddingVertical: 10, paddingHorizontal: 18, gap: 7, borderRadius: 21 },
  // A rounded box (not a pill): the buttons on job cards.
  actionBtnBox: { borderRadius: 12 },
  actionBtnTonalBlue: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.14)' : '#e6eefb' },
  actionBtnTonalGreen: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.16)' : '#e6f4ea' },
  actionBtnLift: { shadowColor: '#1c69d4', shadowOffset: { width: 0, height: 3 }, shadowOpacity: getThemeMode() === 'dark' ? 0.35 : 0.28, shadowRadius: 8, elevation: 3 },
  actionBtnDisabledModern: { borderWidth: 0, backgroundColor: getThemeMode() === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#f1f3f4' },
  actionBtnTextModern: { fontSize: 12.5, letterSpacing: 0.1 },
  actionBtnIconModern: { fontSize: 13 },
  infoChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', maxWidth: '100%', minHeight: 28, paddingLeft: 3, paddingRight: 10, paddingVertical: 1, borderRadius: 14, borderWidth: 1 },
  infoChipDisc: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#ffffff' },
  infoChipIcon: { fontSize: 12 },
  infoChipText: { fontSize: 11, fontFamily: FONTS.bodySemiBold, flexShrink: 1, lineHeight: 15 },
  actionBtnGhost: { borderWidth: 1, borderColor: softEdge(), backgroundColor: softFill() },
  actionBtnDisabled: { backgroundColor: softFill(), borderWidth: 1, borderColor: softEdge() },
  actionBtnText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#fff', textAlign: 'center', flexShrink: 1 },
  actionBtnTextDisabled: { color: Colors.textMuted },

  modalOverlay: { ...StyleSheet.absoluteFill, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 24, zIndex: 100 },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.bgCard,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 16,
  },
  modalIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  modalIconText: { fontSize: 28 },
  modalClose: { position: 'absolute', top: 12, right: 12, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(255,255,255,0.1)' : '#f1f3f4', zIndex: 2 },
  modalCloseText: { fontSize: 14, lineHeight: 16, color: Colors.textMuted, fontWeight: '700' },
  modalTitle: { fontSize: 17, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
  modalBody: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, textAlign: 'center', lineHeight: 19, marginBottom: 10 },
  modalRows: { alignSelf: 'center', gap: 4 },
  modalRow: { flexDirection: 'row', alignItems: 'flex-start' },
  modalRowLabel: { flexShrink: 0, fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, lineHeight: 19, textAlign: 'right' },
  modalRowColon: { width: 14, fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 19, textAlign: 'center' },
  modalRowValue: { flexShrink: 0, fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 19, textAlign: 'left' },
  modalBodySuffix: { fontSize: 9, color: Colors.red },
  modalBodyStrong: { fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  // The Latin letters beside the Sinhala body: a step larger, so they match the Sinhala visually.
  modalLatin: { fontSize: 14.9 },
  modalActions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },

  // Material dialog: elevation 3, a small tonal icon, a 20px headline, 14px supporting text and right-aligned buttons.
  modalCardMaterial: { maxWidth: 312, gap: 16, shadowColor: '#3c4043', shadowOffset: { width: 0, height: 6 }, shadowOpacity: getThemeMode() === 'dark' ? 0.5 : 0.28, shadowRadius: 16, elevation: 8 },
  modalIconMaterial: { width: 48, height: 48, borderRadius: 24, marginBottom: 0 },
  modalIconTextMaterial: { fontSize: 22 },
  modalTitleMaterial: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold },
  modalBodyMaterial: { alignSelf: 'stretch', textAlign: 'left', fontSize: 14, lineHeight: 21, marginBottom: 0, color: Colors.textMuted },
  modalActionsMaterial: { justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 8 },
  dialogBtn: { minWidth: 64, height: 40, paddingHorizontal: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dialogBtnFilled: { backgroundColor: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4' },
  dialogBtnText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4' },
  dialogBtnTextFilled: { color: getThemeMode() === 'dark' ? '#0b1b3a' : '#ffffff' },
}));
