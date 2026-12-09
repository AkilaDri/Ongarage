import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, FONTS, getThemeMode, Icon, LkPlate, themedStyles } from '@ongarage/shared';
import { elevation1, outline, pageBg } from '../utils/material';
import { Toast } from './Toast';
import { martSwap } from '../utils/martInk';

/**
 * The opening and closing of a details view: it fades and grows in when `key` is set, and out when it goes back to null (`mounted` stays true while it fades out).
 * A different `key` opens again; the same one only refreshes what is shown.
 */
export const useDetailFade = (key: string | null) => {
  const [mounted, setMounted] = useState(!!key);
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (key) {
      setMounted(true);
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (mounted) {
      Animated.timing(fade, { toValue: 0, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { mounted, fade };
};

/**
 * The full-screen frame of every details view of the owner's things (a job, a booking, a part request): a header with the close mark and the title,
 * the scrolling body, and a fixed footer for the one action that matters.
 */
export const DetailFrame: React.FC<{
  fade: Animated.Value;
  title: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  closeLabel?: string;
}> = ({ fade, title, onClose, footer, children, closeLabel = 'Close details' }) => {
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[styles.root, { opacity: fade, transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.965, 1] }) }] }]}>
        <SafeAreaView style={styles.flex1} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <Pressable style={styles.iconBtn} onPress={onClose} hitSlop={8} accessibilityLabel={closeLabel}>
              <Icon name="x" size={16} color={Colors.textMain} />
            </Pressable>
            <Text style={styles.headerTitle}>{title}</Text>
          </View>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {!!footer && <View style={styles.footer}>{footer}</View>}
        </SafeAreaView>
      </Animated.View>
      <Toast topOffset={70} />
    </Modal>
  );
};

/**
 * What the details view is about, in one card: its picture and name with when it was sent, a soft box with what the owner wrote and the vehicle, and the reference code.
 * `trailing` is the button at the head's end (the chat with the garage or shop).
 */
export const SubjectCard: React.FC<{
  photo: React.ReactNode;
  name: string;
  meta: React.ReactNode;
  trailing?: React.ReactNode;
  text?: string;
  vehicle: { plate: string; name: string };
  tag?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ photo, name, meta, trailing, text, vehicle, tag, children }) => (
  <View style={styles.card}>
    <View style={styles.head}>
      {photo}
      <View style={styles.flex1}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
      {trailing}
    </View>
    <View style={styles.softBox}>
      {!!text?.trim() && <Text style={styles.problem}>{text}</Text>}
      {children}
      <View style={styles.vehicleRow}>
        <LkPlate plate={vehicle.plate} small />
        <Text style={styles.vehicleName}>{vehicle.name}</Text>
      </View>
    </View>
    {tag}
  </View>
);

/** The time left on a job or request: amber, red once under an hour or over. */
export const TimeChip: React.FC<{ text: string; urgent?: boolean; settled?: boolean; label: string }> = ({ text, urgent, settled, label }) => (
  <View style={[styles.chip, urgent && styles.chipRed, settled && styles.chipGreen]} accessibilityLabel={label}>
    <Text style={[styles.chipText, urgent && styles.chipTextRed, settled && styles.chipTextGreen]}>{text}</Text>
  </View>
);

/** The time chip with a control at the right end of its line (the cards / rows switch of a list below). */
export const TimeRow: React.FC<{ children: React.ReactNode; right?: React.ReactNode }> = ({ children, right }) => (
  <View style={styles.timeRow}>
    {children}
    {right}
  </View>
);

/** The cards / rows switch, as the hamburger on the Bids page: rows fold each answer to one line so the owner can compare and pick. */
export const RowsToggle: React.FC<{ on: boolean; onPress: () => void; what: string }> = ({ on, onPress, what }) => (
  <Pressable style={styles.rowsBtn} onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? `Show the ${what} in the details as cards` : `Show the ${what} in the details as rows`}>
    <Text style={styles.rowsGlyph}>{on ? '▤' : '☰'}</Text>
  </Pressable>
);

/** The plain line above a list: how many there are, and what to do. */
export const CountLabel: React.FC<{ text: string }> = ({ text }) => (
  <Text style={styles.countLabel} accessibilityRole="header">
    {text}
  </Text>
);

/** A card of the details view: white, rounded, with the soft blue shadow. */
export const detailCardStyle = () => styles.card;

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    root: { flex: 1, backgroundColor: pageBg() },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 6, minHeight: 56, backgroundColor: Colors.bgCard, borderBottomWidth: 1, borderBottomColor: outline(), ...elevation1() },
    iconBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { flex: 1, fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    body: { paddingHorizontal: 6, paddingTop: 16, gap: 12, paddingBottom: 28 },
    footer: { padding: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: outline(), backgroundColor: Colors.bgCard, shadowColor: '#3c4043', shadowOffset: { width: 0, height: -1 }, shadowOpacity: getThemeMode() === 'dark' ? 0.4 : 0.12, shadowRadius: 3, elevation: 4 },
    card: { gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 26, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#f3f4f6', backgroundColor: getThemeMode() === 'dark' ? Colors.bgCard : '#ffffff', shadowColor: martSwap('#0e2a5c'), shadowOffset: { width: 0, height: 10 }, shadowOpacity: getThemeMode() === 'dark' ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    name: { fontSize: 17, lineHeight: 23, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    softBox: { gap: 10, padding: 12, borderRadius: 22, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f1f2' },
    problem: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    vehicleName: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    chip: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    rowsBtn: { width: 40, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    rowsGlyph: { fontSize: 20, lineHeight: 24, color: Colors.textMain },
    chipRed: { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
    chipText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    chipTextRed: { color: '#b91c1c' },
    // The settled state, as the completed tag on a posted job.
    chipGreen: { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
    chipTextGreen: { color: Colors.success },
    countLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 6 },
  })
);
