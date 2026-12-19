import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, EmptyState, FONTS, navy, pageHeaderBlue, softCard, softFill, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../components/HomeHeaderButtons';
import { useGarage } from '../context/GarageContext';
import { useNotice } from '../context/NoticeContext';
import type { TeamMember } from '../types';

/** A member's state today: on an SOS or workshop job, not at work, on a break, or free for a job. */
export type MemberStatus = 'free' | 'job' | 'break' | 'absent';

const STATUS_LABEL: Record<MemberStatus, string> = {
  free: 'නිදහසේ',
  job: 'වැඩ කරමින්',
  break: 'විවේකයේ',
  absent: 'නැත',
};

const statusColor = (s: MemberStatus): string => {
  if (s === 'free') return Colors.success;
  if (s === 'job') return navy();
  if (s === 'break') return Colors.warning;
  return Colors.textMuted;
};

/**
 * The garage's team: a summary (members, present today, on a job) and one row per mechanic with the status pill and whether they have the
 * technician app. Read-only for now; adding a member is shown dimmed. A solo garage has no team, so the empty state says so.
 */
export const TeamScreen: React.FC = () => {
  const { team, crew, activeJobs } = useGarage();
  const { notify } = useNotice();

  const busyIds = new Set(activeJobs.map((j) => j.mechanicId).filter((id): id is string => !!id));
  const statusOf = (m: TeamMember): MemberStatus => {
    if (busyIds.has(m.id)) return 'job';
    if (!crew.presentIds.includes(m.id)) return 'absent';
    if (crew.breakIds.includes(m.id)) return 'break';
    return 'free';
  };
  const statuses = team.map((m) => ({ member: m, status: statusOf(m) }));
  const presentToday = statuses.filter((x) => x.status !== 'absent').length;
  const onJob = statuses.filter((x) => x.status === 'job').length;

  const comingSoon = () =>
    notify({ icon: '👥', title: 'කණ්ඩායම', body: 'නව සාමාජිකයන් එකතු කිරීම ඉක්මනින් එනවා', tone: 'primary' });

  return (
    <View style={styles.flex1}>
      <View style={styles.band}>
        <HomeHeaderButtons onLight />
        <Text style={styles.title}>කණ්ඩායම</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.summary} accessibilityLabel={`Team summary: ${team.length} members, ${presentToday} present today, ${onJob} on a job`}>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{team.length}</Text>
            <Text style={styles.statLabel}>සාමාජිකයන්</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{presentToday}</Text>
            <Text style={styles.statLabel}>අද සිටින</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{onJob}</Text>
            <Text style={styles.statLabel}>රැකියාවක</Text>
          </View>
        </View>

        {team.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="🧰" title="කණ්ඩායමේ කාර්මිකයන් නැත — ඔබ පමණක් වැඩ කරයි" text="තනි ගරාජයක් නම් මෙය සාමාන්‍යයි. කාර්මිකයන් එකතු වූ විට ඔවුන්ගේ තත්ත්වය මෙහි පෙන්වයි." />
          </View>
        ) : (
          <View style={styles.list}>
            {statuses.map(({ member: m, status }) => (
              <View key={m.id} style={styles.row}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{m.name.charAt(0)}</Text>
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.role} numberOfLines={1}>{m.role}</Text>
                  <Text style={styles.appLine}>{m.hasApp ? 'ටෙක්නීෂියන් ඇප් ඇත' : 'ටෙක්නීෂියන් ඇප් නැත'}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: softFill() }]}>
                  <Text style={[styles.pillText, { color: statusColor(status) }]}>{STATUS_LABEL[status]}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <Pressable
          style={[styles.addRow, styles.dimmed]}
          onPress={comingSoon}
          accessibilityRole="button"
          accessibilityLabel="Add a team member (coming soon)"
        >
          <Text style={styles.addPlus}>＋</Text>
          <Text style={styles.addText}>නව සාමාජිකයෙක් ඇතුළත් කරන්න — ඉක්මනින්</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, backgroundColor: pageHeaderBlue().from },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff', marginTop: 8 },
    body: { padding: 16, paddingBottom: 32, gap: 12 },
    summary: { flexDirection: 'row', gap: 8, borderRadius: 22, padding: 16, ...softCard() },
    stat: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 16, backgroundColor: Colors.bgBody },
    statNum: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    statLabel: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    list: { gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16, minHeight: 72, ...softCard() },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: softFill(), alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: navy() },
    rowBody: { flex: 1, gap: 4 },
    name: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    role: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    appLine: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
    pillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold },
    emptyWrap: { borderRadius: 22, ...softCard() },
    addRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 22, paddingHorizontal: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.textMuted },
    dimmed: { opacity: 0.5 },
    addPlus: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    addText: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  })
);
