import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, EmptyState, FONTS, navy, pageHeaderBlue, softCard, softFill, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../components/HomeHeaderButtons';
import { useGarage } from '../context/GarageContext';
import { formatDate } from '../utils/format';

/** One customer the garage has finished work for, with the vehicle they last brought in. */
export type CustomerRow = {
  name: string;
  vehicle: string;
  plate: string;
  jobs: number;
  lastVisit: number;
};

/** A customer comes back when the garage has finished 2 or more jobs for them. */
const RETURNING_JOBS = 2;

const normalise = (s: string) => s.replace(/\s+/g, '').toUpperCase();

/**
 * Customers and vehicles: one row per customer name, built from the garage's bookings (completed jobs count; cancelled ones do not). A customer
 * appears after their first completed job. Search matches the customer's name or the vehicle plate. Rows are plain (no detail screen yet).
 */
export const CustomersScreen: React.FC = () => {
  const { bookings } = useGarage();
  const [query, setQuery] = useState('');

  const rows = useMemo<CustomerRow[]>(() => {
    const byName = new Map<string, { jobs: number; lastVisit: number; latestAt: number; vehicle: string; plate: string }>();
    for (const b of bookings) {
      if (b.status === 'cancelled') continue;
      const key = b.customer.name;
      const entry = byName.get(key) ?? { jobs: 0, lastVisit: 0, latestAt: -Infinity, vehicle: '', plate: '' };
      // The vehicle from the customer's most recent booking.
      if (b.scheduledAt >= entry.latestAt) {
        entry.latestAt = b.scheduledAt;
        entry.vehicle = b.vehicle.name;
        entry.plate = b.vehicle.plate;
      }
      if (b.status === 'completed') {
        entry.jobs += 1;
        entry.lastVisit = Math.max(entry.lastVisit, b.completedAt ?? b.scheduledAt);
      }
      byName.set(key, entry);
    }
    return Array.from(byName.entries())
      .filter(([, e]) => e.jobs > 0)
      .map(([name, e]) => ({ name, vehicle: e.vehicle, plate: e.plate, jobs: e.jobs, lastVisit: e.lastVisit }))
      .sort((a, b) => b.lastVisit - a.lastVisit);
  }, [bookings]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? rows.filter((r) => r.name.toLowerCase().includes(q) || normalise(r.plate).includes(normalise(q)))
    : rows;

  return (
    <View style={styles.flex1}>
      <View style={styles.band}>
        <HomeHeaderButtons onLight />
        <Text style={styles.title}>ගනුදෙනුකරුවන් සහ වාහන</Text>
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="නම හෝ වාහන අංකය සොයන්න"
          placeholderTextColor={Colors.textMuted}
          accessibilityLabel="Search customers or vehicle plate"
          autoCorrect={false}
          autoCapitalize="characters"
          returnKeyType="search"
        />
      </View>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {rows.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="👥" title="තවම ගනුදෙනුකරුවන් නැත" text="පළමු රැකියාව සම්පූර්ණ කළ පසු, පාරිභෝගිකයා සහ ඔවුන්ගේ වාහනය මෙහි දිස්වේ." />
          </View>
        ) : shown.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="🔍" title="සෙවුමට ගැලපෙන කිසිවක් නැත" text="නම හෝ වාහන අංකය නැවත පරීක්ෂා කරන්න." />
          </View>
        ) : (
          <View style={styles.list}>
            {shown.map((r) => (
              <View key={r.name} style={styles.row}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{r.name.charAt(0)}</Text>
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
                  <Text style={styles.vehicle} numberOfLines={1}>{r.vehicle} · {r.plate}</Text>
                  <Text style={styles.meta}>රැකියා {r.jobs} · අවසාන පැමිණීම {formatDate(r.lastVisit)}</Text>
                </View>
                {r.jobs >= RETURNING_JOBS && (
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>නැවත එන්න ඕනේ</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, gap: 8, backgroundColor: pageHeaderBlue().from },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff', marginTop: 8 },
    search: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, backgroundColor: '#ffffff', fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    body: { padding: 16, paddingBottom: 32 },
    list: { gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16, minHeight: 72, ...softCard() },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: softFill(), alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: navy() },
    rowBody: { flex: 1, gap: 4 },
    name: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    vehicle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    meta: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: softFill() },
    pillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: navy() },
    emptyWrap: { borderRadius: 22, ...softCard() },
  })
);
