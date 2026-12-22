import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, GARAGE_CLOSE_HOUR, GARAGE_OPEN_HOUR, getThemeMode, themedStyles } from '@ongarage/shared';
import { formatTime, isSameDay } from '../utils/format';
import type { Booking } from '../types';

const DAY = 24 * 60 * 60 * 1000;
const DAYS = 6;
const KIND_COLOR = { sos: '#d92d20', direct: '#1c69d4', bid: '#d97706' } as const;
const WEEKDAY = ['ඉරිදා', 'සඳුදා', 'අඟහ', 'බදාදා', 'බ්‍රහස්', 'සිකුරා', 'සෙන'];

/**
 * The Schedule's day plan: six days in a strip (each with the number of jobs), a day or week toggle, and for the chosen day every working hour as a row — a job
 * in its hour (colour by kind: SOS red, booked blue, bid amber; tap opens it) or a free hour with "add booking".
 */
export const DayPlanner: React.FC<{ bookings: Booking[]; onOpen: (id: string) => void; onAdd: (at: number) => void }> = ({ bookings, onOpen, onAdd }) => {
  const [mode, setMode] = useState<'day' | 'week'>('day');
  const [pick, setPick] = useState(0);
  const today = new Date().setHours(0, 0, 0, 0);
  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => today + i * DAY), [today]);
  const open = bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled');
  const onDay = (t: number) => open.filter((b) => isSameDay(b.scheduledAt, t)).sort((a, b) => a.scheduledAt - b.scheduledAt);
  const chosen = days[pick];
  const jobs = onDay(chosen);
  // The visible hours start at the day's first booking, so it shows without scrolling (the opening hour when the day is empty).
  const startHour = jobs.length ? Math.min(new Date(jobs[0].scheduledAt).getHours(), GARAGE_CLOSE_HOUR) : GARAGE_OPEN_HOUR;
  const hours = Array.from({ length: GARAGE_CLOSE_HOUR - startHour + 1 }, (_, i) => startHour + i);
  const now = Date.now();

  return (
    <View style={styles.wrap} accessibilityLabel="Day plan">
      <View style={styles.strip}>
        {days.map((d, i) => {
          const n = onDay(d).length;
          const on = i === pick;
          return (
            <Pressable key={d} style={[styles.day, on && styles.dayOn]} onPress={() => setPick(i)} accessibilityLabel={`Day ${new Date(d).getDate()}`}>
              <Text style={[styles.dayName, on && styles.dayTextOn]}>{i === 0 ? 'අද' : WEEKDAY[new Date(d).getDay()]}</Text>
              <Text style={[styles.dayNum, on && styles.dayTextOn]}>{new Date(d).getDate()}</Text>
              <View style={[styles.dot, { backgroundColor: n ? (on ? '#ffffff' : '#1c69d4') : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.toggle}>
        {(['day', 'week'] as const).map((m) => (
          <Pressable key={m} style={[styles.toggleBtn, mode === m && styles.toggleOn]} onPress={() => setMode(m)} accessibilityLabel={m === 'day' ? 'Day view' : 'Week view'}>
            <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>{m === 'day' ? 'දිනය' : 'සතිය'}</Text>
          </Pressable>
        ))}
      </View>
      {mode === 'week' ? (
        days.map((d, i) => {
          const list = onDay(d);
          return (
            <Pressable key={d} style={styles.weekRow} onPress={() => { setPick(i); setMode('day'); }} accessibilityLabel={`Open day ${new Date(d).getDate()}`}>
              <Text style={styles.weekDay}>{i === 0 ? 'අද' : WEEKDAY[new Date(d).getDay()]} · {new Date(d).getDate()}</Text>
              <Text style={styles.weekCount}>{list.length ? `රැකියා ${list.length}` : 'නිදහස්'}</Text>
            </Pressable>
          );
        })
      ) : (
        hours.map((h) => {
          const at = chosen + h * 60 * 60 * 1000;
          const here = jobs.filter((b) => new Date(b.scheduledAt).getHours() === h);
          return (
            <View key={h} style={styles.hourRow}>
              <Text style={styles.hour}>{formatTime(at)}</Text>
              <View style={styles.slot}>
                {here.map((b) => (
                  <Pressable key={b.id} style={[styles.job, { borderLeftColor: KIND_COLOR[b.source] }]} onPress={() => onOpen(b.id)} accessibilityLabel={`${b.title} ${b.customer.name}`}>
                    <Text style={styles.jobTitle} numberOfLines={1}>{b.title}</Text>
                    <Text style={styles.jobSub} numberOfLines={1}>{b.customer.name} · {b.vehicle.plate}</Text>
                  </Pressable>
                ))}
                {!here.length && at > now && (
                  <Pressable style={styles.free} onPress={() => onAdd(at)} accessibilityLabel={`Add booking ${formatTime(at)}`}>
                    <Text style={styles.freeText}>+ වෙන් කිරීමක් එක් කරන්න</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 10, padding: 12, borderRadius: 12, backgroundColor: Colors.subtleFill },
    strip: { flexDirection: 'row', gap: 6 },
    day: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, borderRadius: 12, backgroundColor: Colors.bgCard },
    dayOn: { backgroundColor: '#0e2a5c' },
    dayName: { fontSize: 11, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    dayNum: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    dayTextOn: { color: '#ffffff' },
    dot: { width: 5, height: 5, borderRadius: 3 },
    toggle: { flexDirection: 'row', alignSelf: 'flex-start', gap: 6 },
    toggleBtn: { paddingHorizontal: 14, height: 32, justifyContent: 'center', borderRadius: 16, backgroundColor: Colors.bgCard },
    toggleOn: { backgroundColor: '#0e2a5c' },
    toggleText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    toggleTextOn: { color: '#ffffff' },
    hourRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    hour: { width: 62, paddingTop: 10, fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    slot: { flex: 1, gap: 6 },
    job: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderLeftWidth: 4, backgroundColor: Colors.bgCard },
    jobTitle: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    jobSub: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    free: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#cbd5e1' },
    freeText: { fontSize: 12, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    weekRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, height: 44, borderRadius: 10, backgroundColor: Colors.bgCard },
    weekDay: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    weekCount: { fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
  })
);
