import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, Colors, EmptyState, Sheet, FONTS, navy, softCard, softFill, themedStyles } from '@ongarage/shared';
import { PageBand } from '../components/PageBand';
import { useGarage } from '../context/GarageContext';
import { CustomerHistoryList } from '../components/CustomerHistory';
import { NewBookingSheet } from '../components/NewBookingSheet';
import type { Customer } from '../types';

/** One customer the garage has finished work for, with the vehicle they last brought in. */
export type CustomerRow = {
  name: string;
  vehicle: string;
  plate: string;
  customer: Customer;
  jobs: number;
  lastVisit: number;
};

/** A customer comes back when the garage has finished 2 or more jobs for them. */
const RETURNING_JOBS = 2;

/** A customer is due for a service when their last completed job here was more than this many days ago (the garage's own history; no vehicle-specific interval is stored yet). */
const DUE_DAYS = 30;
const isDue = (r: { lastVisit: number }) => Date.now() - r.lastVisit > DUE_DAYS * 86400000;

/** "අද", "දින 3 කට පෙර", "මාස 5 කට පෙර": how long ago a customer last came, as the garage would say it. */
const agoText = (t: number) => {
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return 'අද';
  if (days < 30) return `දින ${days} කට පෙර`;
  return `මාස ${Math.floor(days / 30)} කට පෙර`;
};

const normalise = (s: string) => s.replace(/\s+/g, '').toUpperCase();

/**
 * Customers and vehicles: one row per customer name, built from the garage's bookings (completed jobs count; cancelled ones do not). A customer
 * appears after their first completed job. Search matches the customer's name or the vehicle plate. Rows are plain (no detail screen yet).
 */
