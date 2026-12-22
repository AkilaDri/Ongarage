import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ago, Colors, countdown, FONTS, LkPlate, themedStyles, type ShopOffer } from '@ongarage/shared';
import type { MartEnquiry } from '../../../context/MartContext';
import { txnId } from '../../../utils/txn';
import { pageBg } from '../../../utils/material';
import { MART_FOREST } from '../martPalette';

const timeLeft = (ms: number) => {
  const days = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return days > 0 ? `දින ${days} ක් පැය ${h}` : h > 0 ? `පැය ${h} ක් ${m} මිනි.` : `මිනි. ${Math.max(1, m)}`;
};

/**
 * One part request in full, as the owner app lays it out: the part and vehicle, time left, how many shops have / don't have / are still looking,
 * then the shops' offer cards (passed in, the same ones as the list) cheapest first. Full screen.
 */
export const RequestDetailView: React.FC<{
  item: MartEnquiry | null;
  now: number;
  have: ShopOffer[];
  all: ShopOffer[];
  open: boolean;
  asRows: boolean;
  onToggleRows: () => void;
  renderOffer: (o: ShopOffer) => React.ReactNode;
  onClose: () => void;
}> = ({ item, now, have, all, open, asRows, onToggleRows, renderOffer, onClose }) => {
  if (!item) return null;
  const e = item.enquiry;
  const brief = e.briefs[0];
  const left = e.quoteUntil - now;
  const answered = new Set(all.map((o) => o.shop.id));
  const haveIds = new Set(have.map((o) => o.shop.id));
  const none = [...answered].filter((id) => !haveIds.has(id) && !all.some((o) => o.shop.id === id && o.reply === 'check')).length;
  const waiting = Math.max(0, item.askedShopIds.length - answered.size) + [...answered].filter((id) => !haveIds.has(id) && all.some((o) => o.shop.id === id && o.reply === 'check')).length;
  const shops = new Set(have.map((o) => o.shop.id)).size;
  const kind = brief.partType === 'GarageChoice' ? 'ඕනෑම වර්ගයක්' : brief.partType;
  const status = e.status === 'cancelled' ? 'අවලංගු කළා' : 'කල් ඉකුත් විය';
  const urgent = left < 3600000;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable style={styles.iconBtn} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close details">
            <Text style={styles.close}>✕</Text>
          </Pressable>
          <Text style={styles.headerTitle}>ඉල්ලීම් විස්තර</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.head}>
              <View style={styles.picture}>
                <Text style={styles.pictureIcon}>🔩</Text>
              </View>
              <View style={styles.flex1}>
                <Text style={styles.name}>{brief.name}{brief.qty > 1 ? ` ×${brief.qty}` : ''}</Text>
                <Text style={styles.meta}>{ago(now - e.createdAt)} පළ කළා</Text>
              </View>
            </View>
            <View style={styles.softBox}>
              <Text style={styles.problem}>{`වර්ගය: ${[kind, brief.partNo ? `කොටස් අංකය ${brief.partNo}` : '', brief.note ?? ''].filter(Boolean).join(' · ')}`}</Text>
              <View style={styles.vehicleRow}>
                <LkPlate plate={brief.vehicle.plate} small />
                <Text style={styles.vehicleName}>{brief.vehicle.name}</Text>
              </View>
            </View>
            <Text selectable style={styles.tag} accessibilityLabel={`Transaction ${txnId('REQ', e.batchId ?? e.id)}`}>🧾 {txnId('REQ', e.batchId ?? e.id)}</Text>
          </View>

          <View style={styles.timeRow}>
            {open ? (
              <View style={[styles.chip, urgent && styles.chipRed]} accessibilityLabel="Time left for offers">
                <Text style={[styles.chipText, urgent && styles.chipTextRed]}>⏱️ {left >= 86400000 ? timeLeft(left) : countdown(left)} ඉතිරියි</Text>
              </View>
            ) : (
              <View style={[styles.chip, styles.chipRed]} accessibilityLabel="Request ended">
                <Text style={[styles.chipText, styles.chipTextRed]}>✕ {status}</Text>
              </View>
            )}
            {open && shops > 1 && (
              <Pressable style={styles.rowsBtn} onPress={onToggleRows} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: asRows }} accessibilityLabel={asRows ? 'Show the offers in the details as cards' : 'Show the offers in the details as rows'}>
                <Text style={styles.rowsGlyph}>{asRows ? '▤' : '☰'}</Text>
              </Pressable>
            )}
          </View>

          {open && item.askedShopIds.length > 0 && (
            <View style={styles.counts} accessibilityLabel="Answers so far">
              <View style={[styles.count, styles.countGood]}><Text style={[styles.countText, { color: Colors.successText }]} numberOfLines={1}>✓ {shops} ඇත</Text></View>
              <View style={[styles.count, styles.countBad]}><Text style={[styles.countText, { color: Colors.errorText }]} numberOfLines={1}>✕ {none} නැත</Text></View>
              <View style={styles.count}><Text style={styles.countText} numberOfLines={1}>⌛ {waiting} බලමින්</Text></View>
            </View>
          )}
          {open && have.length > 0 && <Text style={styles.countLabel} accessibilityRole="header">{`වෙළඳසැල් ${shops}ක ළඟ ඇත · තෝරන්න`}</Text>}
          {open && have.length === 0 && (
            <View style={styles.wait}>
              <View style={styles.dot} />
              <Text style={styles.waitText}>{item.askedShopIds.length ? `වෙළඳසැල් ${item.askedShopIds.length}කට යැව්වා. පිළිතුරු එනතෙක් රැඳී\u00a0සිටී.` : 'පිළිතුරු එනතෙක් රැඳී\u00a0සිටී.'}</Text>
            </View>
          )}
          {have.map((o) => renderOffer(o))}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    root: { flex: 1, backgroundColor: pageBg() },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, minHeight: 56, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
    iconBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    close: { fontSize: 20, color: Colors.textMain },
    headerTitle: { flex: 1, fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.textMain },
    body: { paddingHorizontal: 8, paddingTop: 16, gap: 12, paddingBottom: 32 },
    card: { gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 26, borderWidth: 1, borderColor: '#f3f4f6', backgroundColor: '#ffffff', shadowColor: MART_FOREST, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.16, shadowRadius: 22, elevation: 6 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    picture: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    pictureIcon: { fontSize: 22 },
    name: { fontSize: 17, lineHeight: 23, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    softBox: { gap: 10, padding: 12, borderRadius: 22, backgroundColor: '#f1f1f2' },
    problem: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    vehicleName: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    tag: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden', fontSize: 10, fontFamily: FONTS.bodySemiBold, letterSpacing: 0.4, color: Colors.textMuted, backgroundColor: Colors.subtleFill },
    timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    chip: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(245, 158, 11, 0.16)' },
    chipRed: { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
    chipText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#b45309' },
    chipTextRed: { color: '#b91c1c' },
    rowsBtn: { width: 40, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    rowsGlyph: { fontSize: 20, lineHeight: 24, color: Colors.textMain },
    counts: { flexDirection: 'row', gap: 8 },
    count: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderRadius: 18, backgroundColor: Colors.subtleFill },
    countGood: { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
    countBad: { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
    countText: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    countLabel: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 6 },
    wait: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.warning },
    waitText: { flex: 1, fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
  }),
);
