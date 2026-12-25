import { ActionButton, EmptyState, CalendarGridIcon, Icon, pageHeaderBlue, type IconName } from '@ongarage/shared';
import { earnedOf } from '../utils/income';
import { PageBand } from './PageBand';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, monthKey, themedStyles } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';
import { EarningsSummaryCard } from './EarningsSummaryCard';
import { useParts } from '../context/PartsContext';
import { ONGARAGE_COMMISSION_PERCENT } from '../constants/commission';
import { ReceivablesCard } from './ReceivablesCard';
import { formatDate, formatTime, money } from '../utils/format';

export type Kind = 'job' | 'ongarage' | 'onmart';
export type Txn = { id: string; at: number; kind: Kind; icon: string; title: string; sub: string; amount: number; note?: string; noteGood?: boolean };
type Filter = 'all' | Kind;

type MoneyTab = 'income' | 'owed' | 'txns';
const TABS: { id: MoneyTab; label: string; icon: IconName }[] = [
  { id: 'income', label: 'සාරාංශය', icon: 'check-circle' },
  { id: 'owed', label: 'ලැබිය යුතු', icon: 'clock' },
  { id: 'txns', label: 'ගනුදෙනු', icon: 'inbox' },
];
const DAY = 24 * 60 * 60 * 1000;

const FILTERS: { id: Filter; label: string; icon: IconName }[] = [
  { id: 'all', label: 'සියල්ල', icon: 'inbox' },
  { id: 'job', label: 'ආදායම', icon: 'check-circle' },
  { id: 'ongarage', label: 'OnGarage', icon: 'tag' },
  { id: 'onmart', label: 'OnMart', icon: 'clock' },
];

/** Every money movement of this garage, newest first: finished jobs, the commission to OnGarage on each, the commissions OnMart's shops owe. */
export const useGarageTxns = (): Txn[] => {
  const { bookings } = useGarage();
  const { referrals, settled } = useParts();
  return useMemo(() => {
    const out: Txn[] = [];
    for (const b of bookings) {
      if (b.status === 'completed') {
        const at = b.completedAt ?? b.scheduledAt;
        out.push({ id: `job-${b.id}`, at, kind: 'job', icon: '💰', title: b.title, sub: `${b.customer.name} · ${b.vehicle.plate}`, amount: earnedOf(b) });
        out.push({
          id: `fee-${b.id}`,
          at,
          kind: 'ongarage',
          icon: '🏢',
          title: `OnGarage කොමිස් (${ONGARAGE_COMMISSION_PERCENT}%)`,
          sub: b.title,
          amount: -Math.round((earnedOf(b) * ONGARAGE_COMMISSION_PERCENT) / 100),
        });
      } else if (b.status === 'cancelled' && b.cancelled?.compensation) {
        out.push({ id: `comp-${b.id}`, at: b.cancelled.at, kind: 'job', icon: '🛡️', title: `වන්දිය · ${b.title}`, sub: b.customer.name, amount: b.cancelled.compensation });
      }
    }
    for (const r of referrals) {
      if (!r.commission) continue;
      const at = r.jobClosedAt ?? r.recommendedAt;
      const got = !!settled[`${monthKey(at)}:${r.shop.id}`];
      out.push({ id: `ref-${r.id}`, at, kind: 'onmart', icon: '🏪', title: `OnMart කොමිස් · ${r.shop.name}`, sub: r.partName, amount: r.commission, note: got ? 'ලැබුණා' : 'ලැබිය යුතුයි', noteGood: got });
    }
    return out.sort((a, b) => b.at - a.at);
  }, [bookings, referrals, settled]);
};

/**
 * Every money movement of this garage in one list, newest first: what the finished jobs earned, the commission it pays OnGarage on each of them,
 * and the commission OnMart's shops owe it for the parts it sent customers to buy. The Schedule page's second title.
 */
