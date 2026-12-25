import React, { useEffect, useRef } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, getThemeMode, themedStyles } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import type { Notice } from '../types';

const SHOW_MS = 3800;
// With others waiting each one moves on sooner.
const SHOW_BUSY_MS = 2500;
// A danger notice (a reported problem, a cancellation) stays long enough to be read.
const SHOW_DANGER_MS = 7000;

/** '#rrggbb' at a given strength as rgba(), so a tint follows whichever palette colour it is made from. */
const withAlpha = (hex: string, a: number): string => {
  const h = hex.replace('#', '');
  if (h.length !== 6) return `rgba(56, 189, 248, ${a})`;
  return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${a})`;
};

// Slides down from the top for events the user did not trigger themselves.
// topOffset: push below a screen header the toast should not cover.
export const NoticeToast: React.FC<{ notice: Notice | null; onDismiss: (id: number) => void; topOffset?: number; /** Notices queued behind this one. */ waiting?: number; /** Called when a notice that has a `target` is tapped; the toast closes after it. */ onOpen?: (notice: Notice) => void }> = ({ notice, onDismiss: dismissNotice, topOffset = 8, onOpen, waiting = 0 }) => {
  const anim = useRef(new Animated.Value(0)).current;
  // A drag upwards sweeps the notice away (the same gesture as any phone notification).
  const dismiss = () => {
    if (notice) dismissNotice(notice.id);
  };
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;
  const waitingRef = useRef(waiting);
  waitingRef.current = waiting;
  const swipe = useRef(
    PanResponder.create({
      // Capture: the drag is taken from the Pressable inside, which would otherwise keep the touch.
      onMoveShouldSetPanResponderCapture: (_e, g) => g.dy < -8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_e, g) => {
        if (g.dy < -24) dismissRef.current();
      },
    })
  ).current;

  // The closing countdown is stopped while a finger holds the toast and starts again when it lifts.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hold = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const countDown = () => {
    hold();
    if (!notice) return;
    const ms = notice.tone === 'danger' ? SHOW_DANGER_MS : waitingRef.current ? SHOW_BUSY_MS : SHOW_MS;
    timer.current = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => dismissNotice(notice.id));
    }, ms);
  };

  useEffect(() => {
    if (!notice) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, stiffness: 220, damping: 22, useNativeDriver: true }).start();
    countDown();
    return hold;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice, anim, dismissNotice]);

  if (!notice) return null;
  const tone = { primary: Colors.primary, success: Colors.success, danger: Colors.error }[notice.tone] ?? Colors.primary;
  // The icon tile's tint is the notice's own colour at a low strength (all from the palette, none hardcoded).
  const tint = withAlpha(String(tone), getThemeMode() === 'dark' ? 0.18 : 0.14);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { top: topOffset, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }] },
      ]}
    >
      {/* The gesture sits on a wrapper: Pressable replaces the responder handlers given to it. */}
      <View {...swipe.panHandlers}>
        <Pressable
          style={styles.card}
          onPressIn={hold}
          onPressOut={countDown}
          onPress={() => {
            if (notice.target && onOpen) onOpen(notice);
            dismiss();
          }}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Notice: ${notice.title}`}
        >
          <View style={[styles.toneBar, { backgroundColor: tone }]} />
          <View style={[styles.iconTile, { backgroundColor: tint }]}>
            <Text style={styles.icon}>{notice.icon}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.title}>{notice.count ? `${notice.title} · ${notice.count}` : notice.title}</Text>
            <Text style={styles.body} numberOfLines={3}>
              {notice.body}
            </Text>
          {waiting > 0 && <Text style={styles.more}>+{waiting} තව</Text>}
          </View>
          {notice.target && onOpen ? <Text style={styles.chevron}>›</Text> : null}
          <Pressable style={styles.close} onPress={dismiss} hitSlop={4} accessibilityRole="button" accessibilityLabel="Dismiss notice">
            <Text style={styles.closeMark}>✕</Text>
          </Pressable>
        </Pressable>
      </View>
    </Animated.View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    // Above every header band and sheet: on Android an elevated sibling is drawn over a lower zIndex, so the wrap carries a high elevation too.
    wrap: { position: 'absolute', top: 8, left: 12, right: 12, zIndex: 1000, elevation: 24 },
    card: {
      // In a browser a drag across the words would start a text selection, which cancels the swipe.
      userSelect: 'none',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      paddingLeft: 16,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: getThemeMode() === 'dark' ? Colors.borderColor : 'transparent',
      backgroundColor: Colors.bgCard,
      overflow: 'hidden',
      shadowColor: '#0f172a',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: getThemeMode() === 'dark' ? 0.5 : 0.18,
      shadowRadius: 24,
      elevation: 12,
    },
    // A slim tone stripe on the left says what kind of notice it is.
    toneBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
    iconTile: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
    icon: { fontSize: 19 },
    flex1: { flex: 1 },
    more: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.primary, marginTop: 4 },
    chevron: { fontSize: 24, lineHeight: 32, color: Colors.textMuted },
    // A 44px target for the close mark (the card around it opens the notice).
    close: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.subtleFill },
    closeMark: { fontSize: 15, lineHeight: 22, color: Colors.textMuted },
    title: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    body: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 4 },
  })
);
