import { LkPlate, useSwipeDownClose } from '@ongarage/shared';
import { elevation1, outline } from '../utils/material';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Colors, getThemeMode, themedStyles } from '@ongarage/shared';
import { FONTS } from '@ongarage/shared';
import { ActionButton, glassStyle } from '@ongarage/shared';
import { VehicleTypeWheel } from './VehicleTypeWheel';
import { PopText } from './PopText';
import { useVehicles } from '../context/VehiclesContext';
import { normalisePlate } from '@ongarage/shared';
import type { Vehicle } from '@ongarage/shared';

// Sri Lankan plates: optional province letters, 2–3 letters (or digits), dash, 4 digits.
const PLATE_PATTERN = /^([A-Z]{2}-)?([A-Z]{2,3}|\d{2,3})-\d{4}$/;

/**
 * Keeps what is typed in the shapes a Sri Lankan plate can take: [province letters (2)] then 2-3 letters or 2-3 digits, a dash, and 4 digits
 * (CAB-1234, KV-4412, 250-1234, WP-CAB-1234). Letters and digits cannot be mixed in one part, extra characters are dropped, and the dash
 * goes in by itself where the letters turn into digits.
 */
export const formatPlate = (raw: string): string => {
  const up = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const groups = up.split('-').flatMap((part) => part.match(/[A-Z]+|\d+/g) ?? []);
  const isLetters = (g?: string) => !!g && /^[A-Z]/.test(g);
  const out: string[] = [];
  let i = 0;
  if (isLetters(groups[0]) && isLetters(groups[1])) {
    out.push(groups[0].slice(0, 2));
    i = 1;
  }
  if (groups[i]) {
    out.push(groups[i].slice(0, 3));
    i += 1;
  }
  const rest = groups[i];
  if (rest && !isLetters(rest)) out.push(rest.slice(0, 4));
  let text = out.join('-');
  // A dash typed by hand after a finished part stays, so the next part can start.
  if (raw.endsWith('-') && out.length && out.length < 3 && !(out.length >= 2 && /^\d/.test(out[out.length - 1]))) text += '-';
  return text;
};

interface AddVehicleSheetProps {
  visible: boolean;
  onClose: () => void;
  onAdded: (vehicle: Vehicle) => void;
  /** Opens the "add with a handover code" sheet (the seller's code), so the Account card needs only one add button. */
  onClaim?: () => void;
}

