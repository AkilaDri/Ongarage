import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ActionButton, Colors, FONTS, Sheet, navy, softFill, themedStyles } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';
import { DEFAULT_WEEK, VEHICLE_TYPES, WEEKDAYS, hourText, summariseWeek } from '../constants/profileOptions';

/** Opening hours per day, the vehicle types served, and the publish switch. Saving goes live at once (no approval step yet). */
export const ProfilePublishSheet: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const { profile, updateProfile, notify } = useGarage();
  const [week, setWeek] = useState(DEFAULT_WEEK);
  const [types, setTypes] = useState<string[]>([]);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setWeek(profile.weekHours ?? DEFAULT_WEEK);
    setTypes(profile.vehicleTypes ?? VEHICLE_TYPES.map((t) => t.id));
    setLive(!!profile.published);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const patchDay = (i: number, p: Partial<(typeof week)[number]>) => setWeek((w) => w.map((d, k) => (k === i ? { ...d, ...p } : d)));
  const step = (i: number, key: 'from' | 'to', by: number) => {
    const d = week[i];
    const v = d[key] + by;
    if (key === 'from' ? v < 5 || v >= d.to : v > 23 || v <= d.from) return;
    patchDay(i, { [key]: v });
  };
  const save = () => {
    updateProfile({ weekHours: week, openHours: summariseWeek(week), vehicleTypes: types, published: live });
    notify({ icon: live ? '🚀' : '💾', title: live ? 'පැතිකඩ පළ කළා' : 'පැතිකඩ සුරැකුවා', body: live ? 'වාහන හිමියන්ට දැන් ඔබගේ ගරාජය පෙනේ.' : 'පැතිකඩ සඟවා ඇත — වාහන හිමියන්ට නොපෙනේ.', tone: 'success' });
    onClose();
  };

  return (
    <Sheet visible={visible} title="පැතිකඩ පළ කිරීම" onClose={onClose} footer={<ActionButton label="සුරකින්න" icon="💾" variant="success" compact onPress={save} />}>
      <View style={styles.rowBetween}>
        <View style={styles.flex1}>
          <Text style={styles.title}>වාහන හිමියන්ට පෙන්වන්න</Text>
          <Text style={styles.sub}>{live ? 'සුරැකූ විට වහාම පෙනේ.' : 'සඟවා ඇත.'}</Text>
        </View>
        <Switch value={live} onValueChange={setLive} trackColor={{ false: Colors.subtleBorder, true: Colors.success }} thumbColor="#ffffff" accessibilityLabel="Publish profile switch" />
      </View>

      <Text style={styles.title}>සේවය කරන වාහන</Text>
      <View style={styles.chips}>
        {VEHICLE_TYPES.map((t) => {
          const on = types.includes(t.id);
          return (
            <Pressable key={t.id} style={[styles.chip, on && styles.chipOn]} onPress={() => setTypes((x) => (on ? x.filter((k) => k !== t.id) : [...x, t.id]))} accessibilityLabel={`Vehicle ${t.label}`} accessibilityState={{ checked: on }}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.title}>විවෘත වේලාවන්</Text>
      {week.map((d, i) => (
        <View key={i} style={styles.day}>
          <Switch value={d.open} onValueChange={(v) => patchDay(i, { open: v })} trackColor={{ false: Colors.subtleBorder, true: Colors.success }} accessibilityLabel={`Open ${WEEKDAYS[i]}`} />
          <Text style={[styles.dayName, !d.open && styles.off]}>{WEEKDAYS[i]}</Text>
          {d.open ? (
            <View style={styles.times}>
              <Stepper label={hourText(d.from)} onMinus={() => step(i, 'from', -1)} onPlus={() => step(i, 'from', 1)} a11y={`${WEEKDAYS[i]} opens`} />
              <Text style={styles.sub}>–</Text>
              <Stepper label={hourText(d.to)} onMinus={() => step(i, 'to', -1)} onPlus={() => step(i, 'to', 1)} a11y={`${WEEKDAYS[i]} closes`} />
            </View>
          ) : (
            <Text style={[styles.sub, styles.times]}>වසා ඇත</Text>
          )}
        </View>
      ))}
    </Sheet>
  );
};

const Stepper: React.FC<{ label: string; onMinus: () => void; onPlus: () => void; a11y: string }> = ({ label, onMinus, onPlus, a11y }) => (
  <View style={styles.stepper}>
    <Pressable onPress={onMinus} hitSlop={4} style={styles.stepBtn} accessibilityLabel={`${a11y} earlier`}><Text style={styles.stepText}>−</Text></Pressable>
    <Text style={styles.stepLabel}>{label}</Text>
    <Pressable onPress={onPlus} hitSlop={4} style={styles.stepBtn} accessibilityLabel={`${a11y} later`}><Text style={styles.stepText}>+</Text></Pressable>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 6 },
    sub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, height: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: softFill() },
    chipOn: { backgroundColor: navy() },
    chipText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
    day: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, minHeight: 56, paddingVertical: 4 },
    dayName: { width: 88, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    off: { color: Colors.textMuted },
    times: { flexGrow: 1, flexBasis: 180, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    stepBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    stepText: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    stepLabel: { minWidth: 64, textAlign: 'center', fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
  })
);