export const CustomersScreen: React.FC = () => {
  const { bookings } = useGarage();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'regular' | 'due'>('all');
  const [open, setOpen] = useState<CustomerRow | null>(null);
  const [bookAt, setBookAt] = useState<number | null>(null);

  const rows = useMemo<CustomerRow[]>(() => {
    const byName = new Map<string, { jobs: number; lastVisit: number; latestAt: number; vehicle: string; plate: string; customer: Customer }>();
    for (const b of bookings) {
      if (b.status === 'cancelled') continue;
      const key = b.customer.name;
      const entry = byName.get(key) ?? { jobs: 0, lastVisit: 0, latestAt: -Infinity, vehicle: '', plate: '', customer: b.customer };
      // The vehicle from the customer's most recent booking.
      if (b.scheduledAt >= entry.latestAt) {
        entry.latestAt = b.scheduledAt;
        entry.vehicle = b.vehicle.name;
        entry.plate = b.vehicle.plate;
        entry.customer = b.customer;
      }
      if (b.status === 'completed') {
        entry.jobs += 1;
        entry.lastVisit = Math.max(entry.lastVisit, b.completedAt ?? b.scheduledAt);
      }
      byName.set(key, entry);
    }
    return Array.from(byName.entries())
      .filter(([, e]) => e.jobs > 0)
      .map(([name, e]) => ({ name, vehicle: e.vehicle, plate: e.plate, customer: e.customer, jobs: e.jobs, lastVisit: e.lastVisit }))
      .sort((a, b) => b.lastVisit - a.lastVisit);
  }, [bookings]);

  const q = query.trim().toLowerCase();
  const count = (id: 'all' | 'regular' | 'due') => (id === 'all' ? rows : id === 'regular' ? rows.filter((r) => r.jobs >= RETURNING_JOBS) : rows.filter(isDue)).length;
  const pool = tab === 'regular' ? rows.filter((r) => r.jobs >= RETURNING_JOBS) : tab === 'due' ? rows.filter(isDue) : rows;
  const shown = q
    ? pool.filter((r) => r.name.toLowerCase().includes(q) || normalise(r.plate).includes(normalise(q)))
    : pool;

  return (
    <View style={styles.flex1}>
      <PageBand title="ගනුදෙනුකරුවන්" />
      <View style={styles.searchWrap}>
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
      <View style={styles.tabs}>
        {([['all', 'සියල්ල'], ['due', 'නැවත එන්න'], ['regular', 'නිතර එන']] as const).map(([id, label]) => (
          <Pressable key={id} style={[styles.tab, tab === id && styles.tabOn]} onPress={() => setTab(id)} accessibilityLabel={`Show ${label}`}>
            <Text style={[styles.tabText, tab === id && styles.tabTextOn]}>{label} {count(id)}</Text>
          </Pressable>
        ))}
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
              <Pressable key={r.name} style={styles.row} onPress={() => setOpen(r)} accessibilityLabel={`Open ${r.name}`}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{r.name.charAt(0)}</Text>
                </View>
                <View style={styles.rowBody}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
                  </View>
                  <Text style={styles.vehicle} numberOfLines={1}>{r.vehicle} · {r.plate}</Text>
                  <Text style={styles.meta} numberOfLines={1}>අවසන් වරට: {agoText(r.lastVisit)}</Text>
                  <View style={styles.tagRow}>
                    {isDue(r) && (
                      <View style={styles.duePill}>
                        <Text style={styles.duePillText}>සර්විස් කාලය</Text>
                      </View>
                    )}
                    <Text style={styles.meta}>රැකියා {r.jobs}</Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      <Sheet
        visible={!!open}
        title={open?.name ?? ''}
        subtitle={open ? `${open.vehicle} · ${open.plate}` : undefined}
        onClose={() => setOpen(null)}
        footer={
          <ActionButton
            label="නව වෙන් කිරීමක්"
            icon="📅"
            variant="success"
            compact
            onPress={() => {
              const t = new Date();
              t.setDate(t.getDate() + 1);
              t.setHours(10, 0, 0, 0);
              setBookAt(t.getTime());
            }}
          />
        }
      >
        {!!open && (
          <>
            <View style={styles.actions}>
              <Pressable style={styles.callRow} onPress={() => Linking.openURL(`tel:${open.customer.phone}`)} accessibilityLabel={`Call ${open.name}`}>
                <Text style={styles.callText}>📞 {open.customer.phone}</Text>
              </Pressable>
              <Pressable style={styles.msgBtn} onPress={() => Linking.openURL(`sms:${open.customer.phone}`)} accessibilityLabel={`Message ${open.name}`}>
                <Text style={styles.callText}>💬 පණිවිඩය</Text>
              </Pressable>
            </View>
            <CustomerHistoryList customer={open.customer} />
          </>
        )}
      </Sheet>
      <NewBookingSheet at={bookAt} onClose={() => { setBookAt(null); setOpen(null); }} prefill={open ? { name: open.name, phone: open.customer.phone, plate: open.plate, vehicle: open.vehicle } : null} />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    searchWrap: { paddingHorizontal: 16, paddingTop: 16 },
    search: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, backgroundColor: '#ffffff', fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    actions: { flexDirection: 'row', gap: 8 },
    msgBtn: { height: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, backgroundColor: softFill() },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    body: { padding: 16, paddingBottom: 32 },
    list: { gap: 12 },
    tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 12 },
    tab: { flexGrow: 1, flexShrink: 0, paddingHorizontal: 12, alignItems: 'center', height: 44, justifyContent: 'center', borderRadius: 22, backgroundColor: softFill() },
    tabOn: { backgroundColor: navy() },
    tabText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    tabTextOn: { color: '#ffffff' },
    callRow: { flex: 1, height: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, backgroundColor: softFill() },
    callText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16, minHeight: 72, ...softCard() },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: softFill(), alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: navy() },
    rowBody: { flex: 1, gap: 4 },
    name: { flexShrink: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    vehicle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    meta: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    tagRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    duePill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    duePillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.warning },
    pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: softFill() },
    pillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: navy() },
    emptyWrap: { borderRadius: 22, ...softCard() },
  })
);
