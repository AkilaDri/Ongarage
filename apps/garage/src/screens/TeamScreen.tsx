import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, Colors, EmptyState, Sheet, FONTS, navy, pageHeaderBlue, softCard, softFill, themedStyles } from '@ongarage/shared';
import { PageBand } from '../components/PageBand';
import { useGarage } from '../context/GarageContext';
import { AssignSheet } from '../components/AssignSheet';
import { MEMBER_ROLES } from '../constants/mockData';
import type { Booking, TeamMember } from '../types';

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
  const { team, crew, activeJobs, bookings, addMember } = useGarage();
  const [assignFor, setAssignFor] = useState<Booking | null>(null);
  const [adding, setAdding] = useState(false);
  const [nName, setNName] = useState('');
  const [nPhone, setNPhone] = useState('');
  const [nRole, setNRole] = useState(MEMBER_ROLES[1]);
  const [nSkills, setNSkills] = useState('');
  // Workshop jobs still open that nobody has been given, and the open job each mechanic has.
  const open = bookings.filter((b) => b.status === 'scheduled' || b.status === 'inProgress');
  const unassigned = open.filter((b) => b.source !== 'sos' && !b.assignedTechId);
  const jobOf = (id: string) => open.find((b) => b.assignedTechId === id);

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

  const save = () => {
    addMember({ name: nName.trim(), phone: nPhone.trim(), role: nRole, skills: nSkills.split(/[,،]/).map((x) => x.trim()).filter(Boolean) }, true);
    setAdding(false);
    setNName('');
    setNPhone('');
    setNSkills('');
  };

  return (
    <View style={styles.flex1}>
      <PageBand
        title="කණ්ඩායම"
        right={
          <Pressable style={styles.plusBtn} onPress={() => setAdding(true)} accessibilityRole="button" accessibilityLabel="Add a team member (header)">
            <Text style={styles.plusText}>＋</Text>
          </Pressable>
        }
      />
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
                  {!!m.skills?.length && (
                    <View style={styles.tags}>
                      {m.skills.map((k) => (
                        <View key={k} style={styles.tag}><Text style={styles.tagText}>{k}</Text></View>
                      ))}
                    </View>
                  )}
                  {!!jobOf(m.id) && <Text style={styles.appLine} numberOfLines={1}>🔧 {jobOf(m.id)!.title} · {jobOf(m.id)!.vehicle.plate}</Text>}
                  <Text style={styles.appLine}>{m.hasApp ? 'ටෙක්නීෂියන් ඇප් ඇත' : 'ටෙක්නීෂියන් ඇප් නැත'}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: softFill() }]}>
                  <Text style={[styles.pillText, { color: statusColor(status) }]}>{STATUS_LABEL[status]}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {team.length > 0 && unassigned.length > 0 && (
          <View style={styles.list} accessibilityLabel="Unassigned jobs">
            <Text style={styles.section}>කාර්මිකයෙක් නොමැති රැකියා ({unassigned.length})</Text>
            {unassigned.map((b) => (
              <Pressable key={b.id} style={styles.jobRow} onPress={() => setAssignFor(b)} accessibilityLabel={`Assign ${b.title}`}>
                <View style={styles.rowBody}>
                  <Text style={styles.name} numberOfLines={1}>{b.title}</Text>
                  <Text style={styles.role} numberOfLines={1}>{b.customer.name} · {b.vehicle.plate}</Text>
                </View>
                <Text style={styles.assignLink}>පවරන්න</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Pressable style={styles.addRow} onPress={() => setAdding(true)} accessibilityRole="button" accessibilityLabel="Add a team member">
          <Text style={styles.addPlus}>＋</Text>
          <Text style={styles.addText}>නව සාමාජිකයෙක් ඇතුළත් කරන්න</Text>
        </Pressable>
        <AssignSheet booking={assignFor} onClose={() => setAssignFor(null)} />
        <Sheet
          visible={adding}
          title="නව සාමාජිකයෙක්"
          onClose={() => setAdding(false)}
          footer={<ActionButton label="කණ්ඩායමට එක් කරන්න" icon="👷" variant="success" compact disabled={nName.trim().length < 2 || nPhone.trim().length < 9} onPress={save} />}
        >
          <TextInput style={styles.input} placeholder="නම" placeholderTextColor={Colors.textMuted} value={nName} onChangeText={setNName} accessibilityLabel="Member name" />
          <TextInput style={styles.input} placeholder="දුරකථන අංකය" placeholderTextColor={Colors.textMuted} keyboardType="phone-pad" value={nPhone} onChangeText={(t) => setNPhone(t.replace(/[^0-9+]/g, ''))} accessibilityLabel="Member phone" />
          <View style={styles.tags}>
            {MEMBER_ROLES.map((r) => (
              <Pressable key={r} style={[styles.tag, nRole === r && styles.tagOn]} onPress={() => setNRole(r)} accessibilityLabel={`Role ${r}`}>
                <Text style={[styles.tagText, nRole === r && styles.tagTextOn]}>{r}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput style={styles.input} placeholder="දක්ෂතා (කොමා වලින් වෙන් කරන්න)" placeholderTextColor={Colors.textMuted} value={nSkills} onChangeText={setNSkills} accessibilityLabel="Member skills" />
        </Sheet>
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    plusBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
    plusText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff' },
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
    section: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMuted },
    jobRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16, minHeight: 64, ...softCard() },
    assignLink: { fontSize: 13, fontFamily: FONTS.bodyBold, color: navy() },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: { paddingHorizontal: 10, height: 26, justifyContent: 'center', borderRadius: 13, backgroundColor: softFill() },
    tagOn: { backgroundColor: navy() },
    tagText: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    tagTextOn: { color: '#ffffff' },
    input: { height: 44, paddingHorizontal: 12, borderRadius: 12, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMain, backgroundColor: softFill() },
    addPlus: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    addText: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  })
);