export const GarageActivityView: React.FC<{ onOpenCalendar?: () => void }> = ({ onOpenCalendar }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [tab, setTab] = useState<MoneyTab>('income');
  const [range, setRange] = useState<'week' | 'month'>('week');
  const { bookings, notify } = useGarage();
  const owed = bookings.filter((b) => b.status === 'completed' && (b.progress?.payment?.balance ?? 0) > 0);
  const owedTotal = owed.reduce((n, b) => n + (b.progress?.payment?.balance ?? 0), 0);
  // Bars: the last 7 days one bar each, or the last 4 weeks one bar each, of what finished jobs earned.
  const bars = useMemo(() => {
    const n = range === 'week' ? 7 : 4;
    const size = range === 'week' ? DAY : 7 * DAY;
    const end = new Date().setHours(23, 59, 59, 999);
    return Array.from({ length: n }, (_, i) => {
      const to = end - (n - 1 - i) * size;
      const from = to - size;
      const value = bookings.filter((b) => b.status === 'completed' && (b.completedAt ?? b.scheduledAt) > from && (b.completedAt ?? b.scheduledAt) <= to).reduce((m, b) => m + earnedOf(b), 0);
      const d = new Date(to);
      return { value, label: range === 'week' ? `${d.getDate()}` : `සති ${i + 1}` };
    });
  }, [bookings, range]);
  const top = Math.max(1, ...bars.map((b) => b.value));

  const txns = useGarageTxns();

  const sum = (k: Kind) => txns.filter((t) => t.kind === k).reduce((n, t) => n + t.amount, 0);
  const income = sum('job');
  const toOnGarage = sum('ongarage');
  const fromOnMart = sum('onmart');
  const list = filter === 'all' ? txns : txns.filter((t) => t.kind === filter);

  return (
    <ScrollView style={styles.flex1} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
      <View style={styles.bandWrap}>
        <PageBand
          title="ආදායම සහ ගෙවීම්"
          right={
            <Pressable onPress={onOpenCalendar} hitSlop={8} accessibilityRole="button" accessibilityLabel="Open transactions calendar">
              <CalendarGridIcon size={28} color="#ffffff" />
            </Pressable>
          }
        />
      </View>
      <View style={styles.tabTrack}>
        {TABS.map((f) => {
          const on = tab === f.id;
          return (
            <Pressable key={f.id} style={[styles.tabChip, on && styles.tabChipOn]} onPress={() => setTab(f.id)} accessibilityRole="button" accessibilityLabel={`Show ${f.label}`}>
              <Text style={[styles.tabText, on && styles.tabTextOn]} numberOfLines={1}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {tab === 'income' && (
        <>
      <EarningsSummaryCard />
      <View style={styles.tiles}>
        <Tile label="ආදායම" value={money(income)} color={Colors.successText} />
        <Tile label={`OnGarage කොමිස් · ${ONGARAGE_COMMISSION_PERCENT}%`} value={money(-toOnGarage)} color={Colors.errorText} />
        <Tile label="OnMart කොමිස්" value={money(fromOnMart)} color={getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4'} />
      </View>
      <View style={styles.net}>
        <Text style={styles.netLabel}>ඔබට ඉතිරි වන්නේ</Text>
        <Text style={styles.netValue}>{money(income + toOnGarage + fromOnMart)}</Text>
      </View>
          <View style={styles.chart} accessibilityLabel="Income chart">
            <View style={styles.chartHead}>
              <Text style={styles.title}>ආදායම</Text>
              <View style={styles.filters}>
                {(['week', 'month'] as const).map((r) => (
                  <Pressable key={r} style={[styles.filter, range === r && styles.filterOn]} onPress={() => setRange(r)} accessibilityLabel={r === 'week' ? 'Show week' : 'Show month'}>
                    <Text style={[styles.filterText, range === r && styles.filterTextOn]}>{r === 'week' ? 'සතිය' : 'මාසය'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.bars}>
              {bars.map((b, i) => (
                <View key={i} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { height: `${Math.max(b.value ? 6 : 2, (b.value / top) * 100)}%` }]} />
                  </View>
                  <Text style={styles.barLabel}>{b.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      )}
      {tab === 'owed' && (
        <>
          <View style={styles.net}>
            <Text style={styles.netLabel}>ලබා ගැනීමට ඇති මුළු මුදල</Text>
            <Text style={styles.netValue}>{money(owedTotal)}</Text>
          </View>
          {owed.length === 0 ? (
            <EmptyState icon="💰" title="ලැබිය යුතු මුදල් නැත" text="පාරිභෝගිකයෙක් ඉතිරි මුදල ගෙවන තුරු මෙහි පෙන්වයි." />
          ) : (
            <>
              <ReceivablesCard />
              <ActionButton label={`සියලු දෙනාට මතක් කරන්න (${owed.length})`} onPress={() => notify({ icon: '🔔', title: 'මතක් කිරීම යැවුවා', body: `ගෙවිය යුතු පාරිභෝගිකයන් ${owed.length} දෙනාට මතක් කළා.`, tone: 'primary' })} variant="primary" icon="🔔" />
            </>
          )}
        </>
      )}
      {tab === 'txns' && (
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Pressable key={f.id} style={[styles.filter, filter === f.id && styles.filterOn]} onPress={() => setFilter(f.id)} accessibilityLabel={`Show ${f.label}`}>
              <Text style={[styles.filterText, filter === f.id && styles.filterTextOn]}>{f.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {tab !== 'txns' ? null : list.length === 0 ? (
        <EmptyState icon="🧾" title="ගනුදෙනු නැත" text="ආදායම් සහ කොමිස් ගනුදෙනු මෙහි පෙන්වයි." />
      ) : (
        list.map((t) => (
          <View key={t.id} style={styles.row}>
            <Text style={styles.icon}>{t.icon}</Text>
            <View style={styles.flex1}>
              <Text style={styles.title} numberOfLines={1}>
                {t.title}
              </Text>
              <Text style={styles.sub} numberOfLines={1}>
                {t.sub}
              </Text>
              <Text style={styles.sub}>
                {formatDate(t.at)} · {formatTime(t.at)}
              </Text>
            </View>
            <View style={styles.right}>
              <Text style={[styles.amount, { color: t.amount < 0 ? Colors.errorText : Colors.successText }]}>
                {t.amount < 0 ? '−' : '+'}
                {money(Math.abs(t.amount))}
              </Text>
              {!!t.note && <Text style={[styles.note, { color: t.noteGood ? Colors.successText : Colors.warning }]}>{t.note}</Text>}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

const Tile: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
  <View style={styles.tile}>
    <Text style={[styles.tileValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.tileLabel} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    body: { paddingVertical: 16, paddingHorizontal: 6, gap: 12, paddingBottom: 250 },
    tiles: { flexDirection: 'row', gap: 8 },
    tile: { flex: 1, gap: 2, padding: 12, borderRadius: 12, backgroundColor: Colors.subtleFill },
    tileValue: { fontSize: 15, fontFamily: FONTS.titleBold },
    tileLabel: { fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    net: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, height: 46, borderRadius: 12, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb' },
    netLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4' },
    netValue: { fontSize: 17, fontFamily: FONTS.titleBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4' },
    // The header band is PageBand; the three tabs sit below it as a white pill, as in the mock-up.
    bandWrap: { marginHorizontal: -6, marginTop: -16 },
    tabTrack: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 999, backgroundColor: Colors.bgCard, marginHorizontal: 10 },
    tabChip: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
    tabChipOn: { backgroundColor: pageHeaderBlue().from },
    tabText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    tabTextOn: { color: '#ffffff' },
    chart: { gap: 10, padding: 14, borderRadius: 12, backgroundColor: Colors.subtleFill },
    chartHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 110 },
    barCol: { flex: 1, height: '100%', alignItems: 'center', gap: 4 },
    barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
    bar: { width: '100%', borderRadius: 6, backgroundColor: '#1c69d4' },
    barLabel: { fontSize: 11, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    filters: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    filter: { paddingHorizontal: 14, height: 32, justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0', backgroundColor: Colors.bgCard },
    filterOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb', borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#d2e3fc' },
    filterText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    filterTextOn: { color: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4' },
    empty: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', paddingVertical: 24 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed', backgroundColor: Colors.bgCard },
    icon: { fontSize: 22, width: 30, textAlign: 'center' },
    title: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    sub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
    right: { alignItems: 'flex-end', gap: 2 },
    amount: { fontSize: 15, fontFamily: FONTS.titleBold },
    note: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold },
  })
);