export const AddVehicleSheet: React.FC<AddVehicleSheetProps> = ({ visible, onClose, onAdded, onClaim }) => {
  const { vehicles, addVehicle, setActiveVehicleId } = useVehicles();
  const [mounted, setMounted] = useState(visible);
  const [name, setName] = useState('');
  const [plate, setPlate] = useState('');
  const [type, setType] = useState<string>('Sedan');
  const [chassisNo, setChassisNo] = useState('');
  const [engineNo, setEngineNo] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [more, setMore] = useState(false);
  const [touched, setTouched] = useState(false);
  const [saved, setSaved] = useState<Vehicle | null>(null);
  const slide = useRef(new Animated.Value(0)).current;
  const success = useRef(new Animated.Value(0)).current;
  // The name card settles in (a soft spring) once something is typed, and relaxes if it is cleared.
  const attach = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      setName('');
      setPlate('');
      setType('Sedan');
      setChassisNo('');
      setEngineNo('');
      setMake('');
      setModel('');
      setColor('');
      setMore(false);
      setTouched(false);
      setSaved(null);
      success.setValue(0);
      Animated.spring(slide, { toValue: 1, stiffness: 200, damping: 24, mass: 1, useNativeDriver: true }).start();
    } else if (mounted) {
      Animated.timing(slide, { toValue: 0, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() =>
        setMounted(false)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const swipe = useSwipeDownClose(onClose);
  const typed = !!name.trim() || !!plate.trim();
  // While the type is being changed the details step aside; they return once another one is chosen.
  const [turning, setTurning] = useState(false);
  useEffect(() => {
    Animated.spring(attach, { toValue: typed && !turning ? 1 : 0, stiffness: 60, damping: 12, mass: 1, useNativeDriver: true }).start();
  }, [typed, turning, attach]);

  const cleanPlate = normalisePlate(plate);
  const duplicate = vehicles.some((v) => v.plate === cleanPlate);
  const nameError = touched && !name.trim() ? 'වාහනයේ නම / මාදිලිය ඇතුළත් කරන්න' : null;
  const plateError = !touched
    ? null
    : !cleanPlate
      ? 'අංක තහඩුව ඇතුළත් කරන්න'
      : !PLATE_PATTERN.test(cleanPlate)
        ? 'වලංගු අංකයක් ඇතුළත් කරන්න (උදා: CAB-1234 / WP-CAB-1234)'
        : duplicate
          ? 'මෙම අංකය සහිත වාහනයක් දැනටමත් ඇත'
          : null;
  const valid = !!name.trim() && PLATE_PATTERN.test(cleanPlate) && !duplicate;

  const save = () => {
    setTouched(true);
    if (!valid) return;
    const vehicle = addVehicle({ name: name.trim(), plate: cleanPlate, type, registrationNo: cleanPlate, chassisNo, engineNo, make, model, color });
    setSaved(vehicle);
    // The new vehicle becomes the active one, so the quick booking follows its type straight away.
    setActiveVehicleId(vehicle.id);
    Animated.spring(success, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    setTimeout(() => onAdded(vehicle), 1100);
  };

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: slide }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.anchor} pointerEvents="box-none">
        <Animated.View
          ref={swipe.ref}
          {...swipe.panHandlers}
          style={[styles.sheet, { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [520, 0] }) }, { translateY: swipe.dragY }] }]}
        >
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text style={styles.title}>නව වාහනයක් එක් කරන්න</Text>
          </View>

          {/* Stays in place while the details below scroll past it. */}
          <View style={styles.sticky}>
            <VehicleTypeWheel
              value={type}
              onChange={setType}
              compact
              flat={typed}
              showSide={typed && !turning}
              onTurn={setTurning}
              side={
                <Animated.View style={[styles.sideBlock, { opacity: attach.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }), transform: [{ translateY: attach.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }, { scale: attach.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]}>
                  <PopText text={name.trim()} placeholder="වාහනයේ නම" style={styles.previewName} />
                  <LkPlate plate={cleanPlate || 'XXX-0000'} small />
                </Animated.View>
              }
            />
          </View>

          <ScrollView onScroll={swipe.onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <Text style={styles.label}>වාහනයේ නම / මාදිලිය</Text>
            <TextInput
              style={[styles.input, nameError && styles.inputError]}
              placeholder="උදා: Toyota Aqua"
              placeholderTextColor={Colors.textMuted}
              value={name}
              onChangeText={setName}
              maxLength={32}
            />
            {nameError && <Text style={styles.error}>{nameError}</Text>}

            <Text style={styles.label}>අංක තහඩුව</Text>
            <TextInput
              style={[styles.input, styles.plateInput, plateError && styles.inputError]}
              placeholder="උදා: CAB-1234"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={plate}
              onChangeText={(t) => setPlate(formatPlate(t))}
              maxLength={14}
            />
            {plateError ? <Text style={styles.error}>{plateError}</Text> : <Text style={styles.hint}>CAB-1234 · KV-4412 · 250-1234 · WP-CAB-1234</Text>}

            {/* The rest is optional and can be filled later in the vehicle's details (Account), so adding a vehicle stays three questions. */}
            <Pressable style={styles.moreRow} onPress={() => setMore((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: more }} accessibilityLabel="More details">
              <Text style={styles.moreRowText}>වැඩි විස්තර (අත්‍යවශ්‍ය නොවේ)</Text>
              <Text style={styles.moreRowText}>{more ? '⌃' : '⌄'}</Text>
            </Pressable>
            {more &&
              [
                { label: 'චැසි අංකය (Chassis No)', value: chassisNo, set: setChassisNo },
                { label: 'එන්ජින් අංකය (Engine No)', value: engineNo, set: setEngineNo },
                { label: 'නිෂ්පාදකයා (Make)', value: make, set: setMake },
                { label: 'මාදිලිය (Model)', value: model, set: setModel },
                { label: 'වර්ණය (Color)', value: color, set: setColor },
              ].map((f) => (
                <View key={f.label} style={styles.moreField}>
                  <Text style={styles.label}>{f.label}</Text>
                  <TextInput style={styles.input} placeholderTextColor={Colors.textMuted} value={f.value} onChangeText={f.set} maxLength={32} accessibilityLabel={f.label} />
                </View>
              ))}
            {!!onClaim && (
              <Pressable style={styles.moreRow} onPress={() => { onClose(); onClaim(); }} accessibilityRole="button" accessibilityLabel="Add a vehicle with a handover code">
                <Text style={styles.moreRowText}>කේතයක් තිබේද? කේතයෙන් එක් කරන්න ›</Text>
              </Pressable>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <ActionButton label="වාහනය එක් කරන්න" icon="＋" variant="primary" disabled={touched && !valid} onPress={save} />
          </View>

          {saved && (
            <Animated.View style={[styles.successLayer, { opacity: success }]} pointerEvents="none">
              <Animated.View style={[styles.successBadge, { transform: [{ scale: success }] }]}>
                <Text style={styles.successCheck}>✓</Text>
              </Animated.View>
              <Text style={styles.title}>වාහනය එක් කළා!</Text>
              <Text style={styles.sub}>
                {saved.name} · {saved.plate}
              </Text>
            </Animated.View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: Colors.overlay },
    anchor: { flex: 1, justifyContent: 'flex-end' },
    sheet: { maxHeight: '88%', backgroundColor: Colors.sheetBg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, overflow: 'hidden' },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.subtleBorder },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 12 },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
    closeBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: Colors.subtleFill,
      borderWidth: 1,
      borderColor: Colors.borderColor,
      justifyContent: 'center',
      alignItems: 'center',
    },
    closeText: { fontSize: 12, color: Colors.textMain },
    body: { paddingHorizontal: 6, paddingVertical: 18, gap: 10 },
    sticky: { paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.subtleBorder },
    nameCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1.5, borderColor: '#fcd535' },
    sideBlock: { gap: 6, alignItems: 'flex-start' },
    live: { alignItems: 'center', gap: 6, marginTop: 10 },
    moreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingHorizontal: 6, marginTop: 6 },
    moreRowText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    moreField: { gap: 4 },
    hint: { fontSize: 12, color: Colors.textMuted, fontFamily: FONTS.bodyRegular, marginTop: -4, paddingHorizontal: 6 },
    livePlate: { alignSelf: 'center' },
    liveEmpty: { opacity: 0.45 },
    preview: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, backgroundColor: Colors.bgCard, borderRadius: 12, borderWidth: 1, borderColor: outline(), ...elevation1(), marginBottom: 4 },
    previewIcon: { alignItems: 'center', justifyContent: 'center' },
    previewEmoji: { fontSize: 38 },
    previewName: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.primary },
    sub: { fontSize: 11, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
    plate: {
      alignSelf: 'flex-start',
      marginTop: 6,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 7,
      backgroundColor: 'rgba(56, 189, 248, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(56, 189, 248, 0.4)',
    },
    plateText: { fontSize: 12, fontWeight: '800', color: Colors.primary, letterSpacing: 1 },
    label: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, letterSpacing: 0.4, marginTop: 6 },
    types: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 26 },
    typeItem: { width: '33.33%', alignItems: 'center', gap: 6 },
    // The photo stands on its own; the chosen type is named in blue with a bar under it.
    typeMark: { width: 28, height: 3, borderRadius: 2 },
    typeMarkOn: { backgroundColor: Colors.primary },
    typeEmoji: { fontSize: 26 },
    typeLabel: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    input: {
      height: 46,
      paddingHorizontal: 14,
      borderRadius: 14,
      backgroundColor: Colors.bgCard,
      borderWidth: 1,
      borderColor: Colors.borderColor,
      color: Colors.textMain,
      fontSize: 14,
      fontFamily: FONTS.bodyMedium,
    },
    plateInput: { letterSpacing: 1.5, fontWeight: '700' },
    inputError: { borderColor: Colors.error },
    error: { fontSize: 10.5, fontFamily: FONTS.bodyMedium, color: Colors.errorText },
    footer: { padding: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.borderColor, backgroundColor: Colors.barBg },
    successLayer: {
      ...StyleSheet.absoluteFill,
      backgroundColor: Colors.sheetBg,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
    },
    successBadge: {
      width: 84,
      height: 84,
      borderRadius: 42,
      backgroundColor: Colors.success,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 6,
      shadowColor: Colors.success,
      shadowOpacity: 0.6,
      shadowRadius: 24,
      elevation: 8,
    },
    successCheck: { fontSize: 40, fontWeight: '900', color: '#fff' },
  })
);
