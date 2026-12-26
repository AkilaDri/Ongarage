import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, LkPlate, themedStyles } from '@ongarage/shared';
import { useVehicles } from '../../context/VehiclesContext';
import { nextServiceOf, useServiceRecords } from '../ServiceRecordsSheet';
import { FlowButton } from '../FlowButton';
import { formatDate } from '../../utils/format';

const TONE = { overdue: '#dc2626', due: '#dc2626', soon: '#b45309', ok: '#047857' } as const;
const WORD = { overdue: 'කල් ඉකුත්වී ඇත', due: 'අද', soon: 'ළඟයි', ok: 'සුදානම්' } as const;
/** "Remind me later" keeps the prompt quiet for this long, for that vehicle. */
const SNOOZE_MS = 24 * 60 * 60 * 1000;

/**
 * When the owner switches vehicle on Home, a vehicle whose service is overdue, due or close gets one pop-up over the page: what is due, and two ways out, book it or
 * be reminded later. A vehicle with nothing to say stays silent (an alert for every switch would be ignored). Replaces the card that sat under the vehicle.
 */
export const NextServicePrompt: React.FC<{ onBook: () => void; /** An SOS is open: a vehicle chosen there never brings this up, and nothing covers it. */ hold?: boolean }> = ({ onBook, hold }) => {
  const { activeVehicle } = useVehicles();
  const records = useServiceRecords(activeVehicle);
  const next = nextServiceOf(records);
  const [open, setOpen] = useState(false);
  const snoozed = useRef<Record<string, number>>({});
  const first = useRef(true);
  const lastId = useRef(activeVehicle.id);

  // Only a change of vehicle opens it, not the first draw of Home.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (lastId.current === activeVehicle.id) return;
    lastId.current = activeVehicle.id;
    const st = next?.reminder.state;
    const quiet = (snoozed.current[activeVehicle.id] ?? 0) > Date.now();
    setOpen(!hold && !!st && st !== 'ok' && !quiet);
  }, [activeVehicle.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const state = next?.reminder.state;
  if (!next || !state) return null;
  const days = next.reminder.daysLeft;
  const km = next.reminder.kmLeft;
  const when =
    days !== undefined && days > 0 ? `දින ${days} කින්` : days !== undefined && days < 0 ? `දින ${-days} කට පෙර` : days === 0 ? 'අද' : km !== undefined ? `${Math.abs(km)} km ${km >= 0 ? 'කින්' : 'කට පෙර'}` : '';
  const last = records[0];
  const close = () => setOpen(false);
  return (
    <Modal visible={open && !hold} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityLabel="Next service reminder">
          <View style={styles.who}>
            <Text style={styles.name} numberOfLines={1}>{activeVehicle.name}</Text>
            <LkPlate plate={activeVehicle.registrationNo || activeVehicle.plate} small />
          </View>
          <View style={styles.head}>
            <Text style={styles.label}>ඊළඟ සර්විස් එක</Text>
            <View style={[styles.pill, { backgroundColor: `${TONE[state]}22` }]}>
              <Text style={[styles.pillText, { color: TONE[state] }]}>{WORD[state]}</Text>
            </View>
          </View>
          <Text style={[styles.big, { color: TONE[state] }]}>
            {when}
            {days !== undefined && km !== undefined ? <Text style={styles.sub}>  ·  {Math.abs(km)} km</Text> : null}
          </Text>
          {!!last && <Text style={styles.sub}>අවසන් සර්විස්: {formatDate(last.at)}</Text>}
          <View style={styles.actions}>
            <View style={styles.flex1}>
              <FlowButton
                label="පසුව සිහිකරන්න"
                variant="ghost"
                onPress={() => {
                  snoozed.current[activeVehicle.id] = Date.now() + SNOOZE_MS;
                  close();
                }}
                a11y="Remind me later"
              />
            </View>
            <View style={styles.flex1}>
              <FlowButton label="වෙන් කරන්න ›" onPress={() => { close(); onBook(); }} a11y="Book the service" />
            </View>
          </View>
          <Pressable onPress={close} hitSlop={8} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    backdrop: { flex: 1, backgroundColor: Colors.overlay, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
    card: { width: '100%', maxWidth: 380, gap: 4, padding: 18, borderRadius: 26, backgroundColor: Colors.bgCard },
    who: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 34, marginBottom: 6 },
    name: { flexShrink: 1, fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
    label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    pill: { paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center' },
    pillText: { fontSize: 12.5, fontFamily: FONTS.bodyBold },
    big: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold },
    sub: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
    closeBtn: { position: 'absolute', top: 12, right: 12, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    closeText: { fontSize: 12, color: Colors.textMain },
  })
);
