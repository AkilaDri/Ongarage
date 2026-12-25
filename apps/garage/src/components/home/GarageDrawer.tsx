import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, LevelBadge, navy, softCard, softFill, themedStyles } from '@ongarage/shared';
import { REQUEST_TTL_MS, useGarage } from '../../context/GarageContext';
import { useChat } from '../../context/ChatContext';
import type { HomeDest } from '../../constants/homeLayout';
import { sosTimeLeft } from '../../utils/sosClock';
import { whenText } from '../../utils/homeWhen';
import { DrawerIcon } from './drawerIcons';
import { DRAWER_BOXES, DRAWER_FOOT, DRAWER_ROWS, type DrawerItem } from './drawerItems';

/**
 * The garage's menu: a navy header (photo, name, level), the daily work as four boxes with a live line and a count, the other places as
 * short rows, and Help and Settings pinned at the bottom.
 */
export const GarageDrawer: React.FC<{ visible: boolean; onClose: () => void; onGo: (d: HomeDest) => void; martCount: number }> = ({ visible, onClose, onGo, martCount }) => {
  const { profile, level, rating, reviews, requests, directs, bids, bookings, activeJobs, sosOn } = useGarage();
  const { totalUnread } = useChat();
  // The SOS box counts down, so the menu ticks while it is open.
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!visible) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [visible]);

  const sos = (sosOn ? requests : []).filter((r) => r.requestedAt + REQUEST_TTL_MS > now && r.distanceKm <= profile.coverageKm).sort((a, b) => a.requestedAt - b.requestedAt);
  const newDirects = directs.filter((d) => d.status === 'new').length;
  const sentBids = bids.filter((b) => b.status === 'pending').length;
  const open = bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').sort((a, b) => a.scheduledAt - b.scheduledAt);
  const next = open.find((b) => b.scheduledAt >= now);
  const boxes: Partial<Record<HomeDest, { count: number; line: string }>> = {
    sos: { count: sos.length, line: activeJobs.length ? 'රැකියාවක් දුවයි' : sos.length ? `${sosTimeLeft(sos[0].requestedAt, now)} ඉතිරියි` : sosOn ? 'ඉල්ලීම් නැත' : 'නවතා ඇත' },
    jobs: { count: newDirects, line: newDirects ? `නව Booking ${newDirects}` : sentBids ? `ලංසු ${sentBids} ක්` : 'ලංසු නැත' },
    schedule: { count: open.length, line: next ? whenText(next.scheduledAt) : 'ඊළඟ රැකියාවක් නැත' },
    chat: { count: totalUnread, line: totalUnread ? 'නොකියවූ' : 'නව ඒවා නැත' },
  };

  const go = (d: HomeDest) => {
    onClose();
    onGo(d);
  };
  const initials = profile.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();

  const box = (i: DrawerItem) => {
    const { count, line } = boxes[i.dest]!;
    const urgent = i.dest === 'sos' && (count > 0 || activeJobs.length > 0);
    return (
      <Pressable key={i.dest} style={({ pressed }) => [styles.box, pressed && styles.pressed]} onPress={() => go(i.dest)} accessibilityRole="button" accessibilityLabel={`Menu: ${i.en}`}>
        <View style={styles.boxTop}>
          <View style={[styles.disc, urgent && styles.discSos]}>
            <DrawerIcon name={i.icon} color={urgent ? SOS_RED : Colors.textMain} />
          </View>
          {count > 0 && (
            <View style={[styles.badge, urgent && styles.badgeSos]}>
              <Text style={[styles.badgeText, urgent && styles.badgeSosText]}>{count}</Text>
            </View>
          )}
        </View>
        <Text style={styles.boxTitle} numberOfLines={1}>
          {i.label}
        </Text>
        <Text style={[styles.boxLine, urgent && styles.boxLineSos]} numberOfLines={1}>
          {line}
        </Text>
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.panel}>
          <View style={[styles.head, { backgroundColor: navy() }]}>
            <View style={styles.who}>
              <View style={styles.avatar}>
                {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.avatarImg} /> : <Text style={styles.avatarText}>{initials}</Text>}
              </View>
              <Text style={styles.name} numberOfLines={2} accessibilityRole="header">
                {profile.name}
              </Text>
              <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu">
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>
            <Pressable style={({ pressed }) => [styles.standing, pressed && styles.pressed]} onPress={() => go('reviews')} accessibilityRole="button" accessibilityLabel="Menu: Reviews and level">
              <View style={styles.levelBack}>
                <LevelBadge level={level.id} compact />
              </View>
              <Text style={styles.stars}>★ {rating.average.toFixed(1)}</Text>
              <Text style={styles.reviews}>Reviews {reviews.length}</Text>
              <Text style={styles.reviewsArrow}>›</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
            <View style={styles.boxes}>{DRAWER_BOXES.map(box)}</View>
            {DRAWER_ROWS.map((g) => (
              <View key={g.heading}>
                <Text style={styles.sec}>{g.heading}</Text>
                <View style={styles.card}>
                  {g.items
                    .filter((i) => i.dest !== 'shop' || !!profile.sellsParts)
                    .map((i, n) => (
                      <Pressable key={i.dest} style={({ pressed }) => [styles.row, n > 0 && styles.rule, pressed && styles.pressed]} onPress={() => go(i.dest)} accessibilityRole="button" accessibilityLabel={`Menu: ${i.en}`}>
                        <DrawerIcon name={i.icon} color={Colors.textMain} />
                        <Text style={styles.rowText} numberOfLines={1}>
                          {i.label}
                        </Text>
                        {i.dest === 'parts' && martCount > 0 && (
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>{martCount}</Text>
                          </View>
                        )}
                        <Text style={styles.arrow}>›</Text>
                      </Pressable>
                    ))}
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.foot}>
            {DRAWER_FOOT.map((i) => (
              <Pressable key={i.dest} style={({ pressed }) => [styles.footButton, pressed && styles.pressed]} onPress={() => go(i.dest)} accessibilityRole="button" accessibilityLabel={`Menu: ${i.en}`}>
                <DrawerIcon name={i.icon} color={Colors.textMain} size={20} />
                <Text style={styles.footText} numberOfLines={1}>
                  {i.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close menu backdrop" />
      </View>
    </Modal>
  );
};

const SOS_RED = '#d92d20';

const styles = themedStyles(
  () =>
    StyleSheet.create({
      root: { flex: 1, flexDirection: 'row' },
      scrim: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
      panel: { width: '88%', maxWidth: 364, backgroundColor: Colors.bgBody, borderTopRightRadius: 26, borderBottomRightRadius: 26, overflow: 'hidden' },
      head: { paddingTop: 40, paddingHorizontal: 16, paddingBottom: 16, borderBottomRightRadius: 22 },
      who: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
      avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fcd535', alignItems: 'center', justifyContent: 'center' },
      avatarImg: { width: 44, height: 44, borderRadius: 22 },
      avatarText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
      name: { flex: 1, fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
      closeText: { fontSize: 17, lineHeight: 24, color: '#ffffff' },
      standing: { minHeight: 44, paddingHorizontal: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.14)' },
      // The level badge is tinted for a light page: a white backing keeps it readable on the navy.
      levelBack: { backgroundColor: '#ffffff', borderRadius: 16 },
      stars: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      reviews: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#cbd5e1' },
      reviewsArrow: { fontSize: 17, lineHeight: 24, color: '#cbd5e1' },

      scroll: { flex: 1 },
      body: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
      boxes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
      box: { width: '48.5%', borderRadius: 16, padding: 12, ...softCard() },
      boxTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 },
      disc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
      discSos: { backgroundColor: 'rgba(217,45,32,0.12)' },
      badge: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(28,105,212,0.12)' },
      badgeText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.primary },
      badgeSos: { backgroundColor: SOS_RED },
      badgeSosText: { color: '#ffffff' },
      boxTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      boxLine: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      boxLineSos: { fontFamily: FONTS.bodySemiBold, color: SOS_RED },

      sec: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: Colors.textMuted, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 4 },
      card: { borderRadius: 16, ...softCard() },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12 },
      rule: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
      rowText: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      arrow: { fontSize: 17, lineHeight: 24, color: Colors.textMuted },

      foot: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 24 },
      footButton: { flex: 1, height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, ...softCard() },
      footText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      pressed: { opacity: 0.6 },
    }),
  { exactType: true },
);
